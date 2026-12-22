---
title: Nodemailer and Mailpit
date: 2026-12-22
tags: [hertz, tech-stack, email]
aliases: [Nodemailer, Mailpit, SMTP]
---

![Nodemailer and Mailpit](../assets/banners/tech/nodemailer.svg)

# Nodemailer and Mailpit

[Nodemailer](https://nodemailer.com/) 11 sends the emails. [Mailpit](https://mailpit.axllent.org/) 1.27 receives them on your computer, so that you need no mail account to try Hertz.

## The idea

SMTP is a short talk between two servers, in plain words.

![Nodemailer says hello, switches to TLS, gives the sender, the receiver and the text, and the server answers OK](../assets/diagrams/tech/nodemailer.svg)

The same talk in Mermaid:

```mermaid
sequenceDiagram
    participant H as Hertz (Nodemailer)
    participant S as SMTP server
    H->>S: EHLO
    H->>S: STARTTLS, with a real server
    H->>S: MAIL FROM, RCPT TO
    H->>S: DATA: subject, text, HTML
    S-->>H: 250 OK
```

## In Hertz: one address, two worlds

From `src/server/mail.ts`:

```ts
host: env.SMTP_HOST || "localhost",
port,
secure: port === 465, // the other ports switch to TLS when the server offers it
requireTLS: !!env.SMTP_USER, // a password is never sent in clear
```

| | On your computer | On a server |
|---|---|---|
| `SMTP_HOST` | `mail`, which is Mailpit | The one of your provider |
| Where to read | `http://localhost:8025` | The real mailbox |
| Password | None | `SMTP_USER`, `SMTP_PASSWORD` |

## In Hertz: the page does not wait

A mail server can be slow, or down. The page answers at once, and the email leaves in the background with three more attempts:

```ts
const WAITS = [0, 10_000, 60_000, 300_000];
```

There is a second reason. If the page waited, the **time** would tell whether an address has an account. See [Emails](../10-emails.md).

## In Hertz: an HTML email

Mail programs understand an old HTML: tables, and styles inside each element. This is why this file does not look like the rest of the project. A text version always goes with it.

## Try it yourself

Start Hertz, then save this as `try-mail.mjs`. It asks Nodemailer to write the email without sending it:

```js run
import nodemailer from "nodemailer";

const transport = nodemailer.createTransport({ streamTransport: true, buffer: true });
const { message } = await transport.sendMail({
  from: "hertz@example.com", to: "ada@example.com",
  subject: "Hello", text: "In plain text", html: "<b>In HTML</b>",
});
console.log(message.toString());
```

You see the two versions, one after the other. The mail program chooses.

## Traps

- **Your own domain needs SPF and DKIM**, or the emails land in the spam folder. Your provider gives the lines for the DNS.
- **Mailpit shows every email to anybody who opens it.** Its port is only open to this computer: keep it so.
- **A text from a person must be escaped** before it goes into HTML. The emails of Hertz contain none.

Related: [Emails](../10-emails.md) · [Configuration](../12-configuration.md) · [Docker](docker.md)
