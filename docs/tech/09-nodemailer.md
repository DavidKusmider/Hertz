---
title: Nodemailer and Mailpit
date: 2026-12-22
tags: [hertz, tech-stack, email]
aliases: [Mailpit, SMTP, STARTTLS, DMARC]
---

![Nodemailer and Mailpit](../assets/banners/tech/nodemailer.svg)

# Nodemailer and Mailpit

[Nodemailer](https://nodemailer.com/) sends the emails of Hertz: the confirmation of an address, and the reset of a password. [Mailpit](https://mailpit.axllent.org/) is a false mailbox for your computer: it accepts every email, sends none, and shows them on `http://localhost:8025`.

## The SMTP session

![EHLO, STARTTLS, a second EHLO, AUTH, the envelope, then the data](../assets/diagrams/tech/nodemailer.svg)

<details>
<summary>The same session in Mermaid</summary>

```mermaid
sequenceDiagram
    participant H as Hertz (Nodemailer)
    participant S as Submission server, port 587
    H->>S: EHLO
    S-->>H: 250 STARTTLS, AUTH …
    H->>S: STARTTLS
    Note over H,S: TLS handshake: the certificate is checked
    H->>S: EHLO again: the first list is not trusted
    H->>S: AUTH
    H->>S: MAIL FROM, RCPT TO (the envelope)
    H->>S: DATA: headers, text and HTML
    S-->>H: 250 OK, queued
```

</details>

Sending an email is a short conversation in the protocol **SMTP**. The site says hello, asks for encryption (`STARTTLS`), signs in, gives the sender and the receiver, then the message. Your mail server then delivers it.

## In Hertz

- **Each email carries a secret link.** It works once, for one hour. The database only keeps its hash, so a stolen copy of the table opens nothing.
- **The page never waits for the email.** It answers at once, with the same sentence whether the address has an account or not. Otherwise, anybody could test who is registered.
- **A password is never sent in clear.** With an account on your mail server, encryption is required. From `src/server/mail.ts`:

```ts
requireTLS: !!env.SMTP_USER, // a password is never sent in clear
```

- **The mailbox opens the account, not the messages.** Those need the 12 words, and no email contains them.

On a server, replace Mailpit with a real mail server: see [Emails](../10-emails.md#a-real-mail-server).

## More technical

[Nodemailer](https://nodemailer.com/) 11 is the SMTP client of the site. [Mailpit](https://mailpit.axllent.org/) 1.27 is a server that accepts every message, delivers none and shows them on a page. Hertz sends two kinds of email, and both carry a **secret link**: this makes the mail a part of the authentication.

### The connection

From `src/server/mail.ts`:

```ts
host: env.SMTP_HOST || "localhost",
port,
secure: port === 465, // the other ports switch to TLS when the server offers it
requireTLS: !!env.SMTP_USER, // a password is never sent in clear
```

| Port | Mode |
|---|---|
| 465 | Implicit TLS from the first byte. Preferred by RFC 8314 |
| 587 | `STARTTLS`. An attacker on the path can remove the offer from the first answer |
| 1025 | Mailpit, in clear, on the bridge of Docker |

`requireTLS` turns that removal into a failure instead of a session in clear. It is only on when `SMTP_USER` is set: a relay **without** authentication, on a network that you do not trust, stays exposed to the downgrade.

After your server, the message goes from relay to relay. Between them, TLS is opportunistic unless the receiving domain publishes MTA-STS or DANE, and each relay reads the content.

### The secret link

| Property | Value |
|---|---|
| Entropy | 256 bits, `randomBytes(32)` in base64url |
| In the database | SHA-256 of the token. A copy of the table opens nothing |
| Life | One hour, one use. A new link of the same kind deletes the older ones |
| Limits | 4 emails for one address and 15 for one place, in an hour |

> [!IMPORTANT]
> Whoever reads the mailbox can take over the **account**. They cannot read the **messages**: those need the 12 words, which no email contains. The friends also see the signal change if the attacker makes a new key. With the two-factor sign-in on, the link alone is not enough either.

The link works with a `GET`. A scanner that visits every link of an email can use it before the person. This is a known limit: see [Security](../06-security.md#known-limits).

### No answer in the time

The page never waits for the server:

```ts
const WAITS = [0, 10_000, 60_000, 300_000];
```

`sendLink` returns at once, and tries up to four times in the background. If the page waited, the duration of the answer would tell whether an address has an account (*user enumeration*, CWE-204). The text is the same in both cases too. The queue is in memory: a restart loses the emails that were waiting.

### What an attacker looks for

| Attack | State in Hertz |
|---|---|
| Header injection, a line break in the address or the subject | The subject is a constant. The address is refused if it contains a space or a line break, and Nodemailer encodes the headers |
| HTML injection in the email | Nothing written by a person enters the template |
| Forged sender | Your domain has to publish SPF, DKIM and DMARC. Hertz cannot do it for you |
| Poisoned link, built from the header `Host` | The link starts with `SITE_URL`, a value of the configuration |
| Reading Mailpit | It has no authentication. Its port is published on `127.0.0.1` only. Do not use it on a server |

### Your own domain

| Record | What it proves | Aligned with the visible sender |
|---|---|---|
| SPF, `TXT` | The IP address may send for the domain of the envelope | Only through DMARC |
| DKIM, `TXT` with a public key | The headers and the body were signed, and not changed | Only through DMARC |
| DMARC, `TXT` on `_dmarc` | One of the two passes **and** matches `From:`. Says what to do otherwise | Yes |

Start DMARC with `p=none` and a report address, then move to `quarantine` and `reject`.

### Verify

The complete message, without sending it:

```js run
import nodemailer from "nodemailer";

const transport = nodemailer.createTransport({ streamTransport: true, buffer: true });
const { message, envelope } = await transport.sendMail({
  from: "hertz@example.com", to: "ada@example.com",
  subject: "Hello\r\nBcc: eve@example.com", text: "In plain text", html: "<b>In HTML</b>",
});
console.log(envelope); // who really receives it: Eve is not there
console.log(message.toString());
```

The attempt to inject a header ends inside the subject, on one line. The two versions of the body are parts of a `multipart/alternative`.

Your provider, its certificate and what it offers:

```bash
openssl s_client -starttls smtp -connect smtp.example.com:587 -servername smtp.example.com
```

Related: [Emails](../10-emails.md) · [Configuration](../12-configuration.md) · [Security](../06-security.md) · [Docker](01-docker.md)
