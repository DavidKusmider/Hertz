---
title: Hertz documentation
date: 2026-12-22
tags: [hertz, index, documentation]
aliases: [Docs home, Hertz docs]
---

![Hertz documentation](assets/banner.svg)

# Hertz documentation

This is the technical documentation of **Hertz**, a chat application where the server carries everything and can read nothing.
It explains what the application does, how it is built, and how to run it.

> [!TIP]
> **Reading this in Obsidian?** Open the `docs` folder as a vault (*Open folder as vault*), or copy it into your vault.
> Every link is a normal relative Markdown link, so the graph view, the backlinks and GitHub all work.
> Mermaid charts and callouts are drawn by both.

![Demo: home page, sign-up, 12 words, group, live messages, voice message, shared photos, dark theme and security docs](media/demo.gif)

*2× speed · [full-speed MP4](media/demo.mp4)*

## Map of the documentation

```mermaid
flowchart LR
    IDX(("Index")):::hub
    IDX --> OV["Overview"] --> FE["Features"]
    IDX --> AR["Architecture"] --> TS["Tech stack"] --> TT["Tool by tool"]
    AR --> DM["Data model"]
    AR --> SE["Security"] --> EN["Encryption"]
    FE --> AD["Administration"]
    FE --> LA["Languages"]
    FE --> EM["Emails"]
    IDX --> DE["Deployment"] --> CF["Configuration"]
    DE --> TE["Testing"]
    DE --> TR["Troubleshooting"]
    classDef hub fill:#cdf24e,stroke:#cdf24e,color:#2b1450
    classDef default fill:#35204f,stroke:#cbb0f7,color:#f3ebfc
```

## Pages

**Start here**
- [Overview](01-overview.md): what Hertz is, who uses it, and the numbers on one page.
- [Features](02-features.md): everything you can do, with screenshots.

**How it is built**
- [Architecture](03-architecture.md): the containers, the path of one request, and the live updates.
- [Tech stack](04-tech-stack.md): each tool, its version, why it is there, and what you need to provide.
- [Tech stack, tool by tool](tech/README.md): 19 pages, from Docker to Playwright, with protocols, the real code, attacks and commands to verify.
- [Data model](05-data-model.md): the tables, the rules, and what the server can read.
- [Security](06-security.md): passwords, sessions, limits, sign-in services, database roles and HTTP headers.
- [Encryption](07-encryption.md): the keys, the 12 words, and the life of a message.

**The other subjects**
- [Administration](08-administration.md): the roles in a group, backups, and help for somebody who is locked out.
- [Languages](09-languages.md): English and French, and how to add a text or a language.
- [Emails](10-emails.md): the two emails, Mailpit, and a real mail server.

**Run it**
- [Deployment](11-deployment.md): on your computer, on a server, updates, and certificates.
- [Configuration](12-configuration.md): each variable of `.env`.
- [Testing](13-testing.md): the automatic test, and what it does not cover.
- [Troubleshooting](14-troubleshooting.md): known messages, and what to do.

## Animated diagrams

| Diagram | Explains | Page |
|---|---|---|
| [Architecture](assets/architecture.svg) | Who holds the keys, and what is in between | [Architecture](03-architecture.md) |
| [Rooms of socket.io](assets/diagrams/tech/socket-io-rooms.svg) | Who hears what, and who does not | [socket.io](tech/06-socket-io.md#rooms) |
| [One request](assets/request-flow.svg) | From a click to the database, and to the other browsers | [Architecture](03-architecture.md#one-request) |
| [Sign-in](assets/diagrams/sign-in-sequence.svg) | Password, session and second step | [Security](06-security.md#signing-in) |
| [Sign-in services](assets/diagrams/oauth-sequence.svg) | OAuth with `state` and PKCE | [Security](06-security.md#google-github-linkedin-and-facebook) |
| [Attempts](assets/diagrams/attempts.svg) | Why guessing a password stops | [Security](06-security.md#limits) |
| [Row level security](assets/diagrams/row-level-security.svg) | Two roles of the database | [Security](06-security.md#row-level-security) |
| [Keys and words](assets/diagrams/identity.svg) | Where the keys are, and what 12 words can do | [Encryption](07-encryption.md#the-keys-of-a-person) |
| [Envelope](assets/diagrams/envelope.svg) | AES, RSA and the signature together | [Encryption](07-encryption.md#closing-a-message) |
| [Life of a message](assets/diagrams/message-sequence.svg) | From Ada to Bob | [Encryption](07-encryption.md#the-life-of-a-message) |
| [Roles in a group](assets/diagrams/group-roles.svg) | Member, co-admin, owner | [Administration](08-administration.md#roles-in-a-group) |
| [Language](assets/diagrams/language.svg) | From the button to the French text | [Languages](09-languages.md#how-the-language-is-chosen) |
| [Link of an email](assets/diagrams/email-sequence.svg) | One use, one hour, four attempts | [Emails](10-emails.md#from-the-click-to-the-link) |
| [Deployment](assets/deploy-pipeline.svg) | What `docker compose up --build` does | [Deployment](11-deployment.md) |
| [One secret](assets/diagrams/one-secret.svg) | The keys that come from `APP_SECRET` | [Configuration](12-configuration.md#one-secret-several-keys) |
| [Test stack](assets/diagrams/test-stack.svg) | Several people, on containers of their own | [Testing](13-testing.md) |

## Files in this folder

| Folder | Content |
|---|---|
| [`tech/`](tech/README.md) | One page for each tool |
| `assets/` | Animated SVGs: the main banner, `banners/` (one for each page) and `diagrams/`. The folder `tech/` in each belongs to the pages of the tools. Drawn by the scripts of `tools/docs/` |
| `media/` | The demo video (`demo.mp4`) and GIF (`demo.gif`) |
| `screenshots/` | Screenshots of the main README and of [Features](02-features.md) |

Related: [main README on GitHub](https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e#readme)
