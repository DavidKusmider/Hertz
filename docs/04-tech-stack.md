---
title: Tech stack
date: 2026-12-22
tags: [hertz, tech-stack]
---

![Tech stack](assets/banners/04-tech-stack.svg)

# Tech stack

Each tool has its own page, with charts, the real code and an example to run: see [Tech stack, tool by tool](tech/README.md).

```mermaid
flowchart TB
    subgraph browser["Browser"]
        R["React 19"] --- W["Web Crypto"] --- I["IndexedDB"]
    end
    subgraph app["app: Node.js 26"]
        N["Next.js 16"] --- S["socket.io 4"] --- C["node:crypto"]
    end
    subgraph data["Data"]
        P[("PostgreSQL 17")] --- F[("Files")]
    end
    browser <-->|"Caddy 2: HTTPS"| app <-->|"pg"| data
```

## Site

| Tool | Version | Why it is there |
|---|---|---|
| [Node.js](tech/nodejs.md) | 26 | Runs the site. It reads TypeScript by itself, so `socket.js` needs no compiler |
| [Next.js](tech/nextjs.md) | 16.5 | Pages rendered on the server, and server actions for every change |
| [React](tech/react.md) | 19.3 | The interface |
| [TypeScript](tech/typescript.md) | 6.0 | One language from the encryption to the database queries |
| [Tailwind CSS](tech/tailwind-css.md) | 3.4 | Layout. The colours are CSS variables, in `src/app/theme.css` |
| [Headless UI](tech/headless-ui.md) | 2.2 | Dialogs that keep the keyboard focus |
| [react-icons](tech/small-libraries.md) | 5.7 | Icons |
| [react-hot-toast](tech/small-libraries.md) | 2.6 | Short messages at the edge of the screen |
| [socket.io](tech/socket-io.md) | 4.8 | Live updates |

## Encryption and accounts

| Tool | Version | Why it is there |
|---|---|---|
| [Web Crypto](tech/web-crypto.md) | In the browser | AES-256-GCM, RSA-OAEP, ECDSA, HKDF and random numbers |
| [@noble/hashes](tech/crypto-libraries.md) | 2.5 | SHA-256 of a public key, to draw its signal at once |
| [@scure/bip39](tech/crypto-libraries.md) | 2.5 | The 12 words |
| [node:crypto](tech/crypto-libraries.md) | In Node.js | Argon2id, HMAC, AES-256-GCM on the server |
| [bcryptjs](tech/crypto-libraries.md) | 3.0 | Only reads the passwords of accounts from the first versions |
| [uqr](tech/small-libraries.md) | 0.1 | QR code of the two-factor sign-in, drawn on the server |

There is no library for the accounts, the OAuth sign-in or the codes: the code is in `src/server/`, and is short enough to read.

## Data and services

| Tool | Version | Why it is there |
|---|---|---|
| [PostgreSQL](tech/postgresql.md) | 17 | Tables, functions and row level security |
| [pg](tech/pg.md) | 8.23 | Speaks to PostgreSQL. There is no ORM: the queries are plain SQL |
| [Caddy](tech/caddy.md) | 2 | HTTPS, with certificates that renew themselves |
| [Nodemailer](tech/nodemailer.md) | 11 | Sends the emails |
| [Mailpit](tech/nodemailer.md) | 1.27 | Keeps the emails on this computer |
| [Docker Compose](tech/docker.md) | 2 or newer | Starts everything |

## For the developer

| Tool | Version | Why it is there |
|---|---|---|
| [ESLint](tech/eslint.md) | 9 | Rules of Next.js |
| [Playwright](tech/playwright.md) | 1.63 | The test in a real browser, and the demo video |
| Python 3 | Standard library only | Draws the pictures of this documentation |

## What you need to provide

| What | Required | How |
|---|---|---|
| Docker with Docker Compose | Yes | [docker.com](https://www.docker.com/) |
| Two secrets | Yes | `node tools/generate-secrets.mjs >> .env` makes both |
| A domain, ports 80 and 443 | On a server | See [Deployment](11-deployment.md#on-a-server) |
| An SMTP server | On a server | See [Emails](10-emails.md#a-real-mail-server) |
| Client IDs of Google, GitHub, LinkedIn, Facebook | No | See [Configuration](12-configuration.md#sign-in-with-other-services) |

Related: [Tool by tool](tech/README.md) · [Architecture](03-architecture.md) · [Configuration](12-configuration.md) · [Testing](13-testing.md)
