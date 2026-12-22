---
title: Supabase
date: 2026-12-22
tags: [hertz, tech-stack, supabase, database, accounts]
aliases: [supabase-js, GoTrue, Supabase Auth, Supabase Storage]
---

![Supabase](../assets/banners/tech/supabase.svg)

# Supabase

[Supabase](https://supabase.com/) is a PostgreSQL database with ready-made services around it. Its code is open, so it also runs [on your computer](../supabase/04-local-supabase.md).

## The idea: everything ends in PostgreSQL

Each service of Supabase keeps its data in the same database, in a schema of its own. So one SQL query can join an account, a message and a file.

![Auth, Storage, the Data API and Realtime stand in front of one PostgreSQL. Hertz uses Auth, Storage and the database](../assets/diagrams/tech/supabase.svg)

The same idea in Mermaid:

```mermaid
flowchart LR
    H["Hertz"] -->|"supabase-js"| A["Auth"] --> P[("PostgreSQL")]
    H -->|"supabase-js"| S["Storage"] --> P
    H -->|"pg"| P
    X["Data API, Realtime,<br/>Edge Functions<br/>not used here"] -.-> P
```

| Part | What it does | In Hertz |
|---|---|---|
| **Auth** | Accounts, passwords, sessions, emails, Google and others | Yes |
| **Database** | A complete PostgreSQL, with row level security | Yes, with [pg](pg.md) |
| **Storage** | Files, with their list in the database | Yes |
| **Data API** | Turns the tables into web addresses | No: turned off |
| **Realtime** | Tells the browsers what has changed | No: [socket.io](socket-io.md) |
| **Edge Functions** | Small programs at Supabase | No |

## The keys

| Key | Rights | Place |
|---|---|---|
| Publishable, `sb_publishable_…` | Those of a visitor. The rules decide | May be in a page. Hertz has no use for it |
| Secret, `sb_secret_…` | **All of them**, no rule applies | Only on the server |

Many projects have leaked their data because a table had no rule, and the publishable key was in the page. Here, the browser has no key at all.

## In Hertz: a session in cookies

`@supabase/ssr` gives the session to two functions, one to read the cookies and one to write them. From `src/server/core/supabase.ts`:

```ts
export const authOf = (cookies: CookieMethodsServer, visitor: { address: string | null, userAgent: string | null }) =>
  createServerClient(supabaseUrl(), secretKey(), {
    cookies,
    cookieOptions: sessionCookie(site()),
```

A form then reads like a sentence. From `src/server/authActions.ts`:

```ts
const { error } = await (await browserAuth()).signInWithPassword({ email, password: field(form, "password") });
```

> [!NOTE]
> Supabase counts the attempts of each visitor. Every request comes from our server, so it also sends the address of the visitor, in the header `sb-forwarded-for`. Supabase only believes it with a secret key, and when the option is on.

## In Hertz: a private bucket

A bucket is a folder of Storage. From `src/server/files.ts`:

```ts
const { error } = await bucket().upload(place(folder, id), data, { upsert: true, contentType: "application/octet-stream", cacheControl: "0" });
```

The bytes are already encrypted. Supabase sees the size and the date, not the photo.

## Try it yourself

With [Supabase on your computer](../supabase/04-local-supabase.md) running, ask Auth what is turned on:

```bash
docker compose exec app node -e 'fetch(process.env.SUPABASE_URL + "/auth/v1/settings", { headers: { apikey: process.env.SUPABASE_SECRET_KEY } }).then((r) => r.json()).then((s) => console.log(s.external))'
```

Then look at the accounts and at the files, in the same database:

```bash
docker compose run --rm migrate psql -c "select u.user_pseudo, count(o.id) as files from public.users u left join storage.objects o on o.bucket_id = 'hertz' and o.name = 'avatars/' || u.id group by 1"
```

## Traps

- **A new table is open or closed?** It depends on the default rights of the project. Hertz takes them all back in its first migration, then gives one right after the other.
- **A JWT stays valid after a sign-out.** Ask the database whether the session still exists, as `read_session()` does.
- **`getSession()` does not check the signature.** On a server, use `getClaims()`.
- **The pooler remembers passwords.** After `alter role … password`, it refuses the role for a while. So `migrate.sh` only does it when the password changes.
- **A free project sleeps** after one week without a visit.

Related: [Hertz with Supabase](../supabase/README.md) · [PostgreSQL](postgresql.md) · [pg](pg.md) · [Crypto libraries](crypto-libraries.md)
