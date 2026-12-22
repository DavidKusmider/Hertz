---
title: Tech stack, tool by tool
date: 2026-12-22
tags: [hertz, tech-stack, index]
aliases: [Tools, Technologies]
---

![Tech stack](../assets/banners/04-tech-stack.svg)

# Tech stack, tool by tool

19 pages, written for somebody who has to **review, attack or defend** this application. The order is the one of a request that enters the system: the host, the proxy, the process, the database, then the cryptography and the interface.

Each page has the same parts: the mechanism and its protocol, the real code of Hertz, **what an attacker looks for** and the state here, commands to **verify** the claims, and the details that matter. What is not covered is written too.

For the short list with every version, see [Tech stack](../04-tech-stack.md).

```mermaid
flowchart TB
    subgraph host["01 Docker: the host"]
        C["02 Caddy<br/>TLS"] --> N["03 Node.js<br/>04 TypeScript"]
        subgraph app["one process"]
            N --> X["05 Next.js"]
            N --> S["06 socket.io"]
        end
        X --> G["08 pg"] --> P[("07 PostgreSQL<br/>row level security")]
        X --> M["09 Supabase<br/>Auth and Storage"]
    end
    subgraph browser["The browser"]
        W["10 Web Crypto<br/>11 Crypto libraries"] --- I["12 IndexedDB"]
        R["13 React"] --- T["14 Tailwind CSS<br/>15 Headless UI<br/>16 Small libraries"]
        A["17 Audio and canvas"]
    end
    browser <-->|"HTTPS and WebSocket"| C
```

## Deployment

1. [Docker](01-docker.md): OCI images, namespaces, capabilities, seccomp, and a hardened override.
2. [Caddy](02-caddy.md): ACME, the TLS versions and suites that are really negotiated, trusted proxies.

## Server

3. [Node.js](03-nodejs.md): the event loop, the thread pool, and one trust domain.
4. [TypeScript](04-typescript.md): what the types prove, and where the checks at run time start.
5. [Next.js](05-nextjs.md): the RSC payload, server actions as endpoints, CSP with a nonce.
6. [socket.io](06-socket-io.md): the packets of the three layers, hijacking between sites, rooms.

## Data and accounts

7. [PostgreSQL](07-postgresql.md): roles, policies, `security definer`, and what stays on the disk.
8. [pg](08-pg.md): the wire protocol, bound parameters, and the identity in a pool.
9. [Supabase](09-supabase.md): Auth, Storage, JWT, and the secret key that ignores every rule.

## Cryptography

10. [Web Crypto](10-web-crypto.md): the parameters, the construction, and what it does not give.
11. [Crypto libraries](11-crypto-libraries.md): BIP-39, bcrypt and Argon2id, HMAC, TOTP.
12. [IndexedDB](12-indexeddb.md): the private keys in the browser, and at rest.

## Interface

13. [React](13-react.md): reconciliation, output encoding, races.
14. [Tailwind CSS](14-tailwind-css.md): a compiler, custom properties, and CSS as an attack surface.
15. [Headless UI](15-headless-ui.md): the contract of a modal dialog.
16. [Small libraries](16-small-libraries.md): clsx, react-icons, react-hot-toast, and how to review a dependency.
17. [Audio and canvas](17-web-audio.md): recording, hostile media, and what the size reveals.

## Quality

18. [ESLint](18-eslint.md): what static analysis finds, and what it cannot.
19. [Playwright](19-playwright.md): the security properties that are tested.

## By question

| Question | Pages |
|---|---|
| What does a compromise of the server give? | [Node.js](03-nodejs.md#one-process-one-trust-domain), [Supabase](09-supabase.md#the-keys), [PostgreSQL](07-postgresql.md#what-rls-does-not-cover), [Web Crypto](10-web-crypto.md#what-the-construction-does-not-give) |
| What does an XSS give? | [React](13-react.md#xss-what-react-covers), [Next.js](05-nextjs.md#before-every-page), [IndexedDB](12-indexeddb.md#at-rest) |
| What does a stolen database give? | [Crypto libraries](11-crypto-libraries.md#the-hash-of-the-passwords), [PostgreSQL](07-postgresql.md#what-stays-on-the-disk) |
| What does an observer of the network see? | [Caddy](02-caddy.md#what-is-negotiated), [socket.io](06-socket-io.md#what-an-attacker-looks-for), [Audio and canvas](17-web-audio.md#what-the-server-learns) |
| How do I harden a server? | [Docker](01-docker.md#hardening), [Caddy](02-caddy.md#details-that-matter) |

> [!TIP]
> The examples named `try-….mjs` run with `node`, in the folder of the project, after `npm install`. Git ignores them. Delete them afterwards.

Related: [Documentation](../README.md) · [Tech stack](../04-tech-stack.md) · [Architecture](../03-architecture.md) · [Security](../06-security.md)
