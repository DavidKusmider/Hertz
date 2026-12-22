---
title: Architecture
date: 2026-12-22
tags: [hertz, architecture, docker]
---

![Architecture](assets/banners/03-architecture.svg)

# Architecture

![Two browsers, the Caddy proxy, the Next.js application, and the project of Supabase with its accounts, tables and files](assets/architecture.svg)

<details>
<summary>The same architecture in Mermaid</summary>

```mermaid
flowchart LR
    A["Ada’s browser<br/>private key, encryption"] <-->|HTTPS| P
    B["Bob’s browser<br/>private key, decryption"] <-->|HTTPS| P
    subgraph S["docker compose"]
        P["proxy<br/>Caddy 2"] <--> N["app<br/>Next.js 16 + socket.io"]
        M["migrate<br/>updates the tables, then stops"]
    end
    subgraph Y["Supabase project"]
        U["Auth<br/>accounts, sessions"]
        D[("PostgreSQL 17<br/>row level security")]
        F[("Storage<br/>encrypted files")]
    end
    N --> U
    N <--> D
    N <--> F
    M --> D
    U -.->|optional| O["Google, GitHub,<br/>LinkedIn, Facebook"]
    U -->|emails| T["SMTP server"]
```

</details>

## The containers

| Service | Image | Job | Ports open on the computer |
|---|---|---|---|
| `proxy` | `caddy:2-alpine` | HTTPS and its certificates, compression, hides the files of the project | 80 and 443 |
| `app` | `hertz-supabase`, built here | Pages, actions, live messages | None |
| `migrate` | `postgres:17-alpine` | Applies the new SQL files, sets the password of the site, then stops | None |
| `demo` | `hertz-supabase` | Only on request: creates the demo accounts | None |

The accounts, the tables and the files are in a project of **Supabase**. It is on supabase.com, or on your computer with `docker-compose.local.yml`. See [Hertz with Supabase](supabase/README.md).

Next.js and socket.io run in **one process**, started by `socket.js`. So an action can send a live update without a message queue in between.

## One request

![One click passes Caddy, src/proxy.ts, the action and PostgreSQL, then socket.io tells the other browsers](assets/request-flow.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
flowchart LR
    B["① Browser<br/>encrypts"] --> C["② Caddy<br/>HTTPS"] --> P["③ src/proxy.ts<br/>origin, headers"] --> A["④ Action<br/>session, limits, format"] --> D["⑤ PostgreSQL<br/>row level security"]
    A -->|"after the commit"| S["⑥ socket.io"] --> R["Room of the conversation"] --> O["The other browsers<br/>decrypt"]
```

</details>

1. The browser encrypts, then calls a server action.
2. **Caddy** ends HTTPS. It answers 404 for files that belong to the project, such as `/.env` or `/docker/…`.
3. **`src/proxy.ts`** refuses a form or an action that comes from another site, renews the session when it is about to expire, and gives the page a new nonce for its scripts.
4. **The action** (`src/server/actions.ts`) checks the session, counts the attempts, and checks the size and the format.
5. **PostgreSQL** runs one transaction in the name of the person. Its rules decide again. See [Security](06-security.md#row-level-security).
6. Once the change is saved, **socket.io** tells the members who are online.

## Live updates

A browser opens one socket connection. The server puts it in rooms after it has checked the session cookie:

| Room | Who is in it | Used for |
|---|---|---|
| `u:<person>` | Every tab of one person | Their lists have changed, a friend comes online |
| `s:<session>` | Every tab of one device | Sign-out from another device |
| `g:<group>` | The members of a conversation who are online | New, edited or deleted message, typing |

| Event | Direction | Content |
|---|---|---|
| `message` | To the browser | The envelope, never a text |
| `changed` | To the browser | Nothing: the browser loads `/api/snapshot` again |
| `presence`, `typing` | To the browser | Identifiers |
| `person`, `person_gone` | To the browser | Name, picture and public key of a person |
| `signed_out` | To the browser | This device has been signed out |
| `typing` | From the browser | The only event that a browser may send, once a second at most |

## Pages and addresses

| Address | What it is |
|---|---|
| `/`, `/login`, `/signup`, `/forgot`, `/reset`, `/verify`, `/error` | Before the sign-in, and the second step |
| `/conversations`, `/conversations/<id>`, `/friends`, `/notifications`, `/profile` | The application |
| `/security` and its six pages | The security docs |
| `/api/snapshot` | Everything the frame of the application shows |
| `/api/messages` | The envelopes: 100 at a time for one conversation, 1000 for the search |
| `/api/files`, `/api/avatar`, `/api/groups/<id>` | Encrypted files, profile pictures, pictures of groups |
| `/api/health` | For Docker: the site answers and reaches its database |
| `/auth/login`, `/auth/callback`, `/auth/confirm`, `/auth/logout` | Way to a sign-in service and back, links of the emails, sign-out |

## Design choices

| Choice | Why |
|---|---|
| Encryption in the browser, not on the server | A copy of the server then gives no message |
| Supabase for the accounts, the tables and the files | No database to look after. The price: a company to trust. See [the two versions](supabase/README.md#the-two-versions) |
| The browser never talks to Supabase | No token that a script could read. See [How it works](supabase/01-how-it-works.md#the-browser-never-talks-to-supabase) |
| Rules in the database | A query that forgets its condition shows nothing more |
| One process | Simple to run. The price: it cannot be spread over several machines. See [Security](06-security.md#known-limits) |
| English texts as keys | No text can be missing. See [Languages](09-languages.md) |

Related: [Hertz with Supabase](supabase/README.md) · [Tech stack](04-tech-stack.md) · [Data model](05-data-model.md) · [Security](06-security.md) · [Deployment](11-deployment.md)
