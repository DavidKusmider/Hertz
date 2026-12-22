---
title: Tech stack, tool by tool
date: 2026-12-22
tags: [hertz, tech-stack, index]
aliases: [Tools, Technologies]
---

![Tech stack](../assets/banners/04-tech-stack.svg)

# Tech stack, tool by tool

One page for each tool. Each has the same parts: **the idea**, how it works with a chart, **how Hertz uses it** with the real code, something to **try yourself**, and the **traps**.

For the short list with every version, see [Tech stack](../04-tech-stack.md).

```mermaid
flowchart TB
    subgraph browser["In the browser"]
        R["React"] --- T["Tailwind CSS"] --- H["Headless UI"]
        W["Web Crypto"] --- I["IndexedDB"] --- A["Audio and canvas"]
    end
    subgraph server["On the server"]
        C["Caddy"] --> N["Node.js"]
        N --- X["Next.js"]
        N --- S["socket.io"]
        N --> G["pg"]
        N --> J["supabase-js"]
    end
    subgraph supabase["Supabase"]
        G --> P[("PostgreSQL")]
        J --> U["Auth and Storage"]
        U --> P
    end
    browser <-->|"HTTPS and WebSocket"| C
```

## Where to start

| You want to understand… | Read, in this order |
|---|---|
| How a message arrives at once | [socket.io](socket-io.md), then [Node.js](nodejs.md) |
| How a message stays secret | [Web Crypto](web-crypto.md), [Crypto libraries](crypto-libraries.md), [IndexedDB](indexeddb.md) |
| How a page is made | [React](react.md), then [Next.js](nextjs.md) |
| Why nobody reads the data of somebody else | [PostgreSQL](postgresql.md), then [pg](pg.md) |
| Who keeps the accounts and the files | [Supabase](supabase.md), then [How Hertz uses it](../supabase/01-how-it-works.md) |
| How to put it on a server | [Docker](docker.md), then [Caddy](caddy.md) |

## The site

- [Node.js](nodejs.md): one process that never waits.
- [Next.js](nextjs.md): pages made on the server, and actions for every change.
- [React](react.md): the screen is a function of the state.
- [TypeScript](typescript.md): mistakes found before anybody clicks.
- [Tailwind CSS](tailwind-css.md): small classes, and colours that are variables.
- [Headless UI](headless-ui.md): dialogs that keep the keyboard inside.
- [Small libraries](small-libraries.md): clsx, react-icons and react-hot-toast.
- [socket.io](socket-io.md): one open line, and rooms on it.

## The browser and its secrets

- [Web Crypto](web-crypto.md): AES, RSA and signatures, already in the browser.
- [Crypto libraries](crypto-libraries.md): the 12 words, fingerprints, and slow hashes.
- [IndexedDB](indexeddb.md): where the private keys sleep.
- [Audio and canvas](web-audio.md): voice messages, and the drawn wave.

## Data and services

- [Supabase](supabase.md): accounts, tables and files, ready to use.
- [PostgreSQL](postgresql.md): the database that also checks who asks.
- [pg](pg.md): ten connections, shared by everybody.
- [Docker](docker.md): the same machine everywhere.
- [Caddy](caddy.md): HTTPS that renews itself.

## For the developer

- [ESLint](eslint.md): rules that read the code.
- [Playwright](playwright.md): a robot with a real browser.

> [!TIP]
> The examples named `try-….mjs` run with `node`, in the folder of the project, after `npm install`. Delete them afterwards.

Related: [Documentation](../README.md) · [Tech stack](../04-tech-stack.md) · [Architecture](../03-architecture.md)
