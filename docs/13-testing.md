---
title: Testing
date: 2026-12-22
tags: [hertz, testing, playwright]
---

![Testing](assets/banners/13-testing.svg)

# Testing

One command builds the site, starts it with an empty database, and plays several people in a real browser. You need Docker, Node.js 24.7 or newer, and Chromium for Playwright.

The first time:

```bash
npm install
```

```bash
npx playwright install chromium
```

Then:

```bash
npm test
```

![Chromium plays several people on a stack of its own, and a stand-in replaces GitHub](assets/diagrams/test-stack.svg)

<details>
<summary>The same stack in Mermaid</summary>

```mermaid
flowchart LR
    T["tests/e2e.mjs<br/>Playwright, Chromium"] -->|"https://localhost:8443"| H["Hertz"]
    T -->|"reads the links, 8026"| M["Mailpit"]
    T -->|"looks for clear text"| S
    subgraph S["Supabase, on this computer"]
        U["Auth"] --- D[("PostgreSQL")] --- O["Storage"]
    end
    H --> S
    S --> M
    S --> F["Stand-in<br/>GitHub, 4000"]
```

</details>

The test stack is named `hertz-test`. It uses the programs that Supabase publishes. It has its own containers, volumes and ports, so your own Hertz can run at the same time. It is removed at the end.

| Option | What it does |
|---|---|
| `sh tests/run.sh --no-build` | Uses the image that exists |
| `sh tests/run.sh --keep` | Leaves the stack running, to look at it |

## What is tested

44 lines that begin with `ok`. The groups:

| Group | Examples |
|---|---|
| Accounts | Sign-up, sign-in, GitHub, forgotten password, two-factor sign-in, account deletion |
| Conversations | Live messages, typing, replies, reactions, editing, forwarding, search, timer |
| Voice and files | Record with a false microphone, send, play. Nothing in clear on the server |
| Groups | Roles, look, members, notifications, shared content |
| Keys | Another device, wrong words, lost words, a key that changes |
| Attacks | A forged answer of GitHub, false origins and tokens, somebody else's files, guessed passwords, a message made to break the page |
| Docs | The examples of the security pages compute for real |
| Look | Themes, languages, phone, and no page that scrolls sideways |

At the end, any error in the console of the browser makes the test fail, and the log of the server is printed.

> [!NOTE]
> The lines `ERROR: not_allowed` in the output are normal: the test tries what is forbidden, and the database refuses.

## Other checks

Types:

```bash
npm run typecheck
```

Rules of the code:

```bash
npm run lint
```

Known problems of the packages:

```bash
npm audit
```

## What is not tested for real

| Not tested | What was done |
|---|---|
| GitHub, Google, LinkedIn, Facebook | GitHub is played by a stand-in. For the others, only the button and the address are checked |
| A project on supabase.com | The same programs, in containers. Also tried once with the pooler of Supabase, TLS and a certificate, under false names of supabase.com |
| The dashboard, and `supabase config push` | The file `supabase/config.toml` is checked by the tool of Supabase, and never sent |
| The check of leaked passwords | Nothing |
| A real mail server | Mailpit receives the emails |
| Let's Encrypt | The certificate comes from the local authority of Caddy |
| Safari, Firefox, real phones | Chromium, also with the size of a phone |

## By hand, before a version

1. Start from an empty database (`docker compose down -v`), then create an account.
2. Open a second browser with a demo account, and write in both directions.
3. Record a voice message with a real microphone.
4. Sign in on a phone with the 12 words.
5. Look at the four looks, in light and in dark, and in French.

## The demo video and the pictures

These need `ffmpeg` and Python 3. They write into `docs/`.

The video, the GIF and the screenshots:

```bash
sh tools/demo/record.sh
```

The diagrams and banners of this documentation:

```bash
python3 tools/docs/diagrams.py
```

```bash
python3 tools/docs/banners.py
```

```bash
python3 tools/docs/architecture.py
```

Related: [Architecture](03-architecture.md) · [Security](06-security.md) · [Troubleshooting](14-troubleshooting.md)
