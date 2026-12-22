---
title: Security
date: 2026-12-22
tags: [hertz, security, accounts]
---

![Security](assets/banners/06-security.svg)

# Security

This page is about the server: accounts, sessions, limits and rules. The encryption of the messages has [its own page](07-encryption.md).

```mermaid
flowchart LR
    R(["Request"]) --> H["① HTTPS<br/>TLS 1.2 or 1.3"]
    H --> O["② Origin<br/>only our own pages"]
    O --> S["③ Session<br/>second step included"]
    S --> L["④ Limits<br/>attempts counted"]
    L --> V["⑤ Checks<br/>size and format"]
    V --> D["⑥ Database<br/>row level security"]
    D --> OK(["Saved"])
    style OK fill:#cdf24e,color:#2b1450,stroke:#cdf24e
```

## Signing in

![The password is checked with Argon2id, then the browser gets a random token and the database its SHA-256](assets/diagrams/sign-in-sequence.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Server
    participant D as PostgreSQL (auth)
    B->>S: email, password, form token
    S->>S: check the form token, count the attempt
    S->>D: read the hash
    S->>S: Argon2id (the same time without an account)
    S->>D: SHA-256 of a new token
    S-->>B: cookie __Host-hertz-session
    opt two-factor sign-in is on
        B->>S: 6 digits
        S->>S: right, and never used before
        S->>D: second_step = true
    end
```

</details>

### Passwords

| Rule | Value |
|---|---|
| Algorithm | **Argon2id**, 64 MB of memory, 3 passes, 4 lanes, 16 bytes of salt, 32 bytes of hash |
| Length | 10 to 200 characters |
| Refused at the sign-up | Fewer than 5 different characters, or your name or the start of your address inside |
| Known leaks | Optional, with `CHECK_LEAKED_PASSWORDS=true`. Only the first 5 characters of a SHA-1 hash leave the server |
| Old hashes | bcrypt hashes of the first versions still work, and become Argon2id at the next sign-in |
| Comparison | In constant time |

An unknown address gets the same message as a wrong password, "The email address or the password is not correct.", after the same work.

### Sessions

- The cookie holds 256 random bits. The database keeps only their SHA-256, so a copy of the database opens no session.
- The cookie is `HttpOnly`, `Secure` and `SameSite=Lax`. The prefix `__Host-` stops another subdomain from setting it.
- A device that has not been used for **30 days** has to sign in again.
- There is no JWT. A sign-out works at once, also from another device.
- A new password signs out every other device.

### Two-factor sign-in

- Optional, in the profile. It follows TOTP (RFC 6238): 6 digits, a new code every 30 seconds.
- The server accepts the code before and the code after, for a clock that is a little off.
- A code works **once**.
- The secret is sealed with AES-256-GCM before it goes into the database. See [One secret, several keys](12-configuration.md#one-secret-several-keys).
- The second step is checked by the database too, by `session_ok()`.

> [!WARNING]
> There are no recovery codes. Somebody who loses the phone cannot sign in. See [Administration](08-administration.md#remove-the-two-factor-sign-in-of-somebody).

## Google, GitHub, LinkedIn and Facebook

![Hertz sends the browser away with a state and a PKCE challenge, and exchanges the code that comes back](assets/diagrams/oauth-sequence.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
sequenceDiagram
    participant B as Browser
    participant H as Hertz
    participant G as The service
    B->>H: click on the button
    H-->>B: redirect with state and PKCE challenge
    B->>G: sign in there, and accept
    G-->>B: back with a code and the state
    B->>H: /auth/v1/callback
    H->>H: same state as in the cookie?
    H->>G: code, client secret, PKCE verifier
    G-->>H: name, picture, checked email
    H-->>B: session cookie
```

</details>

| Point | Google | GitHub | LinkedIn | Facebook |
|---|---|---|---|---|
| `state` | Yes | Yes | Yes | Yes |
| PKCE | Yes | Yes | No | No |
| Email used | Only when checked | Only when checked | Only when checked | Never |

A checked address opens the account that already has this address. Facebook does not say whether it has checked it, so the address of Facebook is ignored.
The token of the service is used once and is not kept.

## Limits

`src/server/limits.ts` counts the attempts, in memory.

![Eight wrong passwords are allowed in fifteen minutes, the ninth is refused](assets/diagrams/attempts.svg)

| Action | Limit |
|---|---|
| Password, for one address from one place | 8 in 15 minutes |
| Password, for one place | 60 in 15 minutes |
| Password, for one address from everywhere | 100 in an hour |
| Two-factor code, or change of the password | 8 in 15 minutes |
| Sign-ups, for one place | 30 in an hour |
| Emails, for one address | 4 in an hour |
| Emails, for one place | 15 in an hour |
| Messages | 90 in a minute |
| Reactions | 120 in a minute |
| Files | 60 in 10 minutes |
| Friend requests | 40 in an hour |
| New groups and new members | 60 in an hour |
| New keys | 10 in an hour |

"Place" is the IP address that Caddy gives. The visitor cannot choose it.

## Forms and origins

- `src/proxy.ts` refuses every request that changes something and does not come from our own address (403).
- The forms before the sign-in also carry a token, made from a secret cookie (`src/server/formToken.ts`). Without it: "This page was open for too long. Reload it and try again."
- Uploads check the origin again in `src/server/request.ts`, and stop reading when they are too large.

## Row level security

![The site signs in as hertz_app, and becomes hertz_user for one person and one transaction](assets/diagrams/row-level-security.svg)

<details>
<summary>The same idea in Mermaid</summary>

```mermaid
flowchart LR
    S["The site"] -->|"signs in"| A["hertz_app<br/>only the accounts"]
    A -->|"set role, for one transaction"| U["hertz_user<br/>hertz.account, hertz.session"]
    A --> T[("schema auth")]
    U --> R{"policies<br/>of each table"}
    R -->|"your rows"| P[("schema public")]
    R -.->|"other rows"| X["do not exist"]
```

</details>

- `hertz_app` is the role of the connection. Alone, it cannot read one message.
- `asPerson()` in `src/server/core/db.ts` opens a transaction and takes the role `hertz_user` for one person.
- Every table then has its own rules, and one more for all of them: `second_step`, which asks for a session that is complete.
- What needs several steps, such as sending a message, goes through a function of the database that checks the rights first.

## HTTP headers

| Header | Value | Against |
|---|---|---|
| `Content-Security-Policy` | Only our own files, scripts with the nonce of this answer | Injected scripts |
| `Strict-Transport-Security` | One year, except on `localhost` | A first visit in HTTP |
| `X-Frame-Options`, `frame-ancestors` | `DENY`, `'none'` | The site inside another page |
| `X-Content-Type-Options` | `nosniff` | A file taken for a script |
| `Referrer-Policy` | `same-origin` | Addresses that leak to other sites |
| `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy` | `same-origin` | Other pages that reach into this one |
| `Permissions-Policy` | Microphone for Hertz only; no camera, place, payment or USB | Rights that nobody needs |

## HTTPS

Caddy speaks TLS 1.3 and 1.2 and refuses older versions. HTTP only redirects to HTTPS.
On `localhost` the certificate comes from a local authority, on a domain from Let's Encrypt. See [Deployment](11-deployment.md#https).

## Known limits

> [!CAUTION]
> - **The page comes from the server.** Whoever controls the server can change the code of the page and steal the texts. Every web application has this limit.
> - **The limits are in memory.** They start again from zero after a restart, and two servers would not share them.
> - **There are no recovery codes** for the two-factor sign-in.
> - **The emails are links that open with one click.** A program that visits every link of an email can use them up.
> - **No independent audit** has been done.

The limits of the encryption itself are in [Encryption](07-encryption.md#known-limits).

Related: [Encryption](07-encryption.md) · [Data model](05-data-model.md) · [Configuration](12-configuration.md) · [Emails](10-emails.md)
