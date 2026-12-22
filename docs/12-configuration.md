---
title: Configuration
date: 2026-12-22
tags: [hertz, configuration, environment]
---

![Configuration](assets/banners/12-configuration.svg)

# Configuration

Every setting is in the file `.env`, next to `docker-compose.yml`. Git ignores it. [`.env.example`](https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e/blob/supabase/.env.example) lists them all.

After a change:

```bash
docker compose up -d
```

```mermaid
flowchart LR
    E[".env"] --> C["docker-compose.yml"]
    C -->|"SITE_URL, APP_SECRET, SUPABASE_URL,<br/>SUPABASE_SECRET_KEY, SUPABASE_DB_HOST"| A["app"]
    C -->|"SITE_ADDRESS, ACME_EMAIL, TLS_DIRECTIVE"| P["proxy"]
    C -->|"SUPABASE_DB_PASSWORD, APP_SECRET"| M["migrate"]
    E -->|"SITE_URL, SMTP_*"| S["supabase config push"]
```

## Secrets

With [Supabase on your computer](supabase/04-local-supabase.md), one command makes them all:

```bash
node tools/generate-secrets.mjs --local >> .env
```

With supabase.com, the same command without `--local` makes `APP_SECRET`. The others come from [your project](supabase/02-supabase-side.md#2-copy-the-values-for-env).

| Variable | What it does |
|---|---|
| `APP_SECRET` | At least 32 characters. Gives its password to the role of the site in the database |
| `SUPABASE_URL` | Address of the project |
| `SUPABASE_SECRET_KEY` | Opens Auth and Storage, with every right |
| `SUPABASE_DB_HOST` | Address of the database: the session pooler |
| `SUPABASE_DB_PASSWORD` | Password of the administrator of the database. Only `migrate` uses it |

One file goes with them: `certificates/supabase.crt`, the certificate of the database.

> [!CAUTION]
> - Never commit `.env`.
> - After a change of `APP_SECRET`, start again with `docker compose up -d`: `migrate` gives the new password to the role. The passwords of the demo accounts change too.

### One secret, several keys

![APP_SECRET becomes one key for each use](assets/diagrams/one-secret.svg)

<details>
<summary>The same idea in Mermaid</summary>

```mermaid
flowchart LR
    S["APP_SECRET"] -->|"SHA-256, database:"| D["Password of the role hertz_app"]
    S -->|"HMAC-SHA-256, demo:…"| X["Passwords and words<br/>of the demo accounts"]
```

</details>

The code is `derive()` in `src/server/core/secrets.ts`. The password of the database role is made in the same way by `database/migrate.sh` and `src/server/core/db.ts`, so it is written nowhere.

## Address and HTTPS

| Variable | Default | What it does |
|---|---|---|
| `SITE_URL` | `https://localhost` | The full address. Used for the links of the emails, the cookies and the origin check |
| `SITE_ADDRESS` | `localhost` | The name for Caddy, and for the certificate |
| `BIND_ADDRESS` | `127.0.0.1` | Who may connect. `0.0.0.0` on a server |
| `HTTP_PORT`, `HTTPS_PORT` | `80`, `443` | When a port is taken |
| `ACME_EMAIL` | `nobody@example.com` | Address given to Let's Encrypt |
| `TLS_DIRECTIVE` | Empty | Your own certificate: `tls /certificates/site.crt /certificates/site.key`, with both files in `certificates/` |
| `TRUSTED_PROXIES` | `127.0.0.1/32` | Addresses of another proxy in front of Hertz |

Another port on your computer needs three lines:

```bash
HTTP_PORT=8080
HTTPS_PORT=8443
SITE_URL=https://localhost:8443
```

## Emails

| Variable | Default | What it does |
|---|---|---|
| `SMTP_HOST` | Empty | Your mail server |
| `SMTP_USER`, `SMTP_PASSWORD` | Empty | Login |
| `SMTP_FROM` | Empty | Address of the sender |
| `MAIL_PORT` | `8025` | Port of Mailpit, with Supabase on your computer |

The site does not read the first three lines: `supabase config push` sends them to Supabase, which writes the emails.

See [Emails](10-emails.md).

## Sign-in with other services

The clients belong to Supabase. A button appears in Hertz when the service is turned on there.

| | On supabase.com | On your computer |
|---|---|---|
| Where | *Authentication › Sign In / Providers*, or `supabase/config.toml` | `.env`, for example `GITHUB_ENABLED=true`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` |
| Callback address | `https://<reference>.supabase.co/auth/v1/callback` | `http://localhost:54321/auth/v1/callback` |

The names are `GITHUB_*`, `GOOGLE_*`, `LINKEDIN_*` and `FACEBOOK_*`. Where to create each client: [the Supabase side](supabase/02-supabase-side.md#6-google-github-linkedin-and-facebook-optional).

> [!NOTE]
> Only GitHub has been tested, with a local stand-in.

## Only with Supabase on your computer

| Variable | Default | What it does |
|---|---|---|
| `SUPABASE_PORT` | `54321` | Port of the address that plays supabase.com |
| `CHECK_LEAKED_PASSWORDS` | `false` | Refuses passwords that are known from leaks (haveibeenpwned.com). On supabase.com, this is a setting of the dashboard |
| `LOCAL_JWT_SECRET`, `LOCAL_JWT_KEYS`, `LOCAL_JWKS`, `LOCAL_SERVICE_TOKEN` | Made by `--local` | The keys that supabase.com would keep for you |
| `COMPOSE_FILE` | Made by `--local` | Tells Docker to start Supabase too |

Related: [Deployment](11-deployment.md) · [Emails](10-emails.md) · [Security](06-security.md) · [Troubleshooting](14-troubleshooting.md)
