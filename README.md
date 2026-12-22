<div align="center">

<img src="docs/logo.png" alt="Hertz logo" width="120">

# Hertz

**Private messages, encrypted from one device to the other.**

A chat application where the server carries everything and can read nothing: messages, photos, files and voice.

This is the version **with Supabase**. The version without any outside service is on the branch [`main`](https://github.com/DavidKusmider/Hertz/tree/main).

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript_6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js_26-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_17-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io_4-010101?style=for-the-badge&logo=socketdotio&logoColor=white)
![Caddy](https://img.shields.io/badge/Caddy_2-1F88C0?style=for-the-badge&logo=caddy&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

[Demo](#-demo) · [Features](#-features) · [Screenshots](#-screenshots) · [Quick start](#-quick-start) · [How it works](#-how-it-works) · [Tech stack](#-tech-stack) · [Configuration](#%EF%B8%8F-configuration) · [Security docs](#-security-docs) · [**Documentation**](docs/README.md)

<br>

<img src="docs/screenshots/chat.jpg" alt="A group conversation in Hertz" width="900">

</div>

---

## 🎬 Demo

<div align="center">

<img src="docs/media/demo.gif" alt="Demo: home page, sign-up, 12 words, group, live messages, voice message, shared photos, themes and security docs" width="820">

<sub>Shown at 2× speed · <a href="docs/media/demo.mp4"><b>watch the full-speed video (MP4)</b></a></sub>

</div>

The demo follows a new person, Ada. Marco and Inès answer from their own browsers:

1. The home page: text on the devices, noise on the line.
2. Sign-up, and the 12 words that can bring the private key back.
3. A new group.
4. Photos, links and messages that arrive at once.
5. The options of a message, and a reaction.
6. A voice message.
7. Everything shared in the group, sorted by kind.
8. The emoji, colour and description of the group.
9. The light theme, and back to the dark one.
10. The security docs, where you can steal a key and see how little it opens.

## ✨ Features

<table>
<tr>
<td width="50%" valign="top">

### 💬 Conversations
- Direct chats and groups, live, with typing dots and online state
- Replies, reactions, editing, deleting, **forwarding**
- **Voice messages**, photos and files up to 10 MB
- Everything shared in a group **sorted by kind**: photos, voice messages, files, links
- Messages that **disappear** by themselves
- Search in the browser, because the server cannot search
- Groups with an emoji, a colour, a picture, a description and **co-admins**

### 🎨 Look
- **Four animated looks**: Ultraviolet, Phosphor, Riso, Dusk
- Light and dark theme
- **English and French**
- Made for the phone too, and calm when the system asks for less motion

</td>
<td width="50%" valign="top">

### 🔐 Encryption
- Each message has its own **AES-256-GCM** key
- That key is closed with **RSA-OAEP 3072** for each member
- Each message is signed with **ECDSA P-256**
- Private keys are made in the browser, and cannot be exported from it
- **12 words** bring the whole history back on a new device
- Each key is drawn as a signal, so that two friends can compare it

### 🛡️ Accounts
- Email and password, with **Supabase Auth**, or Google, GitHub, LinkedIn, Facebook
- **Two-factor sign-in**, optional
- List of the signed-in devices, password reset, account deletion
- Friend requests, notifications with filters and a history
- Limited sign-in attempts, strict **Content Security Policy**
- **Row level security**: the database itself checks who may see a row

</td>
</tr>
</table>

## 📸 Screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/home.jpg" alt="Home page"><p align="center"><b>Home</b>: move the needle, text becomes noise</p></td>
<td width="50%"><img src="docs/screenshots/signup.jpg" alt="Sign-up"><p align="center"><b>Sign-up</b></p></td>
</tr>
<tr>
<td><img src="docs/screenshots/group.jpg" alt="Panel of a group"><p align="center"><b>Group</b>: shared content, members, settings</p></td>
<td><img src="docs/screenshots/photos.jpg" alt="Photos of a group"><p align="center"><b>Photos</b>, month by month</p></td>
</tr>
<tr>
<td><img src="docs/screenshots/customise.jpg" alt="Customise a group"><p align="center"><b>Customise the group</b></p></td>
<td><img src="docs/screenshots/friends.jpg" alt="Friends"><p align="center"><b>Friends</b>, each with the signal of their key</p></td>
</tr>
<tr>
<td><img src="docs/screenshots/docs-encryption.jpg" alt="RSA with small numbers"><p align="center"><b>Docs</b>: RSA with a pencil</p></td>
<td><img src="docs/screenshots/docs-https.jpg" alt="HTTPS explained"><p align="center"><b>Docs</b>: who can read with HTTPS</p></td>
</tr>
<tr>
<td><img src="docs/screenshots/docs-signal.jpg" alt="The Double Ratchet"><p align="center"><b>Docs</b>: the Double Ratchet of Signal and WhatsApp</p></td>
<td><img src="docs/screenshots/profile.jpg" alt="Profile"><p align="center"><b>Profile</b></p></td>
</tr>
</table>

<div align="center">

<img src="docs/screenshots/look-phosphor.jpg" alt="Phosphor look" width="32%">
<img src="docs/screenshots/look-riso.jpg" alt="Riso look" width="32%">
<img src="docs/screenshots/look-dusk.jpg" alt="Dusk look" width="32%">

**Three more looks**: Phosphor, Riso and Dusk

<img src="docs/screenshots/mobile-list.jpg" alt="Conversations on a phone" width="260">
&nbsp;&nbsp;&nbsp;
<img src="docs/screenshots/mobile-chat.jpg" alt="A conversation on a phone, dark theme" width="260">
&nbsp;&nbsp;&nbsp;
<img src="docs/screenshots/mobile-group.jpg" alt="A group on a phone" width="260">

**On a phone**

</div>

## 🚀 Quick start

You need **[Docker](https://www.docker.com/)** with Docker Compose, and [Node.js](https://nodejs.org/) to make the secrets.

Do this in a folder that is **not** inside another copy of Hertz:

```bash
git clone -b supabase https://github.com/DavidKusmider/Hertz.git hertz-supabase
```

```bash
cd hertz-supabase
```

This starts Supabase on your computer too: no account is needed. Make the keys. They go into `.env`, which Git ignores:

```bash
node tools/generate-secrets.mjs --local >> .env
```

Build and start everything:

```bash
docker compose up -d --build --wait
```

Open **<https://localhost>**. The emails of the site are on <http://localhost:8025>.

> [!NOTE]
> On Windows, run the secrets command in Git Bash or in `cmd`. An older PowerShell writes `.env` in UTF-16, and Docker cannot read it.

> [!TIP]
> The browser shows a warning, because no public authority can confirm `localhost`. This script explains how to trust the certificate of your own computer: `sh tools/trust-certificate.sh`

### With a project on supabase.com

The guide [docs/supabase/](docs/supabase/README.md) has both sides: [what to do on supabase.com](docs/supabase/02-supabase-side.md), and [what to do here](docs/supabase/03-project-side.md).

### Demo accounts

Nobody to write to yet? This creates Nova, Marco, Inès and Theo. They accept every friend request.

```bash
docker compose run --rm demo
```

| Name | Email | Password and 12 words |
| --- | --- | --- |
| Nova | `nova@example.com` | Printed by the command |
| Marco | `marco@example.com` | Printed by the command |
| Inès | `ines@example.com` | Printed by the command |
| Theo | `theo@example.com` | Printed by the command |

They come from your own `APP_SECRET`, so they are different on each computer.

> [!CAUTION]
> The demo accounts are for a local computer. Do not create them on a public site.

<details>
<summary><b>Useful commands</b></summary>

| Command | What it does |
| --- | --- |
| `docker compose up -d --build --wait` | Builds the code and starts everything. Also the way to update |
| `docker compose logs -f app` | Follows the log of the server |
| `docker compose down` | Stops everything. The data stays |
| `docker compose down -v` | Stops everything and **deletes the accounts, messages and files** of Supabase on your computer |
| `docker compose run --rm migrate psql` | Opens the console of the database |
| `npm install`, then `npx playwright install chromium`, then `npm test` | Runs the full test in a real browser, on an empty database of its own |
| `sh tools/demo/record.sh` | Films the demo again (needs ffmpeg) |

</details>

## 🔎 How it works

<div align="center">
<img src="docs/assets/architecture.svg" alt="Architecture: two browsers, the Caddy proxy, the Next.js application, and the project of Supabase" width="100%">
</div>

1. Ada writes. Her browser makes a new key, and closes the text with it.
2. It closes that key once for each member, with their public keys, and signs the whole.
3. The server checks that Ada is a member, keeps the envelope, and passes it on.
4. The browser of Bob checks the signature, opens the key with his private key, then the text.

<details>
<summary><b>The same architecture in Mermaid</b></summary>

```mermaid
flowchart LR
    A["🌐 Ada’s browser<br/>private key, encryption"] <-->|HTTPS| P
    B["🌐 Bob’s browser<br/>private key, decryption"] <-->|HTTPS| P
    subgraph S["docker compose"]
        P["proxy<br/>Caddy 2"] <--> N["app<br/>Next.js 16 + socket.io"]
        M["migrate<br/>updates the tables, then stops"]
    end
    subgraph Y["Supabase project"]
        U["Auth<br/>accounts, sessions"]
        D[("PostgreSQL 17<br/>row level security")]
        F[("Storage<br/>encrypted files")]
    end
    N --> U
    N <--> D
    N <--> F
    M --> D
    U -.->|optional| O["Google, GitHub,<br/>LinkedIn, Facebook"]
    U -->|emails| T["SMTP server"]
```

</details>

## 🧱 Tech stack

| Layer | Technology | Role in the project |
| --- | --- | --- |
| Language | **TypeScript 6** | The site, the server and the encryption |
| Site and server | **Next.js 16**, **React 19** | Pages rendered on the server, and server actions for every change |
| Style | **Tailwind CSS 3** and CSS variables | One block of variables for each of the four looks |
| Live | **socket.io 4** | New messages, typing, online state |
| Encryption | **Web Crypto**, `@noble/hashes`, `@scure/bip39` | All in the browser. The 12 words follow the BIP-39 standard |
| Accounts | **Supabase Auth** | Passwords, sessions, two-factor sign-in, Google and others. Only the server talks to it |
| Files | **Supabase Storage** | A private bucket, with encrypted files |
| Database | **PostgreSQL 17** | Row level security on the data of the people |
| HTTPS | **Caddy 2** | Certificates that renew themselves, TLS 1.2 and 1.3 |
| Emails | **Supabase Auth**, **Mailpit** | Mailpit keeps the emails on your computer. On supabase.com, you give an SMTP server |
| Containers | **Docker Compose** | Two services, and Supabase on your computer if you want |
| Tests | **Playwright** | A real Chromium, several people at the same time |

### How the build works

```text
docker compose up --build
│
├─ Dockerfile
│  ├─ deps       npm ci, from package-lock.json
│  ├─ build      next build, then tools/pack.mjs keeps only what the server needs
│  └─ final      Node.js on Alpine, a user without rights, none of the build tools
│
├─ docker-compose.yml
└─ docker-compose.local.yml   Supabase on your computer
   ├─ (Supabase on your computer, with docker-compose.local.yml)
   ├─ migrate    runs the missing files of database/migrations/, then stops
   ├─ app        starts once the tables are ready
   └─ proxy      opens ports 80 and 443 when the app answers
```

## ⚙️ Configuration

Everything is in `.env`. [.env.example](.env.example) explains each value. `tools/generate-secrets.mjs --local` makes the required ones, for Supabase on your computer.

| Variable | Required | Role |
| --- | --- | --- |
| `APP_SECRET` | Yes | Gives its password to the role of the site in the database |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Yes | Address and secret key of the project |
| `SUPABASE_DB_HOST`, `SUPABASE_DB_PASSWORD` | Yes | Address and password of its database |
| `SITE_URL`, `SITE_ADDRESS`, `BIND_ADDRESS` | On a server | Your domain, and who may connect |
| `ACME_EMAIL` | On a server | Address for the certificate authority |
| `HTTP_PORT`, `HTTPS_PORT` | No | When 80 or 443 is taken |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | With supabase.com | Sent to Supabase by `npx supabase config push` |
| `GITHUB_*`, `GOOGLE_*`, `LINKEDIN_*`, `FACEBOOK_*` | No | Sign-in services, for Supabase on your computer. On supabase.com, they are in the dashboard |
| `TRUSTED_PROXIES`, `TLS_DIRECTIVE` | No | Another proxy in front, or your own certificate |

> [!IMPORTANT]
> Never commit `.env`. `SUPABASE_SECRET_KEY` gives every right: it stays on the server.

## 📚 Security docs

The application explains itself, at <https://localhost/security>. The examples compute in your browser.

| Page | What you can do there |
| --- | --- |
| Overview | Follow one message, and take its envelope apart |
| Asymmetric encryption | RSA with small numbers, Diffie-Hellman, and a speed test |
| HTTPS | See who can read a message, and follow the TLS handshake |
| Signal and WhatsApp | Turn the Double Ratchet, steal the keys, and compare with Hertz |
| Hertz in depth | Every exchange, algorithm, table and barrier |
| Private keys | Follow their life, and try to copy one |
| Protocol and libraries | The exact format, the threat model and the weak points |

> [!WARNING]
> Hertz is a student project, and no independent expert has checked it. It has no forward secrecy. For a secret that puts somebody in danger, use Signal.

## 📖 Documentation

The folder [docs/](docs/README.md) explains everything in depth, with animated diagrams. It reads well on GitHub, and opens as a vault in Obsidian.

| To know | Read |
| --- | --- |
| How each tool works, from Docker to Playwright | [Tech stack, tool by tool](docs/tech/README.md): 19 pages, each with a readable part, then a more technical one for a security review |
| What it does and how it is built | [Overview](docs/01-overview.md), [Features](docs/02-features.md), [Architecture](docs/03-architecture.md), [Tech stack](docs/04-tech-stack.md), [Data model](docs/05-data-model.md) |
| How Supabase is used, and how to set it up | [Hertz with Supabase](docs/supabase/README.md) |
| How it protects | [Security](docs/06-security.md), [Encryption](docs/07-encryption.md) |
| How to look after it | [Administration](docs/08-administration.md), [Languages](docs/09-languages.md), [Emails](docs/10-emails.md) |
| How to run it | [Deployment](docs/11-deployment.md), [Configuration](docs/12-configuration.md), [Testing](docs/13-testing.md), [Troubleshooting](docs/14-troubleshooting.md) |

## 📁 Project structure

```text
hertz/
├─ src/
│  ├─ app/            pages, components, the four looks (theme.css, motion.css)
│  │  ├─ (app)/       conversations, friends, notifications, profile
│  │  └─ security/    the security docs
│  ├─ crypto/         keys, envelopes, 12 words: everything runs in the browser
│  ├─ server/         accounts, actions, limits, live messages
│  ├─ i18n/           French translation
│  └─ proxy.ts        security headers of every answer
├─ database/          tables and access rules, applied in order
├─ supabase/          settings and emails, for supabase.com
├─ docker/            settings of the proxy, and of Supabase on your computer
├─ docs/              the documentation, with its pictures and diagrams
├─ tests/             test in a real browser
├─ tools/             secrets, demo accounts, video, diagrams
├─ socket.js          starts Next.js and socket.io together
├─ docker-compose.yml
└─ docker-compose.local.yml   Supabase on your computer
```

---

<div align="center">

Started in 2024 as a [school project](https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e) by Romain Barré, Lucas Guillot, David Kusmider, Nicolas Mendy ([LinkedIn](https://www.linkedin.com/in/nicolas--dubois/), [email](mailto:mendynicol@cy-tech.fr)) and Ethan Orsolle.<br>Rebuilt in 2026 by David Kusmider.

</div>
