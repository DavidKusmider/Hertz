---
title: Emails
date: 2026-12-22
tags: [hertz, email, smtp]
---

![Emails](assets/banners/10-emails.svg)

# Emails

Hertz sends two emails, in the language of the person:

| Email | When | The link opens |
|---|---|---|
| "Confirm your email address" | After the sign-up, or "Send the email again" | The conversations |
| "Choose a new password" | "Forgot your password?" | The page for a new password |

## From the click to the link

```mermaid
sequenceDiagram
    participant B as Browser
    participant H as Hertz
    participant A as Supabase Auth
    participant M as Mail server
    B->>H: email address
    H->>A: resetPasswordForEmail
    A->>M: the email, in the language of the person
    H-->>B: "Check your inbox…", for every address
    B->>H: /auth/confirm, with the code of the link
    H->>A: verifyOtp: one use
    A-->>H: tokens
    H-->>B: choose a new password
```

- **Supabase writes the emails**, with the two files of `supabase/templates/`. Each holds both languages.
- **The answer is the same for every address**: "Check your inbox. If this address can be used, a link is on its way." Nobody can find out who has an account.
- "The link works once, for one hour. If you did not ask for this, ignore this email." A new link cancels the older one.
- The link leads to Hertz (`/auth/confirm`), and not to Supabase. The code in it is exchanged by the server.
- At most 4 emails in an hour for one address. See [Limits](06-security.md#limits).

> [!NOTE]
> The language is the one of the sign-up. It stays the same afterwards.

> [!NOTE]
> A new password does not open the old messages on a new device. Only the 12 words do.

## On your computer: Mailpit

With [Supabase on your computer](supabase/04-local-supabase.md), the emails stay there. Read them on **<http://localhost:8025>**.
Nothing is sent to the internet, so any address works, for example `ada@example.com`.

## With supabase.com

The built-in mail service of Supabase only writes to the members of your organisation. For everybody else, give Supabase an SMTP server:

- in the dashboard: *Authentication › Emails › SMTP Settings*;
- or with these lines in `.env`, then `npx supabase config push`:

```bash
SMTP_HOST=smtp.example.com
SMTP_USER=your-login
SMTP_PASSWORD=your-password
SMTP_FROM=hertz@example.com
```

The port is in `supabase/config.toml`: 587. `SMTP_FROM` must be an address that your provider accepts. The complete steps: [the Supabase side](supabase/02-supabase-side.md#5-emails).

> [!TIP]
> Many providers want an "application password" instead of the password of your account. Look for this name in their settings.

## Change a text

1. Edit `supabase/templates/confirm.html` or `reset.html`. Both languages are in the file, between `{{ if eq .Data.locale "fr" }}`, `{{ else }}` and `{{ end }}`.
2. Send it: `npx supabase config push`. On your computer: `docker compose restart auth`.

Related: [Configuration](12-configuration.md) · [Security](06-security.md) · [Troubleshooting](14-troubleshooting.md)
