---
title: Deployment
date: 2026-12-22
tags: [hertz, deployment, docker, https]
---

![Deployment](assets/banners/11-deployment.svg)

# Deployment

Everything runs with one command. Docker builds the site, prepares the database and starts the proxy.

![Three build stages, then the containers one after the other](assets/deploy-pipeline.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
flowchart LR
    subgraph build["docker build"]
        A["deps<br/>npm ci"] --> B["build<br/>next build, pack.mjs"] --> C["final<br/>Node.js, a user without rights"]
    end
    subgraph up["docker compose"]
        D["db<br/>PostgreSQL 17"] -->|healthy| M["migrate<br/>SQL files"] -->|finished| E["app"] -->|healthy| P["proxy<br/>Caddy"]
        T["mail<br/>Mailpit"]
    end
    C --> E
    P --> R(["https://localhost"])
```

</details>

## Quick start

You need [Docker](https://www.docker.com/) with Docker Compose, and [Node.js](https://nodejs.org/) for the secrets.

```bash
git clone https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e.git hertz
```

```bash
cd hertz
```

```bash
node tools/generate-secrets.mjs >> .env
```

```bash
docker compose up -d --build --wait
```

Open **<https://localhost>**. The emails are on <http://localhost:8025>.

> [!NOTE]
> On Windows, run the command of the secrets in Git Bash or in `cmd`. An older PowerShell writes `.env` in UTF-16, and Docker cannot read it.

Nobody to write to yet? This creates Nova, Marco, Inès and Theo, and prints their passwords and 12 words:

```bash
docker compose run --rm demo
```

> [!CAUTION]
> The demo accounts are for a local computer. Do not create them on a public site.

## What happens

1. **deps** installs the packages from `package-lock.json`. Docker keeps this stage until that file changes.
2. **build** runs `next build`. Then `tools/pack.mjs` keeps only the files that run, in `.next/standalone`.
3. **final** is Node.js on Alpine, without npm and without the build tools. The site runs as the user `node`.
4. **db** starts, and Compose waits until it answers.
5. **migrate** applies the new files of `database/migrations/`, sets the password of the role `hertz_app`, and stops.
6. **app** starts. Docker asks `/api/health` every 5 seconds.
7. **proxy** opens the ports once the site answers.

## Where the data is

| Volume | Content | Lost if deleted |
|---|---|---|
| `db-data` | The database | Accounts, messages, friends, groups |
| `files` | Encrypted files, pictures of people and groups | Photos, files, voice messages |
| `proxy-data` | Certificates | Nothing important: Caddy asks again |

How to save them: [Administration](08-administration.md#save-everything).

## HTTPS

| Address | Certificate |
|---|---|
| `localhost` | From a local authority that Caddy creates. The browser shows a warning until you trust it |
| A domain | From Let's Encrypt, free, renewed automatically |
| Your own files | `TLS_DIRECTIVE`, see [Configuration](12-configuration.md#address-and-https) |

To remove the warning on `localhost`, this script copies the certificate of the local authority, and prints the command for your system:

```bash
sh tools/trust-certificate.sh
```

> [!WARNING]
> Only trust the certificate of your own computer. Keep the key of this authority private: it is in the volume `proxy-data`.

## On a server

You need a machine with Docker, a domain that points to it, and ports 80 and 443 open.

1. Clone the project and make the secrets, as above.
2. Add your address to `.env`:

   ```bash
   BIND_ADDRESS=0.0.0.0
   SITE_URL=https://chat.example.com
   SITE_ADDRESS=chat.example.com
   ACME_EMAIL=you@example.com
   ```

3. Add a [mail server](10-emails.md#a-real-mail-server). Without it, nobody can confirm an address.
4. Start:

   ```bash
   docker compose up -d --build --wait
   ```

Behind another proxy, also set `TRUSTED_PROXIES`. Otherwise every visitor counts as the same one in the [limits](06-security.md#limits).

## Update

```bash
git pull
```

```bash
docker compose up -d --build --wait
```

The new files of the database run by themselves. Save your data first.

## Stop, or start from zero

Stop, and keep the data:

```bash
docker compose down
```

Stop, and **delete** the accounts, messages and files:

```bash
docker compose down -v
```

## From an older version with Supabase

- Keep your `.env`: `JWT_SECRET` is used when `APP_SECRET` is not set. `ANON_KEY` can go.
- Add `--remove-orphans` to the start command, to remove the old containers.
- The accounts and passwords stay. Everybody signs in again once.
- Messages from before the encryption in the browser used keys made by the server. They stay in the database, but cannot be read any more.

Related: [Configuration](12-configuration.md) · [Architecture](03-architecture.md) · [Administration](08-administration.md) · [Troubleshooting](14-troubleshooting.md)
