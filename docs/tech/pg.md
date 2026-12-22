---
title: pg
date: 2026-12-22
tags: [hertz, tech-stack, database, sql]
aliases: [node-postgres]
---

![pg](../assets/banners/tech/pg.svg)

# pg

[pg](https://node-postgres.com/) speaks to [PostgreSQL](postgresql.md) from [Node.js](nodejs.md). Hertz uses version 8.23, with plain SQL and without an ORM.

## The idea: a pool

To open a connection takes several exchanges, and one process of the database. A **pool** opens a few, and lends them.

![Requests borrow one of twenty connections for the time of a transaction, then give it back](../assets/diagrams/tech/pg.svg)

The same idea in Mermaid:

```mermaid
flowchart LR
    A["Requests"] <-->|"borrow, give back"| P["Pool<br/>20 connections at most"] <--> D[("PostgreSQL")]
```

From `src/server/core/db.ts`:

```ts
const pool = new pg.Pool({ connectionString: address.href, max: 20, connectionTimeoutMillis: 5000, statement_timeout: 15_000 });
```

## In Hertz: `asPerson`

Everything that touches a message goes through one function. It opens a transaction in the name of one person:

```ts
await client.query("begin");
await client.query("select set_config('role', 'hertz_user', true), set_config('hertz.account', $1, true), set_config('hertz.session', $2, true)", [who.id, who.session]);
const result = await work({ rows, one: async <R>(sql: string, values?: unknown[]) => (await rows<R>(sql, values))[0] ?? null, after: (task) => tasks.push(task) });
await client.query("commit");
tasks.forEach((task) => task());
```

- The last value, `true`, means *for this transaction only*. The next person who borrows the connection starts from nothing.
- `after` keeps a task for later: [socket.io](socket-io.md) speaks only once the data is saved.
- An error leads to `rollback`: nothing is half done.

A query then looks like this:

```ts
await db.rows("update user_group set last_read = $3 where id_group = $1 and id_user = $2 and last_read < $3", [groupId, me.id, messageId]);
```

> [!IMPORTANT]
> `$1`, `$2`… are **never** replaced in the text. The text and the values travel apart, so a value cannot become SQL. Never write `${value}` inside a query.

## Why no ORM

| | ORM | Plain SQL |
|---|---|---|
| To start | Faster | You need to know SQL |
| Row level security, functions | Often in the way | Natural |
| What really runs | Hidden | On the screen |

## Try it yourself

This needs a database. Start one that disappears afterwards:

```bash
docker run --rm -d --name try-pg -e POSTGRES_HOST_AUTH_METHOD=trust -p 127.0.0.1:5499:5432 postgres:17-alpine
```

Save this as `try-pg.mjs`, and run it after a few seconds:

```js run-pg
import pg from "pg";
const pool = new pg.Pool({ connectionString: "postgres://postgres@localhost:5499/postgres" });

const evil = "'; drop table people; --";
await pool.query("create table if not exists people (name text)");
await pool.query("insert into people values ($1)", [evil]);
console.log((await pool.query("select name from people")).rows); // only a strange name
await pool.end();
```

Then stop it:

```bash
docker stop try-pg
```

## Traps

- **Give the connection back**, even after an error: `client.release()` is in a `finally`.
- **Large numbers are texts.** pg does not want to lose a digit. Hertz turns them into numbers, because an identifier stays far below the limit.
- **A transaction needs one connection.** `pool.query` can take a different one each time.

Related: [PostgreSQL](postgresql.md) · [Node.js](nodejs.md) · [Security](../06-security.md#row-level-security)
