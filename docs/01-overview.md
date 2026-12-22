---
title: Overview
date: 2026-12-22
tags: [hertz, overview]
aliases: [What is Hertz]
---

![Overview](assets/banners/01-overview.svg)

# Overview

**Hertz** is a chat application with end-to-end encryption.
Text, photos, files and voice messages are encrypted in the browser of the author, and opened in the browsers of the members.
The server carries and stores them, and cannot read them.

The name comes from the unit of frequency. A message is like a radio signal: clear for those who are tuned in, noise for everybody else.
That idea is also the design: every key is drawn as a wave.

It started as a school project at CY Tech, and was then modernised.

## The idea in one picture

![Two browsers hold the private keys. Between them, the proxy, the application and the project of Supabase only carry encrypted messages](assets/architecture.svg)

<details>
<summary>The same idea in Mermaid</summary>

```mermaid
flowchart LR
    A["Ada’s browser<br/>encrypts"] -->|"envelope"| S(("Hertz and Supabase<br/>store, cannot read"))
    S -->|"envelope"| B["Bob’s browser<br/>decrypts"]
    style S fill:#35204f,color:#f3ebfc,stroke:#cbb0f7
    style A fill:#cdf24e,color:#2b1450,stroke:#cdf24e
    style B fill:#cdf24e,color:#2b1450,stroke:#cdf24e
```

</details>

## In numbers

| | |
|---|---|
| Code of the site | About 10,000 lines of TypeScript, in `src/` |
| Encryption | 3 files in `src/crypto/`, about 180 lines |
| Database | 9 tables, next to those of Supabase, created by 7 migration files |
| Containers | 3: `proxy`, `app`, `migrate`. Five more for Supabase on your computer |
| Docker image of the site | About 380 MB, Node.js included |
| Languages | English and French, more than 370 short texts, plus the long pages |
| Looks | 4, each with a light and a dark theme |
| Automatic test | 44 checks, with several people in a real browser |

## Who uses it

| Person | Can do |
|---|---|
| Visitor | See the home page, read the [security docs](https://localhost/security) of the site, create an account |
| Person with an account | Add friends, write, join and create groups, choose a look, manage their devices |
| Co-admin of a group | Also add and remove members, and change the look of the group |
| Owner of a group | Also name co-admins and delete the group |
| Person who runs the server | Start, update, save and repair Hertz. They see the [metadata](05-data-model.md#what-the-server-can-read), not the messages |

There is no administrator account inside the application. See [Administration](08-administration.md).

## What Hertz does not promise

> [!WARNING]
> Hertz is a student project, and no independent expert has checked it.
> It has no forward secrecy: somebody who gets a private key can open the old messages of that person too.
> For a secret that puts somebody in danger, use Signal.

The full list is in [Encryption](07-encryption.md#known-limits).

## Project layout

```text
hertz/
├─ src/
│  ├─ app/            pages, components, the four looks (theme.css, motion.css)
│  │  ├─ (app)/       conversations, friends, notifications, profile
│  │  ├─ api/         snapshot, messages, files, pictures, health
│  │  └─ security/    the security docs of the site
│  ├─ crypto/         keys, envelopes, 12 words: everything runs in the browser
│  ├─ server/         accounts, actions, limits, live messages
│  │  └─ core/        database, Supabase, sessions, cookies, secrets
│  ├─ i18n/           French translation
│  └─ proxy.ts        origin check, renewed sessions, security headers
├─ database/          migrate.sh, and the tables and rules in migrations/
├─ supabase/          settings and emails, for supabase.com
├─ docker/            settings of Caddy, and of Supabase on your computer
├─ docs/              this documentation
├─ tests/             test in a real browser, and the stand-in for GitHub
├─ tools/             secrets, demo accounts, certificate, video, pictures of the docs
├─ socket.js          starts Next.js and socket.io together
├─ docker-compose.yml
└─ docker-compose.local.yml   Supabase on your computer
```

Related: [Hertz with Supabase](supabase/README.md) · [Features](02-features.md) · [Architecture](03-architecture.md) · [Encryption](07-encryption.md) · [Deployment](11-deployment.md)
