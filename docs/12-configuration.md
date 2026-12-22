---
title: Configuration
date: 2026-12-22
tags: [hertz, configuration, environment]
---

![Configuration](assets/banners/12-configuration.svg)

# Configuration

Every setting is in the file `.env`, next to `docker-compose.yml`. Git ignores it. [`.env.example`](https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e/blob/main/.env.example) lists them all.

After a change:

```bash
docker compose up -d
```

```mermaid
flowchart LR
    E[".env"] --> C["docker-compose.yml"]
    C -->|"SITE_URL, SMTP_*, *_CLIENT_*, APP_SECRET"| A["app"]
    C -->|"SITE_ADDRESS, ACME_EMAIL, TLS_DIRECTIVE"| P["proxy"]
    C -->|"POSTGRES_PASSWORD"| D["db"]
    C -->|"POSTGRES_PASSWORD, APP_SECRET"| M["migrate"]
```

## Secrets

Only these two are required. One command makes both:

```bash
node tools/generate-secrets.mjs >> .env
```

| Variable | What it does |
|---|---|
| `POSTGRES_PASSWORD` | Password of the administrator of the database. Only `migrate` uses it |
| `APP_SECRET` | At least 32 characters. The site makes its other keys from it |

> [!CAUTION]
> - Never commit `.env`.
> - Do not change `APP_SECRET` later: the two-factor sign-ins that exist would stop working.
> - `POSTGRES_PASSWORD` is only read when the database is created. To change it later, change it in PostgreSQL too.

### One secret, several keys

![APP_SECRET becomes one key for each use](assets/diagrams/one-secret.svg)

<details>
<summary>The same idea in Mermaid</summary>

```mermaid
flowchart LR
    S["APP_SECRET"] -->|"HMAC-SHA-256, seal"| T["Seals the two-factor secrets<br/>AES-256-GCM"]
    S -->|"SHA-256, database:"| D["Password of the role hertz_app"]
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
| `SMTP_HOST` | `mail` (Mailpit) | Your mail server |
| `SMTP_PORT` | `1025` | 587, or 465 |
| `SMTP_USER`, `SMTP_PASSWORD` | Empty | Login |
| `SMTP_FROM` | `hertz@example.com` | Address of the sender |
| `MAIL_PORT` | `8025` | Port of Mailpit on your computer |

See [Emails](10-emails.md).

## Sign-in with other services

A button appears when the client ID of the service is set. The callback address is the same for all:

```text
https://localhost/auth/v1/callback
```

On a server, replace `https://localhost` with your address.

| Service | Variables | Where to create the client |
|---|---|---|
| GitHub | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | <https://github.com/settings/developers> › OAuth Apps |
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | <https://console.cloud.google.com/apis/credentials> › OAuth client ID › Web application |
| LinkedIn | `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` | <https://www.linkedin.com/developers/apps> › Sign In with LinkedIn using OpenID Connect |
| Facebook | `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET` | <https://developers.facebook.com/apps> › Facebook Login |

> [!NOTE]
> Only GitHub has been tested, with a local stand-in. The addresses of the other services follow their documentation.

## Passwords found in leaks

`CHECK_LEAKED_PASSWORDS=true` refuses passwords that are known from leaks (haveibeenpwned.com). Only the first 5 characters of a hash leave the server. If the service does not answer in 3 seconds, the password is accepted.

## Older names

`JWT_SECRET` is used when `APP_SECRET` is not set. `ANON_KEY` is not used any more.

Related: [Deployment](11-deployment.md) · [Emails](10-emails.md) · [Security](06-security.md) · [Troubleshooting](14-troubleshooting.md)
