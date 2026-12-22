---
title: Node.js
date: 2026-12-22
tags: [hertz, tech-stack, server, runtime]
aliases: [Event loop, libuv, V8]
---

![Node.js](../assets/banners/tech/nodejs.svg)

# Node.js

[Node.js](https://nodejs.org/) runs JavaScript outside of the browser. The whole site is one Node.js process: it renders the pages, runs the actions and keeps the live connections open.

## The event loop

![Each turn of the loop runs the timers, the network callbacks and the deferred ones. Blocking work goes to the pool of libuv](../assets/diagrams/tech/nodejs.svg)

<details>
<summary>The same loop in Mermaid</summary>

```mermaid
flowchart LR
    T["timers<br/>setTimeout"] --> P["poll<br/>epoll_wait: sockets"] --> C["check<br/>setImmediate"] --> X["close"] --> T
    P -.->|"fs, dns.lookup,<br/>argon2"| W["libuv pool<br/>4 threads"]
    W -.->|"callback"| P
    M["microtasks<br/>promises, nextTick"] -.- T
```

</details>

One thread runs all the JavaScript. This works for many people because the thread **never waits**:

1. A request arrives, and its code starts.
2. It needs the database. Node.js sends the query, then immediately takes the next request.
3. The answer arrives. The rest of the code joins a queue, and runs when the thread is free.

The other side: a long calculation blocks **everybody**. This is why the hash of a password, about 100 ms, runs on another thread: `promisify(argon2)`, and never `argon2Sync`.

## In Hertz

`socket.js` starts the server and gives it to both parts, [Next.js](05-nextjs.md) for the pages and [socket.io](06-socket-io.md) for the live updates:

```js
const app = next({ dev: process.env.NODE_ENV !== "production" });
const handle = app.getRequestHandler();
```

As they share one process, an action can tell the browsers about a new message without another service in between. The price: the list of the people online and the counters of the limits are in memory, so a restart forgets them.

Node.js also reads TypeScript by itself: it removes the types and runs the rest. `socket.js` needs no build.

## More technical

[Node.js](https://nodejs.org/) 26 embeds V8 and `libuv`. One thread runs the JavaScript. The network uses the readiness interface of the kernel (`epoll` on Linux), and a pool of four threads takes the work that would block. Hertz is **one process** that serves the pages, the actions and the WebSockets.

### Phases and threads

- Between two callbacks, the queue of **microtasks** is emptied completely. A promise that always creates another one starves the loop.
- PostgreSQL, SMTP and WebSockets are sockets: they need no thread. `fs`, `dns.lookup` and the asynchronous functions of `node:crypto` share the pool, `UV_THREADPOOL_SIZE` (4 by default).
- A synchronous calculation blocks everybody. This makes a slow regular expression or a synchronous hash a **denial of service**, not a detail of speed.

This is why `src/server/core/passwords.ts` uses the asynchronous form:

```ts
const run = promisify(argon2);
```

Measured on 4 cores, with the parameters of Hertz: one hash takes about 100 ms. Eight at once take about 500 ms, and the loop is never blocked for more than 15 ms. At most four run together, so the memory stays bounded: 4 × 64 MB, whatever the number of sign-ins. The other side of this limit: a flood of sign-ins delays every file access, because they share the pool. The [limits](../06-security.md#limits) keep it short.

### One process, one trust domain

`socket.js` creates the HTTP server, then gives it to [Next.js](05-nextjs.md) and to [socket.io](06-socket-io.md):

```js
const app = next({ dev: process.env.NODE_ENV !== "production" });
const handle = app.getRequestHandler();
```

| Consequence | Detail |
|---|---|
| Simple live updates | An action calls `globalThis.hertzIo` directly, without a broker |
| State in memory | The counters of `src/server/limits.ts` and the people online are lost at a restart, and are not shared by a second instance |
| No separation inside | Code execution in any dependency reads `APP_SECRET`, the pool of connections, and the messages **still encrypted** |

The last line gives the threat model: a compromised server cannot decrypt the messages that it stores. It can serve a modified page, which then can.

### TypeScript without a compiler

Node.js removes the types when it loads a `.ts` file: they are replaced by spaces, so line numbers stay right.

```js
import { asPerson } from "./src/server/core/db.ts";
import { readSession, sessionCookie } from "./src/server/core/sessions.ts";
```

- Nothing is checked at this moment: `tsc` does it before. See [TypeScript](04-typescript.md).
- Only *erasable* syntax works: no `enum`, no parameter property.
- The extension is required, and the alias `@/` of `tsconfig.json` does not exist. The files of `src/server/core/` follow both rules, because `socket.js` and `tools/seed-demo.ts` load them outside of Next.js.

### The HTTP server

`llhttp` parses the requests, in strict mode. The defaults of Node.js 26 apply:

| Limit | Value | Against |
|---|---|---|
| `headersTimeout` | 60 s | Slowloris: headers sent byte by byte |
| `requestTimeout` | 300 s | A body that never ends |
| `maxHeaderSize` | 16 KiB | Memory |
| `keepAliveTimeout` | 5 s | Idle connections |

Caddy stands in front, so a client never talks to this parser directly. Bodies are bounded by the application: `readBody` in `src/server/request.ts` counts the bytes **while** it reads, because `Content-Length` can lie or be absent.

### Supply chain

| Point | State |
|---|---|
| Resolution | `package-lock.json`, about 520 entries with the development tools, each with a SHA-512 |
| Installation | `npm ci`, in a build stage that is thrown away |
| Delivery | `tools/pack.mjs` traces the imports: only the files that run are in the image, and npm is removed |
| Known flaws | `npm audit`, 0 at the date of this page. It knows published flaws only |
| Install scripts | **Allowed.** A malicious `postinstall` runs in the build container, with network access but without the secrets of `.env` |

### Verify

Timers, promises and the loop, in the order that surprises:

```js run
import { readFile } from "node:fs";

setTimeout(() => console.log("5. timers phase"), 0);
readFile(process.argv[1], () => {
  setTimeout(() => console.log("7. timers, next turn"), 0);
  setImmediate(() => console.log("6. check phase, same turn"));
});
process.nextTick(() => console.log("3. nextTick queue"));
Promise.resolve().then(() => console.log("4. microtasks"));
console.log("1. synchronous");
console.log("2. still synchronous");
```

The lines 1 to 4 finish before the loop starts its first turn. The order of 3 and 4 is not the same in every version of Node.js for an ES module: do not build on it.

How long the loop is blocked by a synchronous hash, compared with the pool:

```js run
import { argon2, argon2Sync, randomBytes } from "node:crypto";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { promisify } from "node:util";

const options = { message: "a password", nonce: randomBytes(16), memory: 65536, passes: 3, parallelism: 4, tagLength: 32 };
const measure = async (name, work) => {
  const delay = monitorEventLoopDelay({ resolution: 1 });
  delay.enable();
  await new Promise((resolve) => setTimeout(resolve, 20));
  await work();
  await new Promise((resolve) => setTimeout(resolve, 20));
  delay.disable();
  console.log(`${name}: the loop was blocked for ${(delay.max / 1e6).toFixed(0)} ms at most`);
};
await measure("argon2Sync", () => { argon2Sync("argon2id", options); });
await measure("argon2    ", () => promisify(argon2)("argon2id", options));
```

### Details that matter

- **An unhandled rejection ends the process.** Docker restarts it (`restart: unless-stopped`), every WebSocket reconnects, and the counters start from zero. A crash that a visitor can trigger is therefore also a way around the limits.
- **`process.env` is read through a variable** in `src/utils/env.ts`. Otherwise Next.js can inline the value at build time, and a secret or an address ends up in the image.
- **Two instances** need a shared store for the limits, and an adapter for [socket.io](06-socket-io.md#more-than-one-process).

Related: [Docker](01-docker.md) · [Next.js](05-nextjs.md) · [socket.io](06-socket-io.md) · [Crypto libraries](11-crypto-libraries.md)
