---
title: Administration
date: 2026-12-22
tags: [hertz, administration, groups, backup]
---

![Administration](assets/banners/08-administration.svg)

# Administration

There are two kinds of administration, and they never mix:

- **In a group**: its owner and its co-admins, inside the application.
- **On the server**: the person who runs Docker. They have no special page and no special account, and cannot read the messages.

```mermaid
flowchart LR
    subgraph app["In the application"]
        O["Owner"] --> C["Co-admin"] --> M["Member"]
    end
    subgraph server["On the server"]
        R["Person who runs it"] --> S["start, update, save, repair"]
    end
```

## Roles in a group

![Three steps: member, co-admin, owner](assets/diagrams/group-roles.svg)

| Action | Member | Co-admin | Owner |
|---|---|---|---|
| Read, write, react | Yes | Yes | Yes |
| Set the timer of the messages | Yes | Yes | Yes |
| Leave the group | Yes | Yes | No, they delete it |
| Add somebody | No | Yes | Yes |
| Remove a member | No | Yes, except co-admins and the owner | Yes |
| Change the name, description, emoji, colour, picture | No | Yes | Yes |
| Name or remove a co-admin | No | No | Yes |
| Delete the group | No | No | Yes |

- The page hides what you may not do, and **the database refuses it again** (`is_group_admin()`, `can_remove()`, `set_admin()`).
- A person who is named, added or removed gets a notification.
- When the owner deletes their account, a co-admin becomes the owner, or else the oldest member.
- A former member keeps what they have already read. The next messages have no key for them.

## Look at the server

State of the containers:

```bash
docker compose ps
```

Log of the site:

```bash
docker compose logs -f app
```

List of the accounts:

```bash
docker compose run --rm migrate psql -c "select a.email, u.user_pseudo, a.email_confirmed_at, exists (select 1 from auth.mfa_factors f where f.user_id = a.id and f.status = 'verified') as two_factor from auth.users a join public.users u using (id) order by a.created_at"
```

## Save everything

On a paid plan, Supabase saves the **database** each day. It does not save the files, and the free plan saves nothing. This makes a copy of the accounts and of the tables:

```bash
docker compose run --rm -T migrate pg_dump --data-only -t auth.users -t auth.identities -t auth.mfa_factors -t 'public.*' > hertz.sql
```

And this copies the files, from supabase.com:

```bash
npx supabase storage cp -r --remote ss:///hertz hertz-files
```

> [!WARNING]
> The copy holds names, email addresses, password hashes, the secrets of the authenticator apps, and who writes to whom. The messages in it stay encrypted. Keep it in a safe place, and never in Git.

## Bring a copy back

Into a **new, empty** project: follow [the project side](supabase/03-project-side.md) with it, so that the tables exist. Then:

```bash
docker compose run --rm -T migrate psql -q -v ON_ERROR_STOP=1 --single-transaction -c "set session_replication_role = replica" -f - < hertz.sql
```

```bash
npx supabase storage cp -r --remote hertz-files ss:///
```

The people keep their password and their second step. They sign in again once.

> [!NOTE]
> The copy of the tables has been tested between two empty stacks on a computer. The two commands `supabase storage cp` have not been tested: look at the result before you trust it.

## Help somebody

Replace `ada@example.com` in these commands. First be sure that the person who asks is really the owner of the account.

The same SQL works in *SQL Editor*, in the dashboard of Supabase.

### Remove the two-factor sign-in of somebody

```bash
docker compose run --rm migrate psql -c "delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'ada@example.com')"
```

### Sign somebody out everywhere

```bash
docker compose run --rm migrate psql -c "delete from auth.sessions where user_id = (select id from auth.users where email = 'ada@example.com')"
```

### Confirm an address by hand

When the email does not arrive:

```bash
docker compose run --rm migrate psql -c "update auth.users set email_confirmed_at = now() where email = 'ada@example.com'"
```

> [!CAUTION]
> Do not delete an account with SQL, or in *Authentication › Users*: the groups of that person would disappear for everybody. The person deletes the account in the profile, and the groups go to somebody else.

## What nobody can do

- Read a message, a file or a voice message from the server.
- Bring back the 12 words of somebody.
- Search the messages of the other people.

Related: [Data model](05-data-model.md) · [Deployment](11-deployment.md) · [Security](06-security.md) · [Troubleshooting](14-troubleshooting.md)
