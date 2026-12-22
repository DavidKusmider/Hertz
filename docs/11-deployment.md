---
title: Deployment
date: 2026-12-22
tags: [hertz, deployment, docker, https]
---

![Deployment](assets/banners/11-deployment.svg)

# Deployment

Everything runs with one command. Docker builds the site, prepares the tables and starts the proxy. The accounts, the tables and the files are in Supabase.

![Three build stages, then the containers one after the other](assets/deploy-pipeline.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
flowchart LR
    subgraph build["docker build"]
        A["deps<br/>npm ci"] --> B["build<br/>next build, pack.mjs"] --> C["final<br/>Node.js, a user without rights"]
    end
    subgraph up["docker compose"]
        M["migrate<br/>SQL files"] -->|finished| E["app"] -->|healthy| P["proxy<br/>Caddy"]
    end
    Y[("Supabase")] <--> M
    Y <--> E
    C --> E
    P --> R(["https://localhost"])
```

</details>

## Quick start

This starts Supabase on your computer too, so it needs no account. For a project on supabase.com, follow [the guide](supabase/README.md) instead.

You need [Docker](https://www.docker.com/) with Docker Compose, and [Node.js](https://nodejs.org/) for the secrets.

Do this in a folder that is **not** inside another copy of Hertz:

```bash
git clone -b supabase https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e.git hertz-supabase
```

```bash
cd hertz-supabase
```

```bash
node tools/generate-secrets.mjs --local >> .env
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
4. On your computer, the services of Supabase start first, and Compose waits until they answer.
5. **migrate** applies the new files of `database/migrations/`, sets the password of the role `hertz_app`, and stops.
6. **app** starts. Docker asks `/api/health` every 5 seconds.
7. **proxy** opens the ports once the site answers.

## Where the data is

| Place | Content | Lost if deleted |
|---|---|---|
| Database of the project | Accounts, envelopes, rules | Accounts, messages, friends, groups |
| Bucket `hertz` | Encrypted files, pictures of people and groups | Photos, files, voice messages |
| Volume `proxy-data` | Certificates of the site | Nothing important: Caddy asks again |

With Supabase on your computer, the first two are the volumes `db-data` and `storage-data`.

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

1. Prepare [the project of Supabase](supabase/02-supabase-side.md), and fill in `.env` as on [the project side](supabase/03-project-side.md).
2. Add your address to `.env`:

   ```bash
   BIND_ADDRESS=0.0.0.0
   SITE_URL=https://chat.example.com
   SITE_ADDRESS=chat.example.com
   ACME_EMAIL=you@example.com
   ```

3. Give Supabase the same address as *Site URL*, and a [mail server](10-emails.md#with-supabasecom). Without it, nobody can confirm an address.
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

Stop, and **delete** the accounts, messages and files of Supabase on your computer. On supabase.com, this command deletes nothing: delete the project in its settings.

```bash
docker compose down -v
```

## From the version without Supabase

The two versions keep the accounts in different tables, and there is no automatic way from one to the other. Start with an empty project.

Related: [Configuration](12-configuration.md) · [Architecture](03-architecture.md) · [Administration](08-administration.md) · [Troubleshooting](14-troubleshooting.md)
