---
title: Next.js
date: 2026-12-22
tags: [hertz, tech-stack, framework, react]
aliases: [App Router, Server actions]
---

![Next.js](../assets/banners/tech/nextjs.svg)

# Next.js

[Next.js](https://nextjs.org/) is a framework on top of [React](react.md). It brings the addresses, the rendering on the server, and the way from a click to the server. Hertz uses version 16.5 with the *App Router*.

## The idea

A page is first made on the server, with its data. The browser shows it at once, then loads the parts that react to a click.

![The server renders the page with its data, the browser hydrates it, then a click calls a server action](../assets/diagrams/tech/nextjs.svg)

The same steps in Mermaid:

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Next.js
    participant P as PostgreSQL
    B->>N: GET /conversations
    N->>P: getSnapshot()
    P-->>N: rows
    N-->>B: HTML, ready to read
    Note over B: hydration: the buttons work
    B->>N: sendMessage(…), a server action
    N->>P: one transaction
    N-->>B: { error: null, row }
```

| Word | Meaning |
|---|---|
| **Server component** | Runs on the server only. It can read the database. The default |
| **Client component** | Starts with `'use client'`. It has buttons, state and effects |
| **Server action** | A function in a file with `"use server"`. The browser calls it like any function |
| **Route handler** | A `route.ts` file: an address that answers with data, not with a page |

## In Hertz: a folder is an address

| File | Address |
|---|---|
| `src/app/page.tsx` | `/` |
| `src/app/(app)/friends/page.tsx` | `/friends`. A name in brackets groups pages without appearing |
| `src/app/(app)/conversations/[conversationId]/page.tsx` | `/conversations/<id>` |
| `src/app/api/files/route.ts` | `/api/files` |

## In Hertz: a server component

The frame of the application reads the account before it draws anything. From `src/app/(app)/layout.tsx`:

```tsx
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { status } = await getAccount();
  if (status === "none") redirect("/login");
  if (status === "second") redirect("/verify");
  const snapshot = await getSnapshot();
```

There is no loading screen and no request from the browser: the data is already in the page.

## In Hertz: a server action

From `src/server/actions.ts`:

```ts
export async function markRead(groupId: string, messageId: number): Promise<Result> {
  if (!isId(groupId) || !Number.isSafeInteger(messageId)) return FAILED;
  return run("markRead", async (db, me) => {
```

> [!IMPORTANT]
> An action is a **public address**. Anybody can call it with any value, without using the page. The TypeScript types do not protect it: each action checks its values, and `run` checks the session.

## In Hertz: before every page

`src/proxy.ts` runs first. It refuses a form that comes from another site, and gives the page a *nonce*: only the scripts that carry it can run. From `src/proxy.ts`:

```ts
if (!["GET", "HEAD"].includes(request.method) && request.headers.get("origin") !== site.origin) {
  return new NextResponse(null, { status: 403 });
}
```

## In Hertz: a small build

`output: 'standalone'` in `next.config.mjs` keeps only the files that run. `tools/pack.mjs` adds those of `socket.js`. See [Docker](docker.md).

## Try it yourself

Create `src/app/hello/page.tsx`, start the project, and open `/hello`:

```tsx
import { headers } from "next/headers";

export default async function Hello() {
  const browser = (await headers()).get("user-agent");
  return <p>This text was written on the server, for {browser}.</p>;
}
```

Then look at the source of the page: the sentence is already in the HTML. Delete the file afterwards.

## Traps

- **What a client component receives is public.** Everything passed from the server to it is written in the page.
- **A variable of the environment** read in a page can be frozen at build time. `src/utils/env.ts` reads it through an object, so one image runs anywhere.
- **After a form, Next.js calls itself** to load the next page. `socket.js` gives it a local address, because the public one goes through the proxy.

Related: [React](react.md) · [socket.io](socket-io.md) · [Security](../06-security.md) · [Architecture](../03-architecture.md#one-request)
