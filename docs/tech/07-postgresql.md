---
title: PostgreSQL
date: 2026-12-22
tags: [hertz, tech-stack, database, security]
aliases: [Row level security, RLS, SQL, SCRAM]
---

![PostgreSQL](../assets/banners/tech/postgresql.svg)

# PostgreSQL

[PostgreSQL](https://www.postgresql.org/) is the database. [Supabase](09-supabase.md) runs it, and keeps the accounts, the conversations and the closed envelopes of the messages. In Hertz it also **decides who may read what**: each table has rules, and they apply even when the code of the site has a mistake.

## A transaction in the name of one person

![The site opens a transaction, takes the role authenticated with set_config, and the policies are added to each query](../assets/diagrams/tech/postgresql.svg)

<details>
<summary>The same transaction in Mermaid</summary>

```mermaid
sequenceDiagram
    participant H as Hertz (hertz_app)
    participant P as PostgreSQL
    H->>P: begin
    H->>P: set_config('role','authenticated',true), claims
    H->>P: select … from message
    P->>P: rewriter: adds the policies to WHERE
    P->>P: InitPlan: session_ok(), once
    P->>P: Filter: is_group_member(id_group), for each row
    P-->>H: rows of this person
    H->>P: commit: the two settings disappear
```

</details>

This is *row level security*, or RLS:

1. The site opens a transaction and says in whose name it works, here Ada.
2. It asks for the messages, without a filter.
3. PostgreSQL adds the rules by itself: only the rows of the groups of Ada exist for this query.
4. At the end of the transaction, the identity is forgotten.

If a query forgets its `where`, Ada sees too few messages or only her own. She never sees those of somebody else.

## In Hertz

A rule reads almost like a sentence. This one is on the table `message`, from the first migration:

```sql
create policy message_read on public.message for select to authenticated using (public.is_group_member(id_group));
```

*On the table `message`, to read, a signed-in person has to be a member of the group.* `authenticated` is the role that Supabase uses for a signed-in person.

The site connects with a weak role, `hertz_app`. On its own, it cannot read the messages at all. The contents are encrypted in any case: the database keeps who, where and when, never the text.

## More technical

[PostgreSQL](https://www.postgresql.org/) 17, run by [Supabase](09-supabase.md), stores the accounts, the graph of the conversations and the encrypted envelopes. In Hertz it is also the **authorisation layer**: the policies of *row level security* (RLS) decide which rows exist for a request. A query of the application that forgets its `where` returns too few rows, not too many.

### What PostgreSQL really runs

RLS is applied by the **rewriter**: before the planner, the expression of the policies is added to the query. This is the real plan of `select id from message order by id desc limit 5`:

```text
Limit
  InitPlan 1
    ->  Result
  ->  Index Scan Backward using message_pkey on message
        Filter: ((InitPlan 1).col1 AND ((expires_at IS NULL) OR (expires_at > now())) AND is_group_member(id_group))
```

- `InitPlan 1` is `(select public.session_ok())`. Written as a sub-select, it runs once for the query. Without the `select`, it would run once for each row.
- An expired message is filtered at the reading, before the function that deletes it.

### Roles

| Role | Attributes | Can do |
|---|---|---|
| `postgres` | `BYPASSRLS`, not a superuser at Supabase | Owns the tables. Only `migrate` uses it |
| `hertz_app` | `LOGIN NOINHERIT` | Execute five functions, such as `read_session()`. No right on any table |
| `authenticated` | `NOLOGIN`, a role of Supabase | The schema `public`, through the policies. No table of `auth` |
| `anon`, `service_role` | Roles of the Data API of Supabase | It is turned off. The default rights on new objects were revoked as well |

`hertz_app` is a member of `authenticated`, but `NOINHERIT` means that it has none of its rights until it takes the role. Outside of a transaction of a person, the answer is an error, not an empty list:

```text
ERROR:  permission denied for table message
```

The identity travels in a custom setting, `request.jwt.claims`, in the format that Supabase uses for its own API. `auth.uid()` and `auth.jwt()` read it. The session is then checked against the tables of Supabase Auth. From `database/migrations/20261224000000_accounts.sql`:

```sql
where s.id::text = auth.jwt() ->> 'session_id' and s.user_id = auth.uid() and hertz_internal.is_alive(s)
```

> [!IMPORTANT]
> The claims are **not** signed at this point: whoever holds the connection can write any identity. The signature of the token was verified before, in `src/server/core/sessions.ts`.

The third argument `true` of `set_config`, in [pg](08-pg.md#asperson), is the equivalent of `SET LOCAL`: the value ends with the transaction. In a pool, a session-wide `SET` would give the identity of one person to the next request.

### The policies

From `database/migrations/20261222000000_messenger.sql` and the first migration, as the catalogue shows them for `message`:

| Policy | Kind | Command | Condition |
|---|---|---|---|
| `message_read` | Permissive | `SELECT` | `is_group_member(id_group)` and not expired |
| `message_edit_own` | Permissive | `UPDATE` | The author, still a member, not deleted |
| `message_send`, `message_delete_own` | Permissive | `INSERT`, `DELETE` | The author. The **privilege** was revoked later, so `send_message()` is the only way |
| `second_step` | **Restrictive** | `ALL` | `(select session_ok())` |

Permissive policies are joined with `OR`, restrictive ones with `AND`. This is why the second factor is restrictive: a new permissive policy added next year cannot open a way around it.

`using` filters the rows that exist, `with check` validates the rows that are written. An `UPDATE` without `with check` uses `using` for both.

### `security definer`

The functions marked `security definer` run with the rights of their owner, `postgres`. They are needed twice: `is_group_member` reads `user_group` from a policy **of** `user_group` without recursion, and `send_message` writes in tables where the person has no `INSERT`. Each one is a small setuid program, with the same rules:

```sql
perform public.require_session();
if not public.is_group_member(gid) or body is null then raise exception 'not_allowed' using errcode = '42501'; end if;
```

1. **Check first.** RLS does not apply inside, as the owner of the tables is exempt.
2. **`set search_path = ''`** and qualified names. Otherwise the caller creates a function or a table with the same name in an earlier schema, and it runs as `postgres` (CVE-2018-1058).
3. **`revoke execute … from public`**. A new function is executable by everybody, by default.

### What RLS does not cover

> [!CAUTION]
> RLS protects against a **forgotten condition**, not against arbitrary SQL. The connection belongs to `hertz_app`. Injected SQL could run `reset role`, then set `request.jwt.claims` to anybody. The protection against injection is the [bound parameter](08-pg.md#why-a-parameter-cannot-become-sql).

- **The owner bypasses the policies**, because `FORCE ROW LEVEL SECURITY` is not set. The site never connects as the owner.
- **Constraints are a side channel.** `UNIQUE` and foreign keys are checked against all rows. `duplicate key` reveals that a hidden row exists: the name of an account can be tested this way, and this is by design here.
- **Timing.** A function that is not `leakproof` is not pushed below the filter, but the time of a query still depends on hidden rows.

### Authentication and transport

| Point | State |
|---|---|
| Method over TCP | `scram-sha-256`. The server stores a salted verifier, not the password |
| Password of `hertz_app` | `SHA-256("database:" + APP_SECRET)`, 256 bits: a dictionary is useless. `database/migrate.sh` sets it, `src/server/core/db.ts` computes it, nobody writes it down |
| TLS to supabase.com | Required, with the authority of the project in `certificates/supabase.crt`. The site checks the chain and the name. `migrate` uses `verify-full` |
| TLS on your computer | Off: everything is on the same host |
| Exposure | The database of a project answers on the internet. Restrict the addresses in the settings of the project |

### What stays on the disk

A deleted message is not erased at once:

- **MVCC.** `UPDATE` and `DELETE` leave the old version of the row in its page, until `VACUUM` frees the space and something writes over it.
- **WAL.** Each change is in `pg_wal`, until its segment is recycled.
- **Backups** keep what existed on their day. Those of supabase.com are made by Supabase.

In Hertz these remains are encrypted envelopes. A deletion for everyone means that the application no longer gives them. It is not a forensic erasure, and a participant who has kept the envelope and their key can still open it.

### Verify

Open the database as the administrator:

```bash
docker compose run --rm migrate psql
```

Then play the part of a visitor without an identity: the count is 0.

```sql
begin;
set local role authenticated;
select count(*) from message;
rollback;
```

The role of the site alone is refused, with "permission denied for table message":

```bash
docker compose exec app node -e 'import("./src/server/core/db.ts").then(({ accounts }) => accounts("select count(*) from message")).catch((error) => console.log(error.message)).finally(() => process.exit())'
```

A table without RLS would be a hole. This query must return no row:

```sql
select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity;
```

### Details that matter

- **Migrations** run in one transaction each (`--single-transaction`), with `ON_ERROR_STOP`. The schema is never half changed.
- **Indexes**: `message_group_idx (id_group, id)` serves the pages of a conversation, and a partial index on `expires_at` serves the function that deletes.
- **`bigint` identifiers** are sequential. They reveal the volume of messages of the site to its members. A guess gives nothing: the policy filters it.

Related: [pg](08-pg.md) · [Data model](../05-data-model.md) · [Security](../06-security.md#row-level-security) · [Docker](01-docker.md)
