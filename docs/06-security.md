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

![Supabase checks the password, then the server gives the browser a cookie that scripts cannot read](assets/diagrams/sign-in-sequence.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Server
    participant A as Supabase Auth
    B->>S: email, password, form token
    S->>S: check the form token, count the attempt
    S->>A: password, address of the visitor
    A->>A: count again, bcrypt
    A-->>S: access token, refresh token
    S-->>B: cookie __Host-hertz-session
    opt two-factor sign-in is on
        B->>S: 6 digits
        S->>S: never used before?
        S->>A: is the code right?
        A-->>S: new tokens, level aal2
    end
```

</details>

### Passwords

| Rule | Value |
|---|---|
| Algorithm | **bcrypt**, by Supabase Auth, cost 10 |
| Length | 10 characters to 72 bytes: bcrypt ignores what comes after |
| Refused at the sign-up | Fewer than 5 different characters, or your name or the start of your address inside |
| Known leaks | An option of Supabase, on a paid plan |

An unknown address gets the same message as a wrong password: "The email address or the password is not correct."

### Sessions

- Supabase gives two tokens: an **access token** (JWT, signed, one hour) and a **refresh token**, which works once.
- Both are in a cookie that is `HttpOnly`, `Secure` and `SameSite=Lax`. The prefix `__Host-` stops another subdomain from setting it. A long cookie is cut into parts, `.0`, `.1`…
- The server checks the signature, then asks the database whether the session still exists. A sign-out works at once, also from another device. See [How Hertz uses Supabase](supabase/01-how-it-works.md#a-sign-in-and-the-sessions).
- A device that has not been used for **30 days** has to sign in again.
- A new password signs out every other device.

### Two-factor sign-in

- Optional, in the profile. It follows TOTP (RFC 6238): 6 digits, a new code every 30 seconds.
- Supabase checks the code. Hertz makes sure that it works **once**.
- The second step is checked by the database too, by `session_ok()`: the session needs the level `aal2`.

> [!WARNING]
> There are no recovery codes. Somebody who loses the phone cannot sign in. See [Administration](08-administration.md#remove-the-two-factor-sign-in-of-somebody).

## Google, GitHub, LinkedIn and Facebook

![Hertz sends the browser to Supabase, which speaks to the service, and sends the browser back with a code](assets/diagrams/oauth-sequence.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
sequenceDiagram
    participant B as Browser
    participant H as Hertz
    participant A as Supabase Auth
    participant G as The service
    B->>H: click on the button
    H-->>B: redirect, PKCE verifier in a cookie
    B->>A: /auth/v1/authorize, with the PKCE challenge
    A-->>B: redirect with a state
    B->>G: sign in there, and accept
    G-->>B: back with a code and the state
    B->>A: /auth/v1/callback
    A->>G: code and client secret
    G-->>A: name, picture, email
    A-->>B: back with another code
    B->>H: /auth/callback
    H->>A: code and PKCE verifier
    A-->>H: tokens
    H-->>B: session cookie
```

</details>

- The secrets of the services are in Supabase, and not in Hertz.
- The code that comes back to Hertz only works with the verifier in the cookie of the **same** browser. A code that somebody else sends you opens nothing.
- Supabase opens the existing account when the address of the service has been checked.
- The button of a service shows when it is turned on in Supabase.

## Limits

`src/server/limits.ts` counts the attempts, in memory. Supabase counts a second time, with [limits of its own](supabase/02-supabase-side.md#4-settings-of-the-sign-in).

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

![The site signs in as hertz_app, and becomes authenticated for one person and one transaction](assets/diagrams/row-level-security.svg)

<details>
<summary>The same idea in Mermaid</summary>

```mermaid
flowchart LR
    S["The site"] -->|"signs in"| A["hertz_app<br/>a few functions"]
    A -->|"set role, for one transaction"| U["authenticated<br/>request.jwt.claims"]
    A --> T["hertz_internal.read_session()"]
    U --> R{"policies<br/>of each table"}
    R -->|"your rows"| P[("schema public")]
    R -.->|"other rows"| X["do not exist"]
```

</details>

- `hertz_app` is the role of the connection. Alone, it can call a few functions, and cannot read one table.
- `asPerson()` in `src/server/core/db.ts` opens a transaction and takes the role `authenticated` for one person. It is the role of Supabase, so `auth.uid()` works in the rules.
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
> - **Supabase holds the accounts.** Its secret key and its administrators pass every rule. They still cannot read a message.
> - **The refresh tokens and the secrets of the authenticator apps are not encrypted** in the tables of Supabase. A copy of the database is enough to sign in as somebody. Without the 12 words or the device, the messages stay closed.
> - **The limits are in memory.** They start again from zero after a restart, and two servers would not share them.
> - **There are no recovery codes** for the two-factor sign-in.
> - **The emails are links that open with one click.** A program that visits every link of an email can use them up.
> - **No independent audit** has been done.

The limits of the encryption itself are in [Encryption](07-encryption.md#known-limits).

Related: [Encryption](07-encryption.md) · [Data model](05-data-model.md) · [Configuration](12-configuration.md) · [Emails](10-emails.md) · [Hertz with Supabase](supabase/README.md)
