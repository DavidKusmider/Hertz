---
title: The project side
date: 2026-12-22
tags: [hertz, supabase, setup, docker]
---

![The project side](../assets/banners/supabase/03-project-side.svg)

# The project side

What you do on the computer or on the server that runs Hertz. First finish [the Supabase side](02-supabase-side.md).

```mermaid
flowchart LR
    E[".env<br/>5 values"] --> M["migrate<br/>creates the tables"]
    C["certificates/<br/>supabase.crt"] --> M
    M -->|"then stops"| A["app<br/>answers /api/health"] --> P["proxy<br/>opens 80 and 443"]
```

## 1. The code and `.env`

You need [Docker](https://www.docker.com/) with Docker Compose, and [Node.js](https://nodejs.org/) for the secret.

Do this in a folder that is **not** inside another copy of Hertz:

```bash
git clone -b supabase https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e.git hertz-supabase
```

```bash
cd hertz-supabase
```

```bash
node tools/generate-secrets.mjs >> .env
```

Then add the four values of Supabase to `.env`, with a text editor:

```bash
SUPABASE_URL=https://abcdefghijklmnopqrst.supabase.co
SUPABASE_SECRET_KEY=sb_secret_...
SUPABASE_DB_HOST=aws-0-eu-west-3.pooler.supabase.com
SUPABASE_DB_PASSWORD=...
```

> [!NOTE]
> On Windows, run the command of the secret in Git Bash or in `cmd`. An older PowerShell writes `.env` in UTF-16, and Docker cannot read it.

> [!NOTE]
> A `$` in the database password? Put the value between single quotes: `SUPABASE_DB_PASSWORD='a$b'`.

## 2. The certificate

Put the file that you have downloaded in the folder `certificates`, with this name:

```text
certificates/supabase.crt
```

Git ignores this folder. The file is not a secret.

## 3. Start

```bash
docker compose up -d --build --wait
```

- `migrate` creates the tables, the rules, the bucket and the role `hertz_app`. The first time, look at what it says:

  ```bash
  docker compose logs migrate
  ```

  The last line is `The database is ready.`
- The site is on **<https://localhost>**. For a sign-up on your own computer, the *Site URL* of Supabase has to be `https://localhost` as well.

> [!CAUTION]
> Use an **empty** project. `migrate` changes the default rights of the schema `public`, and does not know the tables of another application.

## 4. On a server

Add your address to `.env`, the same as the *Site URL* in Supabase:

```bash
BIND_ADDRESS=0.0.0.0
SITE_URL=https://chat.example.com
SITE_ADDRESS=chat.example.com
ACME_EMAIL=you@example.com
```

Then start as above. See [Deployment](../11-deployment.md#on-a-server) for the domain and the ports.

## Check that it works

| Do this | You should see |
|---|---|
| Open the address | The home page |
| Create an account | "Check your inbox…", then an email in your language |
| Click on the link | The 12 words, then the conversations |
| *Authentication › Users* in Supabase | The new account |
| *Table Editor › message*, after a first message | An envelope that nobody can read |
| *Storage › hertz*, after a first photo | A file without a readable name |
| *Authentication › Logs*, after a sign-in | Your own IP address, and not the one of the server |

## When it does not work

| Message | Cause | What to do |
|---|---|---|
| `The certificate of the database is missing` | No `certificates/supabase.crt` | [Step 3](02-supabase-side.md#3-download-the-certificate) of the Supabase side |
| `certificate verify failed` | Another certificate | Download it again |
| `password authentication failed` | Wrong `SUPABASE_DB_PASSWORD` | *Database › Settings › Reset database password* |
| `Tenant or user not found` | `SUPABASE_DB_HOST` is of another region, or `SUPABASE_URL` of another project | Copy both again |
| `could not translate host name` | Direct address, without IPv6 | Take the host of the *Session pooler* |
| "Too many attempts" for everybody | Supabase counts one visitor | Turn on [IP address forwarding](02-supabase-side.md#4-settings-of-the-sign-in) |
| No email | The built-in service, or a wrong SMTP login | *Authentication › Logs*, and [step 5](02-supabase-side.md#5-emails) |
| The link of the email leads to another address | The *Site URL* | [Step 4](02-supabase-side.md#4-settings-of-the-sign-in) |

More messages: [Troubleshooting](../14-troubleshooting.md).

Related: [The Supabase side](02-supabase-side.md) · [Supabase on your computer](04-local-supabase.md) · [Deployment](../11-deployment.md)
