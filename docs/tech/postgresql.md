---
title: PostgreSQL
date: 2026-12-22
tags: [hertz, tech-stack, database, sql]
aliases: [Database, Row level security, RLS]
---

![PostgreSQL](../assets/banners/tech/postgresql.svg)

# PostgreSQL

[PostgreSQL](https://www.postgresql.org/) keeps the accounts, the conversations and the closed envelopes. [Supabase](supabase.md) runs it. Hertz uses version 17, and asks it to do more than to store: **the database checks who asks**.

## The idea: rules on each row

In most applications, each query has to remember its condition: *only the messages of my conversations*. One forgotten condition shows everything. With **row level security**, the condition is on the table itself.

![The site opens a transaction, takes the role of a person, and the rules are applied to each row](../assets/diagrams/tech/postgresql.svg)

The same steps in Mermaid:

```mermaid
sequenceDiagram
    participant H as Hertz
    participant P as PostgreSQL
    H->>P: begin
    H->>P: role = authenticated, claims = Ada
    H->>P: select … from message
    P->>P: for each row: is Ada a member?
    P-->>H: only the messages of Ada
    H->>P: commit: the role is forgotten
```

## In Hertz: a rule

From `database/migrations/20261221000000_init.sql`:

```sql
create policy message_read on public.message for select to authenticated using (public.is_group_member(id_group));
```

Read it like a sentence: *on the table `message`, to read, a signed-in person needs to be a member of the group*. `authenticated` is a role of Supabase.

## In Hertz: two roles

| Role | Can do | When |
|---|---|---|
| `hertz_app` | Call a few functions for the accounts. No table | The site signs in with it |
| `authenticated` | What the rules allow to **one** person | For the time of one transaction |

See [Security](../06-security.md#row-level-security) for the complete chart.

## In Hertz: functions for what has several steps

To send a message is to insert it, attach the file, tell the person who gets an answer, and mark the conversation as read. `send_message` does it all in the database, in one go. From `database/migrations/20261223000000_interactions.sql`:

```sql
perform public.require_session();
if not public.is_group_member(gid) or body is null then raise exception 'not_allowed' using errcode = '42501'; end if;
```

`security definer` gives such a function more rights than its caller. This is why its first lines check everything again.

## Words to know

| Word | Meaning |
|---|---|
| **Transaction** | Everything between `begin` and `commit` happens, or nothing does |
| **Migration** | A numbered file that changes the tables. It runs once |
| **Index** | A sorted copy of a column. `message_group_idx` finds the last messages of a group at once |
| **Constraint** | A condition that the data can never break, such as one name per person |

## Try it yourself

With Hertz running, open the database. This works with supabase.com and on your computer:

```bash
docker compose run --rm migrate psql
```

First as the administrator, then as nobody:

```sql
select count(*) from message;
begin;
set local role authenticated;
select count(*) from message;
rollback;
```

The second answer is `0`: no person was given, so no row passes.

## Traps

- **The administrator passes every rule.** The site never uses the role `postgres`.
- **A rule that reads its own table** calls itself for ever. `is_group_member` avoids it, because it is `security definer`.
- **`search_path = ''`** in each of these functions: without it, somebody could put a false table in front of the real one.

Related: [pg](pg.md) · [Data model](../05-data-model.md) · [Security](../06-security.md#row-level-security)
