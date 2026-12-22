---
title: Caddy
date: 2026-12-22
tags: [hertz, tech-stack, devops, https]
aliases: [Reverse proxy, HTTPS, TLS]
---

![Caddy](../assets/banners/tech/caddy.svg)

# Caddy

[Caddy](https://caddyserver.com/) stands in front of the site. It speaks HTTPS with the browsers, and passes each request to Hertz. Hertz uses version 2.

## The idea

HTTPS needs a **certificate**: the proof that this server is really `chat.example.com`. Caddy asks for it, installs it, and renews it, without a command and without a calendar.

![Caddy asks Let’s Encrypt for a certificate, proves the control of the domain, then receives HTTPS and passes HTTP inside Docker](../assets/diagrams/tech/caddy.svg)

The same steps in Mermaid:

```mermaid
sequenceDiagram
    participant B as Browser
    participant C as Caddy
    participant L as Let’s Encrypt
    participant H as Hertz
    C->>L: a certificate for my domain?
    L-->>C: prove it: answer on port 443
    C->>L: proof
    L-->>C: certificate, 90 days
    B->>C: HTTPS
    C->>H: HTTP, inside Docker only
```

On `localhost`, nobody can prove anything to Let’s Encrypt. Caddy then makes its own small authority. The browser warns you until you trust it: `tools/trust-certificate.sh`.

## In Hertz: the whole configuration

It is one short file, `docker/proxy/Caddyfile`:

```caddyfile
{$SITE_ADDRESS:localhost} {
	{$TLS_DIRECTIVE}
	encode zstd gzip
	header -Server
```

- The address comes from `.env`, and is `localhost` without it. The name alone switches HTTPS on.
- `encode` compresses the pages.
- `header -Server` does not say which program answers.

Files that belong to the project get a 404, whatever happens behind:

```caddyfile
handle @private {
	respond 404
}
```

And everything else goes to the site:

```caddyfile
reverse_proxy app:3000 {
	# Counted by src/server/limits.ts
	header_up X-Real-IP {client_ip}
}
```

The site only sees the address of Caddy. `X-Real-IP` tells it who is really there, so it can count the attempts of each visitor.

## Why a proxy at all

| Without | With |
|---|---|
| The site handles certificates and their renewal | One line |
| A mistake in the site shows a file | Refused before the site |
| [socket.io](socket-io.md) needs its own rules | Caddy passes a WebSocket by itself |

## Try it yourself

With Hertz running, see the compression, and the refusal of a private file:

```bash
curl -kI --compressed https://localhost/
```

```bash
curl -k -o /dev/null -w "%{http_code}\n" https://localhost/.env
```

The second answer is `404`.

## Traps

- **Let’s Encrypt limits the attempts.** A wrong domain tried again and again is refused for some time. Check the DNS first.
- **Ports 80 and 443 must be open** from the outside, or the proof fails.
- **Keep the volume `proxy-data`.** It holds the certificates and the local authority.
- **Another proxy in front?** Give its address in `TRUSTED_PROXIES`, or every visitor looks like the same person.

Related: [Deployment](../11-deployment.md) · [Docker](docker.md) · [Security](../06-security.md) · [socket.io](socket-io.md)
