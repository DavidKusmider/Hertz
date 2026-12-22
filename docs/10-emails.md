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

![The page answers at once, and the email leaves in the background with three more attempts](assets/diagrams/email-sequence.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Server
    participant D as auth.mail_link
    participant M as Mail server
    B->>S: email address
    S->>D: SHA-256 of the token, one hour
    S-->>B: "Check your inbox…", for every address
    S->>M: attempt 1, in the background
    M--xS: no answer
    S->>M: again after 10 s, 1 min, 5 min
    B->>S: click on the link
    S->>D: delete the token: one use
    S-->>B: choose a new password
```

</details>

- **The page never waits** for the mail server.
- **The answer is the same for every address**: "Check your inbox. If this address can be used, a link is on its way." Nobody can find out who has an account.
- The link holds 256 random bits. The database keeps their SHA-256.
- "The link works once, for one hour. If you did not ask for this, ignore this email." A new link cancels the older one.
- At most 4 emails in an hour for one address. See [Limits](06-security.md#limits).

The code is in `src/server/mail.ts`.

> [!NOTE]
> A new password does not open the old messages on a new device. Only the 12 words do.

## On your computer: Mailpit

Without any setting, the emails stay on your computer. Read them on **<http://localhost:8025>**.
Nothing is sent to the internet, so any address works, for example `ada@example.com`.

## A real mail server

Put these lines in `.env`, with the values of your provider:

```bash
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-login
SMTP_PASSWORD=your-password
SMTP_FROM=hertz@example.com
```

Then start again:

```bash
docker compose up -d
```

- Port **465** uses TLS from the first byte. The other ports switch to TLS when the server offers it.
- With a login, TLS is **required**: the password never leaves in clear.
- `SMTP_FROM` must be an address that your provider accepts.

> [!TIP]
> Many providers want an "application password" instead of the password of your account. Look for this name in their settings.

Related: [Configuration](12-configuration.md) · [Security](06-security.md) · [Troubleshooting](14-troubleshooting.md)
