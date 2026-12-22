---
title: Data model
date: 2026-12-22
tags: [hertz, database, postgresql]
---

![Data model](assets/banners/05-data-model.svg)

# Data model

One PostgreSQL database. Supabase looks after the schemas `auth` (accounts) and `storage` (files). Hertz has `public` for the application, and `hertz_internal` for its own functions.

```mermaid
erDiagram
    AUTH_USERS ||--|| USERS : "public profile"
    AUTH_USERS ||--o{ SESSIONS : "devices"
    AUTH_USERS ||--o{ IDENTITIES : "Google, GitHub…"
    AUTH_USERS ||--o{ MFA_FACTORS : "authenticator app"
    SESSIONS ||--o{ REFRESH_TOKENS : "renewed"
    USERS ||--o| USER_BACKUP : "closed private keys"
    USERS ||--o{ USER_GROUP : "is in"
    GROUP ||--o{ USER_GROUP : "members"
    GROUP ||--o{ MESSAGE : contains
    USERS ||--o{ MESSAGE : writes
    MESSAGE ||--o{ REACTION : receives
    MESSAGE ||--o| ATTACHMENT : "has a file"
    USERS ||--o{ USER_RELATION : "asks or accepts"
    USERS ||--o{ NOTIFICATION : gets
```

## Accounts: schema `auth`

| Table | Content |
|---|---|
| `users` | Email address, bcrypt hash of the password, date of the confirmation, hash of the links of the emails |
| `identities` | The account of the person at Google, GitHub, LinkedIn or Facebook |
| `sessions` | One line for each signed-in device: dates, name of the browser, IP address, and whether the second step is done (`aal2`) |
| `refresh_tokens` | The tokens that renew a session |
| `mfa_factors` | The secret of the authenticator app |

> [!NOTE]
> These tables belong to Supabase, and an update can change them. Hertz reads them in one place only: the functions of `20261224000000_accounts.sql`.

> [!WARNING]
> Supabase keeps the refresh tokens and the secrets of the authenticator apps as they are. Whoever copies the database can use them. They still cannot read a message.

## Application: schema `public`

| Table | Content | Encrypted? |
|---|---|---|
| `users` | Name, picture, public key | No |
| `user_backup` | A copy of the private keys, closed with the 12 words | **Yes** |
| `user_relation` | Friends. `state_relation`: 0 = asked, 1 = accepted | No |
| `group` | Name, description, emoji, colour, picture, timer, owner. A direct chat is a group with `is_direct` | No |
| `user_group` | Members, co-admins, last message read | No |
| `message` | The envelope in `content`, or nothing once deleted. Author, dates | **Content only** |
| `reaction` | One for each person and message | **Content only** |
| `attachment` | Size, author and message of a file. The bytes are in the bucket `hertz` of Storage | **Bytes only** |
| `notification` | Kind, author, group, message, dates | No |

> [!NOTE]
> A few columns come from the first version of the project and are not used any more: `users.user_state`, `user_group.last_check`, `user_group.state_invitation` and `message.send_at`. They stay so that an old database can be updated.

## What the server can read

> [!IMPORTANT]
> End-to-end encryption hides the content, not the rest. Somebody who has the database knows who talks to whom, when, how often, and the size of each message.

| The server knows | The server does not know |
|---|---|
| Names, email addresses, pictures | The text of the messages |
| Friends and members of the groups | The photos, files and voices, their names and types |
| Name, description and picture of a group | Which emoji somebody has chosen |
| Date and size of each message | Which message a reply answers. It only knows the person to notify |
| Public keys | Private keys and the 12 words |

## Rules that the database keeps itself

| Rule | Where |
|---|---|
| Only a member reads or writes | Policies `message_read`, and the function `send_message` |
| A new member only reads what comes after | No key is made for them in the older envelopes, and their counter starts at the last message |
| A message disappears on time | `expires_at` is set by `message_defaults()`. Late messages are hidden at once, and deleted at the next visit of anybody |
| A deleted message leaves nothing | `message_defaults()` removes its file, reactions and notifications |
| A picture cannot spy | `check_picture()` only accepts pictures of Hertz and of the four sign-in services |
| A pair of friends exists once | Unique index `user_relation_pair_key` |
| The history of notifications stays short | `tidy_notifications()`: history after 7 days, deleted after one year |
| An account can leave | `delete_my_account()` gives each group to a co-admin, or else to the oldest member |

A file without a message is removed too: the line after one day, then the bytes at a later upload (`cleanFiles()` in `src/server/files.ts`).

## Migrations

The files of `database/migrations/` run in the order of their names, each one once and in one transaction. The table `hertz_internal.migrations` remembers which ones are done.

| File | What it brings |
|---|---|
| `20261220000000_base.sql` | Takes back the rights that Supabase gives by default |
| `20261221000000_init.sql` | The tables of the first version, completed |
| `20261222000000_messenger.sql` | Friends, direct chats, files, reactions, notifications, rules |
| `20261222100000_admins.sql` | Co-admins |
| `20261223000000_interactions.sql` | Look of the groups, replies and reactions in the notifications |
| `20261224000000_accounts.sql` | Ties the accounts, sessions and files of Supabase to the tables, and creates the role `hertz_app` |
| `20261224100000_history.sql` | History of the notifications |
| `20261225000000_policies.sql` | The session is checked once for each query |

> [!TIP]
> To change the tables, add a new file with a later date. Never edit a file that has already run somewhere.

Related: [Architecture](03-architecture.md) · [Security](06-security.md) · [Encryption](07-encryption.md) · [Administration](08-administration.md)
