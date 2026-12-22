---
title: Next.js
date: 2026-12-22
tags: [hertz, tech-stack, framework, react]
aliases: [App Router, Server actions, React Server Components]
---

![Next.js](../assets/banners/tech/nextjs.svg)

# Next.js

[Next.js](https://nextjs.org/) is the framework of the site. It uses [React](13-react.md) on both sides: the server prepares the pages, and the browser makes them interactive.

## From a request to a click

![The proxy checks the origin and creates the nonce, the server renders HTML and the RSC payload, and a click sends a POST with the identifier of the action](../assets/diagrams/tech/nextjs.svg)

<details>
<summary>The same sequence in Mermaid</summary>

```mermaid
sequenceDiagram
    participant B as Browser
    participant X as src/proxy.ts
    participant N as Next.js
    participant P as PostgreSQL
    B->>X: GET /conversations + cookie
    X->>N: same request + x-nonce
    N->>P: getAccount(), then getSnapshot() as this person
    P-->>N: rows, after RLS
    N-->>B: HTML + RSC payload + CSP with the nonce
    Note over B: hydration of the client components
    B->>X: POST /conversations/…, header Next-Action: id
    X->>X: Origin = SITE_URL, or 403
    X->>N: deserialises the arguments
    N->>P: one transaction
    N-->>B: RSC stream with the result
```

</details>

How to read it:

1. The browser asks for a page. `src/proxy.ts` runs first and adds the security headers.
2. **Server components** run on the server. They read the database and send finished HTML.
3. **Client components**, marked `'use client'`, become interactive in the browser. This step is called *hydration*.
4. A click calls a **server action**: a function of the server that the browser can call as if it were local.

| Kind | Runs | Example in Hertz |
|---|---|---|
| Server component | On the server | `layout.tsx` reads the conversations |
| Client component | In the browser, after a first drawing on the server | `Recorder.tsx` uses the microphone |
| Server action | On the server | `sendMessage`, `markRead` |

## In Hertz

> [!IMPORTANT]
> A server action looks like a function, but it is an address on the internet. Anybody can call it, with any arguments, without using the page.

So every action begins with checks. From `src/server/actions.ts`:

```ts
if (!isId(groupId) || !Number.isSafeInteger(messageId)) return FAILED;
```

Then come the session, the limit on the number of calls, and the rules of [PostgreSQL](07-postgresql.md).

The header **Content Security Policy** is the second line of defence. Each page gets a random number, the *nonce*, and only the scripts that carry it may run. A script that an attacker manages to insert does not have it.

## More technical

[Next.js](https://nextjs.org/) 16.5 runs [React](13-react.md) on both sides of the network. With the *App Router*, a component is a **server component** unless its file says `'use client'`, and a function marked `"use server"` becomes an HTTP endpoint. For a security review, the question is always the same: what crosses the boundary, and who checks it.

### What is reachable

| Kind | Runs | Reachable from outside |
|---|---|---|
| Server component | On the server, for each request | Through the page |
| Client component | On the server for the first HTML, then in the browser | Its source is public |
| Server action | On the server | **Yes, directly**: a `POST` with its identifier |
| Route handler, `route.ts` | On the server | Yes |
| `src/proxy.ts` | On the server, before the pages | It sees every request of its `matcher` |

### The RSC payload

The server does not only send HTML. It also sends the tree of the components in the *Flight* format, inside `<script>` elements, and React uses it to hydrate.

> [!IMPORTANT]
> **Every property given to a client component is in this payload**, displayed or not. A row passed whole leaks its columns. This is why `src/server/data.ts` names its columns, and why the accounts stay in the schema `auth` of Supabase, which the role of these queries cannot read.

### Server actions are endpoints

The build gives each action an identifier. The browser sends it in the header `Next-Action`, with the serialised arguments in the body. Anybody can replay this request with other arguments, in another order, without the page.

From `src/server/actions.ts`:

```ts
export async function markRead(groupId: string, messageId: number): Promise<Result> {
  if (!isId(groupId) || !Number.isSafeInteger(messageId)) return FAILED;
  return run("markRead", async (db, me) => {
```

Each action follows the same order: format, session (`run`), limit (`isAllowed`), then authorisation in PostgreSQL. The type annotations take no part in it: see [the trust boundary](04-typescript.md#the-trust-boundary).

### Before every page

From `src/proxy.ts`:

```ts
if (!["GET", "HEAD"].includes(request.method) && request.headers.get("origin") !== site.origin) {
  return new NextResponse(null, { status: 403 });
}
```

This check is stricter than the one of Next.js, which compares `Origin` with `Host`. Here the reference is `SITE_URL`, a value of the server. A `POST` **without** the header is refused too.

The same file builds the Content Security Policy:

```ts
`script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
```

- A new nonce for each answer, from `crypto.randomUUID()` (122 random bits). An injected `<script>` without it does not run.
- `'strict-dynamic'`: a script that has the nonce may load others. Browsers that know it ignore `'self'` here, so a file uploaded to the site cannot be used as a script.
- A page must be rendered for each request, or its nonce would be in a cache. The answers carry `cache-control: private, no-cache, no-store`.
- `style-src-attr 'unsafe-inline'` stays, for the positions of the waves. An injection of attributes could change the look, not run code.

> [!CAUTION]
> `src/proxy.ts` does **not** decide who is signed in. CVE-2025-29927 showed why: one header made older versions of Next.js skip this layer entirely. In Hertz the session is checked where the data is read, in `getAccount()` and `asPerson()`, and once more by PostgreSQL.

### The page of the application

From `src/app/(app)/layout.tsx`:

```tsx
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { status } = await getAccount();
  if (status === "none") redirect("/login");
  if (status === "second") redirect("/verify");
  const snapshot = await getSnapshot();
```

A layout is **not** run again when the browser moves between its pages. Its `redirect` is a convenience for the person, never the protection of the data.

### What an attacker looks for

| Attack | State in Hertz |
|---|---|
| Unsafe deserialisation of the Flight format, CVE-2025-55182 ("React2Shell"): code execution before any sign-in | Fixed in the versions used. It proves that the parser of the actions is an exposed surface: apply the updates of React and Next.js at once |
| Request forgery between sites | Origin check, `SameSite=Lax`, and a token in the forms before the sign-in |
| Server-side request forgery through `/_next/image` | `remotePatterns` is a closed list, in HTTPS |
| Open redirect after the sign-in | The destination is one of a few constants. A parameter only chooses between them |
| Secret in the bundle of the browser | No variable starts with `NEXT_PUBLIC_`. This is also why the browser never receives a key of Supabase |
| Code of the server imported by a client component | The build fails on `node:crypto` and `pg`, which do not exist for the browser |

### Verify

The nonce changes, and the policy is there:

```bash
for i in 1 2; do curl -skI https://localhost/ | grep -io "nonce-[^']*" | head -1; done
```

A forged origin is refused before Next.js sees the action (`403`):

```bash
curl -sk -o /dev/null -w "%{http_code}\n" -X POST -H "origin: https://evil.example" -H "next-action: 00" https://localhost/login
```

What a page really sends: open `/conversations`, look at the source, and search for `self.__next_f`. This is the payload.

### Details that matter

- **Standalone.** `output: 'standalone'` traces the files that run. `tools/pack.mjs` adds those of `socket.js`. See [Docker](01-docker.md#the-build-three-stages).
- **`process.env` can be inlined** during the build. `src/utils/env.ts` reads it through an object, so one image runs with any `.env`.
- **`__NEXT_PRIVATE_ORIGIN`**: after a form, Next.js fetches the next page from itself. `socket.js` gives it `http://127.0.0.1:3000`, because the public address goes through Caddy and may not resolve in the container.

Related: [React](13-react.md) · [TypeScript](04-typescript.md) · [Security](../06-security.md) · [Architecture](../03-architecture.md#one-request)
