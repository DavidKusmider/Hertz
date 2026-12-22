---
title: Troubleshooting
date: 2026-12-22
tags: [hertz, troubleshooting, help]
aliases: [FAQ, Known errors]
---

![Troubleshooting](assets/banners/14-troubleshooting.svg)

# Troubleshooting

```mermaid
flowchart TD
    A{"What is wrong?"} --> B["It does not start"]
    A --> C["The browser complains"]
    A --> D["I cannot sign in"]
    A --> E["I cannot read my messages"]
    B --> B1["docker compose ps -a<br/>docker compose logs migrate app"]
    C --> C1["Certificate, address or port"]
    D --> D1["Email on localhost:8025?<br/>Too many attempts?"]
    E --> E1["12 words"]
```

Two commands show most problems:

```bash
docker compose ps -a
```

```bash
docker compose logs --tail 50 migrate app
```

The messages of the first installation with supabase.com are on [the project side](supabase/03-project-side.md#when-it-does-not-work).

## It does not start

| Message | Cause | What to do |
|---|---|---|
| `set it in .env` | A value is missing in `.env` | `node tools/generate-secrets.mjs --local >> .env`, or the values of [your project](supabase/02-supabase-side.md#2-copy-the-values-for-env) |
| The same, although `.env` is there (Windows) | PowerShell wrote the file in UTF-16 | Delete the file, and run the command in Git Bash or `cmd` |
| `port is already allocated`, `address already in use` | Another program uses 80, 443 or 8025 | Set `HTTP_PORT`, `HTTPS_PORT` and `SITE_URL`, or `MAIL_PORT`. See [Configuration](12-configuration.md#address-and-https) |
| `service "migrate" didn't complete successfully: exit 2` (Windows) | Git changed the line endings of the scripts | `git pull`, then `git rm --cached -r -q .` and `git reset --hard`. The second one throws away your changes that are not committed |
| `password authentication failed for user "postgres"` | `SUPABASE_DB_PASSWORD` is not the one of the database | On supabase.com, set a new one in *Database › Settings*. On your computer, put the old value back, or start from zero with `docker compose down -v` |
| `Failed to type check`, and the path starts with another folder, `hertz/src/…` | A second copy of the project is inside this one. Versions before 22 December 2026 compiled it too | Move the copy out: `mv hertz ..`, then `git pull` |
| `APP_SECRET is missing or too short` | Fewer than 32 characters | Make a new one with `tools/generate-secrets.mjs` |
| `run node tools/generate-secrets.mjs --local` | `.env` starts Supabase on your computer, without its keys | Run this command, with `>> .env` at the end |
| `Cannot connect to the Docker daemon` | Docker is not running | Start Docker Desktop, or `sudo systemctl start docker` |

> [!WARNING]
> `docker compose down -v` deletes the accounts, messages and files. [Save them first](08-administration.md#save-everything).

## The browser complains

| What you see | Cause | What to do |
|---|---|---|
| "Your connection is not private" on `localhost` | No public authority can confirm `localhost` | Continue, or run `sh tools/trust-certificate.sh` |
| The warning stays in Firefox | Firefox has its own list | Settings › Privacy & Security › View Certificates › Authorities › Import |
| "This page was open for too long. Reload it and try again." | The token of the form is missing | Reload the page |
| Every action fails, the page looks fine | The address is not the one of `SITE_URL` | Open exactly `SITE_URL`, with its port. `127.0.0.1` is not `localhost` |

## I cannot sign in

| What you see | Cause | What to do |
|---|---|---|
| No email arrives | On your computer, no email leaves it | Read it on <http://localhost:8025> |
| No email on a server | Supabase has no SMTP server, or it refuses | *Authentication › Logs* in Supabase, and [the emails](supabase/02-supabase-side.md#5-emails) |
| "Confirm your email address first." | The link was not opened | "Send the email again" |
| "The link may have expired or been used already. Sign in again." | A link works once, for one hour | Ask for a new one |
| "Too many attempts. Wait a few minutes and try again." | A [limit](06-security.md#limits) | Wait 15 minutes. On your own computer: `docker compose restart app` |
| The same for everybody at once | Supabase thinks that everybody is one visitor | Turn on [IP address forwarding](supabase/02-supabase-side.md#4-settings-of-the-sign-in) |
| "This code is not correct. Wait for the next one and try again." | The clock of the phone is off, or the code was used before | Set the clock to automatic, wait for the next code |
| The phone with the codes is lost | There are no recovery codes | [The person who runs the server can help](08-administration.md#remove-the-two-factor-sign-in-of-somebody) |
| No button for Google or GitHub | The service is not turned on in Supabase | See [Configuration](12-configuration.md#sign-in-with-other-services) |
| "The sign-in did not work" after Google or GitHub | Wrong secret, callback address or *Site URL* | The callback at the service is the address of Supabase + `/auth/v1/callback` |

## I cannot read my messages

| What you see | Cause | What to do |
|---|---|---|
| "This browser does not have your key yet…" | New browser, private window, or erased data | Enter your 12 words |
| "These are not 12 valid words. Check the spelling and the order." | A word is misspelt | They are English words, in the order in which they were shown |
| "These words belong to another key." | Words of another account, or from before "I lost my words" | Use the latest words |
| "This message was not encrypted for the key of this device." | The message is older than your place in the group, or than your new key | It cannot be opened. Ask somebody to forward it |
| "Signature not verified" | The author has another key since this message, or somebody changed the message | Compare your signals |
| "The key of {name} has changed" | They have lost their words, or somebody else took their place | Call them, and compare the code |

> [!CAUTION]
> Lost words cannot be found again by anybody. "I lost my words" makes a new key, and the earlier messages stay unreadable.

## Voice messages

| What you see | What to do |
|---|---|
| "Your browser blocks the microphone for this site. Allow it in its settings." | Click the icon next to the address, and allow the microphone |
| "No microphone was found." | Plug one in, or check the settings of the system |
| "This recording could not be played." | Try another browser. It may not know this sound format |

## Something else

Open an issue on [GitHub](https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e/issues), with the end of the log. Remove the names and addresses first.

Related: [Deployment](11-deployment.md) · [Configuration](12-configuration.md) · [Administration](08-administration.md)
