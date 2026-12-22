---
title: Supabase
date: 2026-12-22
tags: [hertz, tech-stack, supabase, database, accounts]
aliases: [supabase-js, GoTrue, Supabase Auth, Supabase Storage, JWT]
---

![Supabase](../assets/banners/tech/supabase.svg)

# Supabase

[Supabase](https://supabase.com/) is a hosted [PostgreSQL](07-postgresql.md) with ready-made services in front of it: the accounts (**Auth**), the files (**Storage**) and others that Hertz does not use. It is open source, so it also runs [on your computer](../supabase/04-local-supabase.md).

## Everything ends in PostgreSQL

![Auth, Storage, the Data API and Realtime stand in front of one PostgreSQL. Hertz uses Auth, Storage and the database](../assets/diagrams/tech/supabase.svg)

<details>
<summary>The same idea in Mermaid</summary>

```mermaid
flowchart LR
    B["Browser"] -->|"HTTPS: the only door"| H["Hertz"]
    H -->|"secret key"| A["Auth<br/>schema auth"] --> P[("PostgreSQL")]
    H -->|"secret key"| S["Storage<br/>schema storage"] --> P
    H -->|"hertz_app, TLS"| P
    X["Data API, Realtime,<br/>Edge Functions<br/>not used here"] -.-> P
```

</details>

Each service keeps its data in the same database. So one query can join an account, a message and a file, and one set of rules protects them.

| Part | What it does | In Hertz |
|---|---|---|
| Auth | Passwords, sessions, emails, two-factor codes, Google and others | Yes |
| Database | The tables and their rules | Yes |
| Storage | The files, encrypted before they arrive | Yes |
| Data API | Lets a browser read the tables directly | No: turned off |
| Realtime | Tells the browsers what changed | No: [socket.io](06-socket-io.md) |

## In Hertz

Many projects let the browser talk to Supabase. Hertz does not: **the browser only talks to the site**, and the site talks to Supabase.

- The **secret key** of Supabase ignores every rule. It stays in `.env`, on the server.
- The session is in a cookie that the scripts of the page cannot read.
- At each request, the site checks the signature of the session **and** asks the database whether it still exists. Signing out works at once.
- Supabase sees who talks to whom, when, and the size. It cannot read a message or a photo.

## More technical

[Supabase](https://supabase.com/) is a managed [PostgreSQL](07-postgresql.md) with several HTTP services in front of it: Auth (*GoTrue*, in Go), Storage, a Data API (*PostgREST*) and Realtime. They all share one database, one set of roles and one format of token. Its code is open, so the same services also run [on your computer](../supabase/04-local-supabase.md).

### The services and their roles

| Part | Role in the database | In Hertz |
|---|---|---|
| **Auth** | `supabase_auth_admin` | Yes: accounts, sessions, TOTP, OAuth, emails |
| **Database** | Yours | Yes, with [pg](08-pg.md) and the role `hertz_app` |
| **Storage** | `supabase_storage_admin` | Yes: one private bucket |
| **Data API** | `authenticator`, then the role of the token | No: turned off |
| **Realtime** | Reads the write-ahead log | No: [socket.io](06-socket-io.md) |

The usual design of Supabase puts a key in the page, and lets the browser query the tables through the Data API. Row level security is then the **only** barrier. Hertz keeps its own server in between, and the browser never learns the address of the project.

### The keys

| Key | Role | Place |
|---|---|---|
| Publishable, `sb_publishable_…` | `anon`: the policies decide | May be in a page. Hertz has no use for it |
| Secret, `sb_secret_…` | `service_role`, with `BYPASSRLS` | **Only on the server** |

> [!CAUTION]
> `SUPABASE_SECRET_KEY` ignores every policy. It can list the accounts, make a session for anybody, and read and delete the files. It cannot decrypt a message or a file. After a leak: make a new one in the dashboard, change `.env`, start again, then delete the old one.

### A session in cookies

Auth gives two tokens: an **access token**, a JWT signed by the project that lives one hour, and a **refresh token**, opaque, of one use. `@supabase/ssr` writes both in cookies. From `src/server/core/supabase.ts`:

```ts
export const authOf = (cookies: CookieMethodsServer, visitor: { address: string | null, userAgent: string | null }) =>
  createServerClient(supabaseUrl(), secretKey(), {
    cookies,
    cookieOptions: sessionCookie(site()),
```

`sessionCookie` makes them `HttpOnly`, `Secure`, `SameSite=Lax`, with the prefix `__Host-`. The default of the package leaves them readable by scripts, for a browser client that Hertz does not have.

A JWT is valid until it expires, even after a sign-out. This is the classic weakness of stateless sessions. Hertz therefore reads two things. From `src/server/core/sessions.ts`:

```ts
const { data } = await supabase().auth.getClaims(token, { allowExpired: true });
if (!data?.claims.session_id) return null;
const [account] = await accounts<Account>("select * from hertz_internal.read_session($1, $2)", [data.claims.sub, data.claims.session_id]);
```

1. `getClaims` verifies the **signature**: who, and which session.
2. The database says whether this **session still exists**. A sign-out works at once.

`allowExpired` is safe because of the second step. `src/proxy.ts` renews the token when it is about to expire.

> [!WARNING]
> `getSession()` on a server returns what the cookie says, **without verifying it**. Hertz only calls it to renew the tokens, and never uses its answer.

### Second factor

The level of a session is in the claim `aal`: `aal1` after a password, `aal2` after the code. Auth records it and does not enforce it. The restrictive policy `second_step` does, on each table: see [The policies](07-postgresql.md#the-policies).

### Limits of each visitor

Auth counts the attempts by address, and every request comes from the server of Hertz. It would block everybody together. So Hertz sends the address of the visitor in `sb-forwarded-for`. Supabase believes this header only with a secret key, and only when the option is on. `src/server/limits.ts` counts on its own as well.

### Files

From `src/server/files.ts`:

```ts
const { error } = await bucket().upload(place(folder, id), data, { upsert: true, contentType: "application/octet-stream", cacheControl: "0" });
```

The bucket is private and has **no** policy: only the secret key opens it. Hertz checks the right in the database, then relays the bytes. There is no signed URL, which would work for anybody who receives it. The bytes are encrypted before the upload, so Supabase sees the size and the date.

### What an attacker looks for

| Attack | State in Hertz |
|---|---|
| A table without RLS, read with the publishable key | The Data API is off, the rights of `anon` are revoked, and each table has its policies |
| `service_role` in the bundle of the browser | No variable reaches the browser |
| Theft of the refresh token | `HttpOnly`. Auth rotates it: when an old one comes back after the interval of 10 seconds, the session is revoked |
| Open redirect in the OAuth sign-in | The list of allowed addresses, in the settings of the project |
| Account made with the address of somebody else | The address must be confirmed. `forget_unconfirmed()` deletes the earlier attempt and its password |
| Supabase itself, or an order to it | It reads the metadata: who, with whom, when, which size. Not the contents |

### Verify

What Auth accepts, from the server:

```bash
docker compose exec app node -e 'fetch(process.env.SUPABASE_URL + "/auth/v1/settings", { headers: { apikey: process.env.SUPABASE_SECRET_KEY } }).then((r) => r.json()).then((s) => console.log(s.external))'
```

The Data API must refuse the tables of a real project (an error, never rows):

```bash
curl -s "https://YOUR-PROJECT.supabase.co/rest/v1/message?select=id" -H "apikey: YOUR-PUBLISHABLE-KEY"
```

The accounts and their files, in the same database:

```bash
docker compose run --rm migrate psql -c "select u.user_pseudo, count(o.id) as files from public.users u left join storage.objects o on o.bucket_id = 'hertz' and o.name = 'avatars/' || u.id group by 1"
```

### Details that matter

- **Default rights.** A project may give every new table to `anon` and `authenticated`. The first migration of Hertz revokes these defaults, then grants one right after the other.
- **The pooler remembers passwords.** After `alter role … password`, it refuses the role for a while. So `migrate.sh` only does it when the password changes.
- **A free project sleeps** after one week without a visit.

Related: [Hertz with Supabase](../supabase/README.md) · [PostgreSQL](07-postgresql.md) · [pg](08-pg.md) · [Crypto libraries](11-crypto-libraries.md)
