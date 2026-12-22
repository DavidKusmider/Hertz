---
title: Hertz with Supabase
date: 2026-12-22
tags: [hertz, supabase, index]
aliases: [Supabase guide]
---

![Hertz with Supabase](../assets/banners/supabase/README.svg)

# Hertz with Supabase

There are two versions of Hertz. They look the same, and encrypt in the same way. What changes is who keeps the accounts, the tables and the files.

![The browsers speak to Hertz only. Hertz asks Supabase for the accounts, the tables and the files](../assets/diagrams/supabase/architecture.svg)

<details>
<summary>The same architecture in Mermaid</summary>

```mermaid
flowchart LR
    B["The browsers<br/>private keys, encryption"] <-->|"HTTPS and WebSocket"| P
    subgraph Y["Your server: docker compose"]
        P["proxy<br/>Caddy 2"] <--> N["app<br/>Next.js 16 + socket.io"]
    end
    subgraph S["Your project on supabase.com"]
        A["Auth<br/>accounts, sessions, emails"]
        D[("PostgreSQL<br/>row level security")]
        F[("Storage<br/>encrypted files")]
    end
    N -->|"secret key"| A
    N -->|"role hertz_app, TLS"| D
    N -->|"secret key"| F
```

</details>

## The two versions

| | Branch `main` | Branch `supabase` |
|---|---|---|
| Accounts and passwords | Written in the project, Argon2id | Supabase Auth, bcrypt |
| Sessions | A random token, its SHA-256 in the database | A signed token (JWT) and a refresh token, checked in the database too |
| Database | A container on your server | PostgreSQL of your project |
| Files | A volume on your server | A private bucket |
| Emails | Nodemailer, from Hertz | Sent by Supabase, through your SMTP server |
| Google, GitHub, LinkedIn, Facebook | Client IDs in `.env` | Client IDs in Supabase |
| Live messages | socket.io | socket.io, the same code |
| Encryption of the messages | In the browser | In the browser, the same code |
| Containers on your server | 5 | 2, and `migrate`, which stops |
| What you must look after | Backups, updates of PostgreSQL | Limits and price of the plan |

> [!IMPORTANT]
> In both versions, the server cannot read a message. With Supabase, one more company holds the names, the email addresses, and who writes to whom. See [What the server can read](../05-data-model.md#what-the-server-can-read).

**Which one to choose?** Take `main` when you want everything on your own machine. Take `supabase` when you prefer that somebody else runs the database.

## The guide

1. [How it works](01-how-it-works.md): the path of a sign-in, of a message and of a file, and why socket.io stays.
2. [The Supabase side](02-supabase-side.md): create the project, and each setting to change.
3. [The project side](03-project-side.md): `.env`, the certificate, and the start.
4. [Supabase on your computer](04-local-supabase.md): try everything without an account on supabase.com.

> [!TIP]
> In a hurry? Page 4 needs one command and no account. Start there.

Related: [Documentation](../README.md) · [Supabase, the tool](../tech/09-supabase.md) · [Architecture](../03-architecture.md)
