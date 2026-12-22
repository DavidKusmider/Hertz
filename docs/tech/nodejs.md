---
title: Node.js
date: 2026-12-22
tags: [hertz, tech-stack, runtime, javascript]
---

![Node.js](../assets/banners/tech/nodejs.svg)

# Node.js

[Node.js](https://nodejs.org/) runs JavaScript outside of the browser. Hertz uses version 26, and needs 24.7 at least.

## The idea

One thread runs all the JavaScript. It never waits: slow work is given to the system, and the thread takes care of somebody else.

![The event loop takes a task, gives the slow part to the system, and takes the next task](../assets/diagrams/tech/nodejs.svg)

The same idea in Mermaid:

```mermaid
flowchart LR
    Q["Queue<br/>requests, answers"] --> L["Event loop<br/>one thread"]
    L -->|"slow work"| S["System<br/>database, files, network"]
    S -->|"done: a callback"| Q
```

This suits a chat well: many people are connected, and each of them does very little.

## In Hertz: one process

`socket.js` starts everything. From `socket.js`:

```js
const app = next({ dev: process.env.NODE_ENV !== "production" });
const handle = app.getRequestHandler();
```

The same process serves the pages with [Next.js](nextjs.md) and the live updates with [socket.io](socket-io.md). An action can speak to a browser directly.

## In Hertz: TypeScript without a compiler

Node.js removes the types of a `.ts` file by itself. So `socket.js` imports TypeScript files directly:

```js
import { asPerson } from "./src/server/core/db.ts";
import { readSession, sessionCookie } from "./src/server/core/sessions.ts";
```

Two consequences:

- the name of the file needs its ending, `.ts`;
- the files of `src/server/core/` cannot use the short form `@/…`, which only Next.js understands.

## In Hertz: what comes with Node.js

| Module | Used for |
|---|---|
| `node:crypto` | Argon2id, HMAC, AES-256-GCM. See [Crypto libraries](crypto-libraries.md) |
| `node:http` | The server that Next.js and socket.io share |
| `node:fs/promises` | The encrypted files, in the volume `files` |

Before Node.js 24.7, Argon2 needed a package with native code. It is now included, and the image is smaller.

## Try it yourself

```js run
console.log("1. start");
setTimeout(() => console.log("4. a timer, later"), 0);
Promise.resolve().then(() => console.log("3. a promise, right after the current code"));
console.log("2. end of the current code");
```

The order may surprise you: the code always finishes before anything that waits.

## Traps

> [!WARNING]
> A long calculation stops **everybody**. This is why Hertz runs Argon2id with the version that uses another thread: `promisify(argon2)`, and not `argon2Sync`.

- The counters of `src/server/limits.ts` and the list of people online are in memory. A restart sets them back to zero.

Related: [Next.js](nextjs.md) · [socket.io](socket-io.md) · [TypeScript](typescript.md) · [Docker](docker.md)
