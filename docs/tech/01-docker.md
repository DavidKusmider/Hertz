---
title: Docker
date: 2026-12-22
tags: [hertz, tech-stack, devops, containers, hardening]
aliases: [Docker Compose, Dockerfile, Containers, OCI]
---

![Docker](../assets/banners/tech/docker.svg)

# Docker

[Docker](https://www.docker.com/) runs each part of Hertz in a **container**: a normal process of your computer, closed in its own view of the system. It has its own files, its own network and its own list of processes. Unlike a virtual machine it has no kernel of its own, so it starts in less than a second.

An **image** is the read-only model of a container: a small Linux, Node.js and the code. **Docker Compose** reads `docker-compose.yml` and starts all the containers of Hertz in the right order.

## From the image to the process

![An image is a manifest and a stack of layers addressed by their SHA-256. runc starts a process on top of it, with namespaces, cgroups, capabilities and seccomp](../assets/diagrams/tech/docker.svg)

<details>
<summary>The same path in Mermaid</summary>

```mermaid
flowchart LR
    D["Dockerfile"] -->|"BuildKit"| I["OCI image<br/>manifest, config, layers<br/>each one a sha256"]
    I -->|"dockerd, containerd"| R["runc"]
    R --> P["process<br/>namespaces, cgroup,<br/>capabilities, seccomp"]
    I --> O["overlayfs<br/>lowerdir, read-only"]
    O --> U["upperdir<br/>lost with the container"]
    U --- P
    V[("volume<br/>bind mount of the host")] --- P
```

</details>

How to read it:

1. The `Dockerfile` is a recipe. Each instruction produces a **layer**, a set of files identified by its SHA-256.
2. A layer whose inputs did not change comes from the cache. The packages are installed before the code is copied, so a change in the code does not install everything again.
3. Starting a container adds a thin writable layer on top. It disappears with the container.
4. What must survive goes into a **volume**. In Hertz: the certificates.

The isolation comes from the Linux kernel. *Namespaces* limit what a process can **see**, *cgroups* what it can **consume**, *capabilities* and *seccomp* what it can **do**.

## In Hertz

| Container | Role | Reachable from outside |
|---|---|---|
| `proxy` | [Caddy](02-caddy.md): HTTPS | Yes, 80 and 443 |
| `app` | The site, in [Node.js](03-nodejs.md) | No |
| `migrate` | Prepares the tables in Supabase, then stops | No |

The database, the accounts and the files are at Supabase, or in the containers of [Supabase on your computer](../supabase/04-local-supabase.md). The containers find each other by name: `proxy` connects to `app`. Three choices matter for security:

- The site runs as the user `node`, not as root.
- Only the proxy is open to the network. By default, it listens on this computer only.
- The secrets come from `.env` when the containers start. They are not in the image.

## Commands for the project

| Command | Effect |
|---|---|
| `docker compose up -d --build --wait` | Builds, starts in the order of `depends_on`, returns when each healthcheck passes |
| `docker compose ps -a` | State and exit code, `migrate` included |
| `docker compose logs -f app` | Standard output of PID 1 |
| `docker compose down` | Removes containers and network. The volumes stay |

> [!CAUTION]
> `docker compose down -v` also deletes the volumes: the certificates, and everything of Supabase on your computer. It does not touch a project on supabase.com.

## More technical

A container is a **process of the host**, started by `runc` with its own namespaces, a cgroup, a reduced set of capabilities and a seccomp filter. It shares the kernel of the host: the isolation boundary is the system call interface, not a hypervisor. Docker adds the image format (OCI), the build, the networks and the volumes. Compose declares the whole stack in one file.

### Image, filesystem, runtime

- **Image.** A manifest points to a config and to layers, and each of them is addressed by its SHA-256. The digest of the manifest therefore commits to every byte. A **tag** does not: `node:26-alpine` can point to another digest tomorrow.
- **Filesystem.** `overlayfs` stacks the layers as `lowerdir` (read-only) and adds one `upperdir` for each container. A deleted file of a lower layer is only hidden by a *whiteout*: a secret copied in one layer and removed in the next one is still in the image.
- **Runtime.** `dockerd` asks `containerd`, which calls `runc`. `runc` calls `clone()` and `unshare()` with the namespaces, joins the cgroup, drops the capabilities, loads the seccomp filter, then calls `execve()`.

| Mechanism | What it isolates | In Hertz |
|---|---|---|
| `pid`, `mnt`, `uts`, `ipc`, `net`, `cgroup` namespaces | Processes, mounts, host name, shared memory, interfaces | On, by default |
| `user` namespace | Maps uid 0 of the container to a normal uid of the host | **Off, by default.** Root in a container is uid 0 for the kernel |
| cgroups | CPU, memory, number of processes | No limit is set: see [Hardening](#hardening) |
| Capabilities | Splits the power of root | The default set of Docker: 14, mask `a80425fb` |
| seccomp | Filters the system calls | The default profile, `Seccomp: 2` (filter mode) |

### The build: three stages

From `Dockerfile`:

```dockerfile
FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
```

The cache key of a `COPY` is the checksum of the files, and the key of a `RUN` is its text plus the key of its parent. As the lock file is copied alone, a change in `src/` does not invalidate `npm ci`. `npm ci` refuses a `package.json` that differs from the lock, and checks the SHA-512 of each archive.

```dockerfile
COPY --from=build /app/.next/standalone ./
USER node
```

Only the traced files reach the last stage: no npm, no compiler, no source map, no development dependency. The process runs as uid 1000, and the files of `/app` belong to root: after a remote code execution, it cannot rewrite its own code.

`.dockerignore` is an **allow list**. `*` excludes everything, then `!src` and nine other lines let the code of the site in. So `.env`, `certificates/` or any folder dropped into the project never reach the build context.

### The network

Compose creates one bridge, with an embedded DNS server on `127.0.0.11` that resolves `app`. All the containers share this bridge, without a filter between them.

A published port is a `DNAT` rule in the `nat` table:

```text
-A DOCKER -d 127.0.0.1/32 ! -i br-109eb76a32d7 -p tcp -m tcp --dport 8443 -j DNAT --to-destination 172.18.0.6:443
```

> [!WARNING]
> These packets go through `FORWARD`, not `INPUT`. **A `ufw deny` does not protect a published port.** The address in `ports:` does: Hertz binds to `127.0.0.1` unless `BIND_ADDRESS` says otherwise, and only `proxy` publishes a port, and `gateway` and `mail` with [Supabase on your computer](../supabase/04-local-supabase.md). Rules of your own go into the chain `DOCKER-USER`.

### State of each container

Read in `/proc/1/status` of the running stack:

| Container | Effective uid | Effective capabilities | Published |
|---|---|---|---|
| `proxy` | 0 | 14, `a80425fb` | 80 and 443, TCP |
| `app` | 1000 | **none**, `0` | Nothing |

The containers of [Supabase on your computer](../supabase/04-local-supabase.md) are for tests, not for a server.

### Secrets

`APP_SECRET` and `SUPABASE_SECRET_KEY` are environment variables. Know who can read them:

- anybody who may talk to the Docker socket, with `docker inspect`;
- any process of the same uid in the container, in `/proc/<pid>/environ`;
- **not** the image: they arrive at run time, and no `ARG` or `ENV` of the Dockerfile holds one.

`SUPABASE_DB_PASSWORD`, the password of the administrator, is only given to `migrate`. The site never has it.

> [!CAUTION]
> Membership of the group `docker` equals root on the host: `docker run -v /:/host` is enough. Never mount `/var/run/docker.sock` in a container that faces the network. Hertz mounts it nowhere.

### What an attacker looks for

| Attack | State in Hertz |
|---|---|
| Escape through the runtime, such as CVE-2019-5736 or CVE-2024-21626 (`runc`) | Depends on the version of the host. uid 1000 without capabilities lowers the impact |
| Escape through the kernel | Same kernel. The seccomp profile reduces the surface, nothing more |
| Movement from `app` to Supabase | `SUPABASE_SECRET_KEY` opens the accounts and the files. The role `hertz_app` limits the tables: see [PostgreSQL](07-postgresql.md#roles) |
| Poisoned base image or package | Tags are not pinned to a digest. Packages are, by the lock file |
| Memory or process exhaustion | Not limited by default |

### Hardening

The default file favours a start that works everywhere. On a server, add `docker-compose.hardened.yml`. This override was tested with the version without Supabase, whose two containers are the same:

```yaml override
services:
  app:
    read_only: true
    tmpfs: [/tmp, "/app/.next/cache:uid=1000"]
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    pids_limit: 200
    mem_limit: 1g
  proxy:
    cap_drop: [ALL]
    cap_add: [NET_BIND_SERVICE]
    security_opt: ["no-new-privileges:true"]
```

```bash
docker compose -f docker-compose.yml -f docker-compose.hardened.yml up -d --wait
```

- `read_only` mounts the root filesystem read-only: only the two `tmpfs` accept a write. The files are in Supabase.
- `no-new-privileges` sets `NoNewPrivs`: `execve()` ignores the setuid bit and file capabilities.

To go further: rootless Docker or `userns-remap`, images pinned with `@sha256:…`, and a scan with Trivy or Docker Scout.

### Verify

The capabilities, the seccomp mode and `NoNewPrivs` of the site:

```bash
docker compose exec app grep -E 'Uid|Cap|Seccomp|NoNewPrivs' /proc/1/status
```

The layers, with the instruction that made each one:

```bash
docker history --no-trunc hertz-supabase
```

Proof that no secret is in the image (it must print nothing):

```bash
docker run --rm --entrypoint sh hertz-supabase -c 'find / -name ".env*" -not -path "/proc/*" 2>/dev/null; env | grep -i secret'
```

### Details that matter

- **PID 1.** `init: true` puts `docker-init` (tini) first. It forwards `SIGTERM` to Node.js and reaps zombies. Without it, the kernel ignores a signal that PID 1 does not handle, and `docker stop` ends in `SIGKILL` after 10 seconds.
- **Start order.** `migrate` exits with 0 (`service_completed_successfully`), then `app` healthy, then `proxy`. The healthcheck of `app` runs a query, so *healthy* includes the database.
- **`localhost` in a container** is its own network namespace. Services use the name of the other service.

Related: [Deployment](../11-deployment.md) · [Architecture](../03-architecture.md#the-containers) · [Caddy](02-caddy.md) · [PostgreSQL](07-postgresql.md)
