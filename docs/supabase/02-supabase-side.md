---
title: The Supabase side
date: 2026-12-22
tags: [hertz, supabase, setup]
aliases: [Create the Supabase project]
---

![The Supabase side](../assets/banners/supabase/02-supabase-side.svg)

# The Supabase side

Everything that you do on <https://supabase.com/dashboard>. Count half an hour. You need an SMTP server, for example the one of your domain.

![Six steps: project, values, certificate, sign-in settings, emails, and services](../assets/diagrams/supabase/setup.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
flowchart LR
    A["① Project"] --> B["② Four values<br/>for .env"] --> C["③ Certificate"] --> D["④ Sign-in<br/>settings"] --> E["⑤ Emails"] --> F["⑥ Google, GitHub…<br/>optional"]
```

</details>

> [!WARNING]
> This page follows the documentation of Supabase of December 2026. It has not been done on a real project yet: the tests use the same programs on a computer. Supabase sometimes renames its menus.

## 1. Create the project

1. **New project**. Choose your organisation and a name.
2. **Database password**: generate it, and keep it in a password manager. It becomes `SUPABASE_DB_PASSWORD`.
3. **Region**: the closest to your *server*, not to you. Each page asks the database several questions.
4. **Enable Data API**: turn it off. Hertz does not use it.

## 2. Copy the values for `.env`

| Value | Where to find it | Looks like |
|---|---|---|
| `SUPABASE_URL` | *Project Settings › Data API*, or the address of the dashboard | `https://abcdefghijklmnopqrst.supabase.co` |
| `SUPABASE_SECRET_KEY` | *Project Settings › API Keys › Secret keys* | `sb_secret_…` |
| `SUPABASE_DB_HOST` | Button *Connect* at the top › *Session pooler* › only the host | `aws-0-eu-west-3.pooler.supabase.com` |
| `SUPABASE_DB_PASSWORD` | Step 1 | Your password |

> [!CAUTION]
> The secret key passes every rule. Never put it in a page, in Git or in a message. If it leaks, create another one, change `.env`, then delete the old one.

Three questions that come back:

- **Not the keys `anon` and `service_role`.** These are the old ones. Supabase stops them in 2027, and Hertz needs a new one to pass on the address of the visitors (step 4).
- **Why the *session* pooler, and not the *transaction* pooler?** Hertz keeps its connections open. The session pooler, on port 5432, is made for this.
- **Why not the direct connection?** Its address is IPv6 only, unless you pay for IPv4. With IPv6 on your server, `db.<reference>.supabase.co` works too.

## 3. Download the certificate

*Database › Settings › SSL Configuration*:

1. **Download certificate**. Step 2 of [the project side](03-project-side.md#2-the-certificate) says where to put it.
2. Turn on **Enforce SSL on incoming connections**.

With this file, Hertz is sure to speak to Supabase, and not to somebody in between. Without it, Hertz refuses to start.

## 4. Settings of the sign-in

There are two ways. **The first one is shorter**, and leaves a trace in Git. The second one uses the mouse.

### With the command line

The file [`supabase/config.toml`](https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e/blob/supabase/supabase/config.toml) holds the settings. First fill in `SITE_URL` and the four `SMTP_…` lines of `.env`. Then:

```bash
npx supabase login
```

```bash
npx supabase link
```

```bash
npx supabase config push
```

The last command shows what will change, and asks before it writes. It covers the table below and the emails of step 5, but **not** the last two lines of the table.

### In the dashboard

| Page | Setting | Value |
|---|---|---|
| *Authentication › URL Configuration* | Site URL | Your address, for example `https://chat.example.com` |
| *Authentication › Sign In / Providers › Email* | Confirm email | On |
| Same page | Minimum password length | 10 |
| Same page | Email OTP expiration | 3600 seconds |
| *Authentication › Multi-Factor* | TOTP (authenticator app) | Enabled |
| *Authentication › Rate Limits* | Emails | 100 in an hour |
| Same page | Sign-ups and sign-ins, token verifications | 60 in 5 minutes |
| **Always here** | | |
| *Authentication › Rate Limits* | **Enable IP address forwarding** | On |
| *Project Settings › JWT Keys* | Signing keys | A key of the type ECC (P-256). New projects have one |

> [!IMPORTANT]
> **IP address forwarding** is easy to forget. Every request comes from your server, so without it Supabase sees one single visitor. After 30 sign-ins in 5 minutes, it refuses everybody.

> [!TIP]
> *Authentication › Sign In / Providers › Email › Prevent use of leaked passwords* refuses passwords that are known from leaks. It needs a paid plan.

## 5. Emails

The mail service that is built into Supabase only writes to the members of your organisation, twice in an hour. So a real site needs **its own SMTP server**.

`supabase config push` has already done this step. In the dashboard:

1. *Authentication › Emails › SMTP Settings*: turn on **Enable custom SMTP**, and enter the values of your provider.
2. *Authentication › Emails › Templates*: replace the content of two templates.

| Template | Subject | Content |
|---|---|---|
| Confirm signup | `{{ if eq .Data.locale "fr" }}Confirmez votre adresse e-mail{{ else }}Confirm your email address{{ end }}` | [`supabase/templates/confirm.html`](https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e/blob/supabase/supabase/templates/confirm.html) |
| Reset password | `{{ if eq .Data.locale "fr" }}Choisissez un nouveau mot de passe{{ else }}Choose a new password{{ end }}` | [`supabase/templates/reset.html`](https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e/blob/supabase/supabase/templates/reset.html) |

> [!WARNING]
> Do not keep the templates of Supabase. Their link brings the session back in the address of the page. The link of Hertz carries a code that works once, and that the server exchanges.

## 6. Google, GitHub, LinkedIn and Facebook (optional)

The services send the person back to Supabase, and Supabase sends them back to Hertz. So the callback address is the one of **Supabase**:

```text
https://<reference>.supabase.co/auth/v1/callback
```

1. Create a client at the service:

   | Service | Where |
   |---|---|
   | GitHub | <https://github.com/settings/developers> › OAuth Apps |
   | Google | <https://console.cloud.google.com/apis/credentials> › OAuth client ID › Web application |
   | LinkedIn | <https://www.linkedin.com/developers/apps> › Sign In with LinkedIn using OpenID Connect |
   | Facebook | <https://developers.facebook.com/apps> › Facebook Login |

2. *Authentication › Sign In / Providers*: turn the service on, and enter the client ID and the secret. For LinkedIn, take **LinkedIn (OIDC)**.

The button appears in Hertz by itself, one minute later at most.

## Limits of the free plan

| Limit | Value | For Hertz |
|---|---|---|
| Database | 500 MB | Text is small. Each message holds one closed key for each member |
| Files | 1 GB | The first limit that you will reach |
| Traffic out | 5 GB in a month | Photos count each time they are opened |
| People in a month | 50,000 | |
| Without a visit for one week | The project is **paused** | Start it again in the dashboard |
| Automatic backups | None | See [Save everything](../08-administration.md#save-everything) |

The [prices](https://supabase.com/pricing) can change. Look at them before you open a site to the public.

Related: [The project side](03-project-side.md) · [How it works](01-how-it-works.md) · [Emails](../10-emails.md) · [Configuration](../12-configuration.md)
