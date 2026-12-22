---
title: Supabase on your computer
date: 2026-12-22
tags: [hertz, supabase, docker]
aliases: [Local stack]
---

![Supabase on your computer](../assets/banners/supabase/04-local-supabase.svg)

# Supabase on your computer

Supabase publishes its programs. `docker-compose.local.yml` starts the ones that Hertz needs, so you can try everything without an account on supabase.com, and without internet once the images are there.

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

Open **<https://localhost>**. The emails are on <http://localhost:8025>. Four accounts to write to, Nova, Marco, Inès and Theo:

```bash
docker compose run --rm demo
```

## What runs

```mermaid
flowchart LR
    B["Browser"] <-->|"https://localhost"| P["proxy"] <--> A["app"]
    subgraph S["docker-compose.local.yml: plays supabase.com"]
        G["gateway<br/>Caddy: checks the secret key"]
        G --> U["auth<br/>GoTrue"]
        G --> F["storage<br/>Storage API"]
        U --> D[("db<br/>PostgreSQL of Supabase")]
        F --> D
        U --> M["mail<br/>Mailpit"]
    end
    A -->|"secret key"| G
    A -->|"role hertz_app"| D
```

| Service | Image | On supabase.com |
|---|---|---|
| `db` | `supabase/postgres:17.12.0.009` | *Database* |
| `auth` | `supabase/gotrue:v2.199.0` | *Authentication* |
| `storage` | `supabase/storage-api:v1.112.4` | *Storage* |
| `gateway` | `caddy:2-alpine` | The address `https://<reference>.supabase.co` |
| `mail` | `axllent/mailpit:v1.27` | Your SMTP server |

There is no dashboard here. For the tables, use the console of the database:

```bash
docker compose run --rm migrate psql
```

## What the command wrote in `.env`

`--local` makes all the keys that supabase.com would make for you: the secret key, the password of the database, and the pair of keys that signs the sessions. The line `COMPOSE_FILE` tells Docker to read both files.

## What is different from supabase.com

| | Here | On supabase.com |
|---|---|---|
| Connection to the database | Direct, inside Docker | Through the pooler, with TLS and the certificate |
| Settings of the sign-in | In `docker-compose.local.yml` | In the dashboard, or `supabase/config.toml` |
| Google, GitHub… | `GITHUB_ENABLED=true` and the client in `.env` | In the dashboard |
| Callback of these services | `http://localhost:54321/auth/v1/callback` | `https://<reference>.supabase.co/auth/v1/callback` |

> [!CAUTION]
> This stack is for trying and for the tests. It has no backup and no limits of its own. For a public site on your own machine, take the branch `main`.

## Go to supabase.com later

Take a new `.env`, and follow [the Supabase side](02-supabase-side.md). The accounts can move too: see [Administration](../08-administration.md#save-everything).

Stop, and **delete** the accounts, messages and files of this stack:

```bash
docker compose down -v
```

Related: [The project side](03-project-side.md) · [How it works](01-how-it-works.md) · [Testing](../13-testing.md)
