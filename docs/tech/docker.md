---
title: Docker
date: 2026-12-22
tags: [hertz, tech-stack, devops, containers]
aliases: [Docker Compose, Dockerfile, Containers]
---

![Docker](../assets/banners/tech/docker.svg)

# Docker

[Docker](https://www.docker.com/) puts a program and everything it needs in an **image**. The image runs the same way on Windows, on a Mac and on a server. **Docker Compose** starts several of them together.

## The idea

![Each instruction makes a layer. When the code changes, the layers before it come from the cache](../assets/diagrams/tech/docker.svg)

The same idea in Mermaid:

```mermaid
flowchart LR
    A["Dockerfile"] -->|"docker build"| B["Image<br/>read-only layers"]
    B -->|"docker compose up"| C["Container"]
    B --> D["Another container"]
    C <--> V[("Volume<br/>the data stays")]
```

| Word | Meaning |
|---|---|
| **Image** | A read-only model, made of layers |
| **Container** | An image that runs, with its own files and network |
| **Volume** | A place for data that must survive the container |
| **Compose** | The list of the containers, in `docker-compose.yml` |

## In Hertz: a Dockerfile in three stages

From `Dockerfile`:

```dockerfile
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
```

The list of the packages is copied **before** the code. While it does not change, Docker keeps the result: a small change in the code does not download anything.

```dockerfile
COPY --from=build /app/.next/standalone ./
USER node
```

The last stage only takes the result. The tools of the build stay behind, and the program runs as a user without rights.

## In Hertz: Compose waits

From `docker-compose.yml`:

```yaml
depends_on:
  migrate: { condition: service_completed_successfully }
```

`db` must answer, then `migrate` must finish, then `app` starts, then `proxy` opens the doors. See [Deployment](../11-deployment.md).

## Networks and ports

Containers find each other by name: the site connects to `db:5432`. Only `proxy` opens ports to the outside, and `mail` one for this computer. **Nobody can reach the database from the network.**

## Commands to know

| Command | What it does |
|---|---|
| `docker compose up -d --build --wait` | Builds, starts, and waits until everything is healthy |
| `docker compose ps -a` | What runs, and what has stopped |
| `docker compose logs -f app` | What the site says |
| `docker compose exec app sh` | A terminal inside |
| `docker compose down` | Stops. The data stays |

> [!CAUTION]
> `docker compose down -v` also deletes the volumes: every account, message and file.

## Try it yourself

```bash
docker run --rm node:26-alpine node -p "process.version + ' on ' + process.platform"
```

You have just run Node.js 26 on Linux, without installing it. `--rm` removes the container at the end.

## Traps

- **`localhost` in a container is the container itself.** Use the name of the service.
- **Line endings of Windows** break the shell scripts that run in Linux. The file `.gitattributes` keeps them right.
- **`.dockerignore`** keeps `.env` out of the image. Without it, the secrets would be in a layer for ever.

Related: [Deployment](../11-deployment.md) · [Architecture](../03-architecture.md#the-containers) · [Caddy](caddy.md) · [Troubleshooting](../14-troubleshooting.md)
