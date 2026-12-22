---
title: How Hertz uses Supabase
date: 2026-12-22
tags: [hertz, supabase, architecture]
---

![How it works](../assets/banners/supabase/01-how-it-works.svg)

# How Hertz uses Supabase

Hertz uses three parts of Supabase. Each has one file in the project that speaks to it.

| Part of Supabase | What Hertz keeps there | File |
|---|---|---|
| **Auth** | Accounts, passwords, devices, authenticator apps, links of the emails | `src/server/core/supabase.ts`, `authActions.ts` |
| **PostgreSQL** | Closed envelopes, friends, groups, and the rules | `src/server/core/db.ts` |
| **Storage** | Encrypted photos, files and voices, and the pictures of the profiles | `src/server/files.ts` |

## The browser never talks to Supabase

Most examples on the internet let the browser call Supabase with a *publishable key*. Hertz does not:

- The tokens of the session are in a cookie that scripts cannot read (`HttpOnly`). A script that slips into the page cannot steal them.
- The Data API of Supabase can stay **closed**. One door less.
- Everything goes through the same [checks](../06-security.md) as in the version without Supabase: origin, limits, size, format.

There is one key, the **secret key**. It gives every right, and never leaves the server.

> [!NOTE]
> One exception: to sign in with Google or GitHub, the browser passes through `https://<reference>.supabase.co` for a moment. It carries a code there, and no session.

## A sign-in, and the sessions

![Supabase checks the password and signs a token. For each page, Hertz checks the signature, then asks the database whether the session still exists](../assets/diagrams/supabase/session.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
sequenceDiagram
    participant B as Browser
    participant H as Hertz
    participant A as Supabase Auth
    participant D as PostgreSQL
    B->>H: email, password
    H->>A: signInWithPassword, address of the visitor
    A->>D: bcrypt, new line in auth.sessions
    A-->>H: access token (1 hour), refresh token
    H-->>B: cookie __Host-hertz-session
    Note over B,D: then, for each page
    B->>H: cookie
    H->>H: is the signature right?
    H->>D: read_session: does the session still exist?
    D-->>H: the person
```

</details>

A JWT alone has a known weakness: it works until it expires, even after a sign-out. So Hertz reads the token to know **which** session it is, and asks the database whether that session still exists. A sign-out from another device works at once. From `src/server/core/sessions.ts`:

```ts
const { data } = await supabase().auth.getClaims(token, { allowExpired: true });
if (!data?.claims.session_id) return null;
const [account] = await accounts<Account>("select * from hertz_internal.read_session($1, $2)", [data.claims.sub, data.claims.session_id]);
```

An expired token is accepted here for the same reason: the database decides. `src/proxy.ts` renews the token shortly before its end, on the next page.

## A message

The message is encrypted by the browser. Then:

1. The action opens a transaction, and takes the role `authenticated` for one person. This is the role that Supabase uses for its own API.
2. The function `send_message` checks the rights and saves the envelope.
3. After the commit, socket.io tells the members.

From `src/server/core/db.ts`:

```ts
await client.query("select set_config('role', 'authenticated', true), set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: who.id, session_id: who.session, role: "authenticated" })]);
```

So `auth.uid()` works in the rules, exactly as in the documentation of Supabase.

## A file

The browser encrypts the file and sends it to `/api/files`. Hertz checks the size and the person, then puts the bytes in the private bucket `hertz`, under `shared/`, `avatars/` or `groups/`. Nobody can open the bucket without the secret key, and it has no public address.

## Why keep socket.io?

Supabase has a part named **Realtime**, which can tell a browser that a row has changed. Hertz does not use it:

| | socket.io, as here | Supabase Realtime |
|---|---|---|
| Who holds the session | The server, in an `HttpOnly` cookie | The browser needs a token that scripts can read |
| When a member is removed | The server closes the room at once | Rights are checked at the connection, and when the token is renewed |
| Typing, online state | The same line | Broadcast and Presence |
| Several servers | Needs an adapter | Included |
| Cost | Included in your server | Counted by the plan |

Realtime becomes interesting when Hertz has to run on several machines. It would need a second kind of token, made for this use only.

## Who may do what in the database

| Role | Used by | What it can do |
|---|---|---|
| `postgres` | `migrate`, at the start | Create and change the tables |
| `hertz_app` | The site signs in with it | Four functions for the accounts and the files, and whether a name is free. No table |
| `authenticated` | The site, for one person and one transaction | What the rules of each table allow |
| `anon`, `service_role` | Nobody in Hertz | Nothing on the tables of Hertz: the first migration takes back what Supabase gives by default |

Related: [The Supabase side](02-supabase-side.md) · [Security](../06-security.md) · [socket.io](../tech/06-socket-io.md) · [Supabase, the tool](../tech/09-supabase.md)
