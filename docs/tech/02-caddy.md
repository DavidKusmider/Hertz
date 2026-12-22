---
title: Caddy
date: 2026-12-22
tags: [hertz, tech-stack, devops, https, tls]
aliases: [HTTPS, Reverse proxy, TLS, ACME]
---

![Caddy](../assets/banners/tech/caddy.svg)

# Caddy

[Caddy](https://caddyserver.com/) is a **reverse proxy**: the visitors talk to it, and it talks to the application. It is the only door of Hertz. It has two jobs: HTTPS with certificates that renew themselves, and a first filter on the requests.

## Getting a certificate: ACME

![Caddy proves the control of the domain to an ACME authority, receives a certificate, then terminates TLS and forwards HTTP on the bridge](../assets/diagrams/tech/caddy.svg)

<details>
<summary>The same exchange in Mermaid</summary>

```mermaid
sequenceDiagram
    participant B as Browser
    participant C as Caddy
    participant L as Let’s Encrypt (ACME)
    participant H as Hertz
    C->>L: newOrder(chat.example.com), signed with the account key
    L-->>C: challenges: http-01, tls-alpn-01
    C->>C: publish the key authorization
    L->>C: checks it on port 80 or 443
    C->>L: finalize: CSR
    L-->>C: certificate, chain, SCT
    B->>C: TLS 1.3, ALPN h2
    C->>H: HTTP/1.1 on the bridge, in clear
```

</details>

How to read it:

1. On a server with a domain, Caddy asks Let's Encrypt for a certificate. It must first prove that it controls the domain, by answering a challenge on port 80 or 443. This protocol is called **ACME**.
2. The browser checks this certificate and opens an encrypted connection (TLS).
3. Caddy decrypts, then passes the request to the application over plain HTTP, inside the network of Docker. This is called **TLS termination**.

On `localhost`, no public authority can sign. Caddy creates its own small authority, which your browser does not know: this explains the warning.

> [!NOTE]
> HTTPS protects the way between the browser and the server. The messages have a second protection, the [end-to-end encryption](../07-encryption.md): Caddy and the application only see closed envelopes.

## In Hertz

The file is `docker/proxy/Caddyfile`. The most important line gives the real address of the visitor to the site, and **replaces** what the visitor may have written there:

```caddyfile
header_up X-Real-IP {client_ip}
```

The [limits](../06-security.md#limits) on the passwords count by address. Without this line, an attacker could change address at each try.

## More technical

[Caddy](https://caddyserver.com/) 2 is the only entry point of the stack. It terminates TLS, obtains and renews the certificates with ACME, filters some paths, and forwards HTTP/1.1 to `app:3000` on the internal bridge. It is written in Go: the TLS stack is `crypto/tls`, not OpenSSL.

### ACME

ACME is RFC 8555. The authority gives a token, and expects `token.thumbprint(account key)` from an endpoint that only the owner of the name controls:

| Challenge | Where the authority looks | Needs |
|---|---|---|
| `http-01` | `http://<name>/.well-known/acme-challenge/<token>` | Port 80 |
| `tls-alpn-01` (RFC 8737) | A TLS handshake with the ALPN `acme-tls/1` | Port 443 |
| `dns-01` | A `TXT` record `_acme-challenge` | A Caddy build with the plugin of your DNS provider |

Caddy uses the first two without configuration, and renews when about a third of the lifetime is left. **What this proves is control of the DNS and of the route**, not an identity. A hijack of either one gives a valid certificate to an attacker. A `CAA` record limits the authorities that may sign for your domain.

> [!NOTE]
> Every public certificate is written in the Certificate Transparency logs. The name of your server becomes public within minutes, and scanners read these logs.

### The local authority

For `localhost`, no public authority can sign. Caddy creates its own, in the volume `proxy-data`:

| Certificate | Lifetime | Key |
|---|---|---|
| Root | 10 years | ECDSA P-256, `root.key`, mode 0600 |
| Intermediate | 7 days | ECDSA P-256 |
| Leaf `localhost` | 12 hours | ECDSA P-256, in the subject alternative name only |

`tools/trust-certificate.sh` exports the root certificate and gives the command that trusts it. On Arch Linux: `sudo trust anchor certificates/hertz-root.crt`.

> [!CAUTION]
> Once your machine trusts this root, whoever reads `root.key` can sign a certificate for **any** name, and your browser will accept it. Never copy `proxy-data` to another machine, and never trust the root of somebody else.

### What is negotiated

Measured against the running container (Caddy 2.11), with `openssl s_client` and Node.js:

| Property | Result |
|---|---|
| TLS 1.0, TLS 1.1 | Refused |
| TLS 1.2 | ECDHE with AES-GCM or ChaCha20-Poly1305. CBC suites and static RSA are refused |
| TLS 1.3 | `TLS_AES_128_GCM_SHA256` with the clients tested |
| Key exchange | `X25519MLKEM768` (hybrid, post-quantum), X25519, P-256 |
| ALPN | `h2`, then `http/1.1` |

Every suite has forward secrecy. The hybrid group protects recorded traffic against a future quantum computer, as far as the client offers it. The envelopes of Hertz themselves use RSA and do not have this protection: see [Encryption](../07-encryption.md#known-limits).

> [!NOTE]
> The answers announce HTTP/3 (`alt-svc: h3=":443"`), but `docker-compose.yml` publishes 443 in TCP only. Browsers try QUIC, fail, and stay on HTTP/2. To enable it, publish `443:443/udp` too.

### The configuration

`docker/proxy/Caddyfile` starts with the global options:

```caddyfile
{
	admin off
	email {$ACME_EMAIL:nobody@example.com}
	servers {
		# Only another proxy of yours is believed about the address of a visitor.
		trusted_proxies static {$TRUSTED_PROXIES:127.0.0.1/32}
		trusted_proxies_strict
	}
}
```

- `admin off`: the admin API of Caddy normally listens on `localhost:2019` **without authentication**, and can replace the whole configuration. A request forgery on the server side would be enough to use it.
- `trusted_proxies`: `X-Forwarded-For` is only read when the TCP peer is in this list. With `trusted_proxies_strict`, it is read from right to left and stops at the first address that is not trusted.

Then the site:

```caddyfile
reverse_proxy app:3000 {
	# Counted by src/server/limits.ts
	header_up X-Real-IP {client_ip}
}
```

`header_up` **overwrites** the header. A visitor who sends `X-Real-IP: 1.2.3.4` changes nothing. The [limits](../06-security.md#limits) of the site depend on this line, and they would be useless if `app` published a port of its own.

```caddyfile
handle @private {
	respond 404
}
```

`@private` is a case-insensitive expression that matches dotfiles, the folders of the project and extensions such as `.sql`, `.env`, `.map` or `.pem`. It is a second barrier: these files are not in the image either.

### WebSocket

An `Upgrade: websocket` travels over HTTP/1.1. `reverse_proxy` detects the answer `101`, takes over both TCP connections and copies the bytes in both directions, without reading the frames. See [socket.io](06-socket-io.md#the-handshake).

### What an attacker looks for

| Attack | State in Hertz |
|---|---|
| Downgrade or SSL stripping | HTTP answers `308` to HTTPS. `Strict-Transport-Security` for a year is set by `src/proxy.ts`, except on `localhost`. The first visit stays exposed: the domain is not preloaded |
| Forged client address, to escape the limits | Overwritten, as above |
| Request smuggling between proxy and site | Both parsers (`net/http` of Go, `llhttp` of Node.js) refuse a request with `Content-Length` and `Transfer-Encoding` in conflict |
| Reading traffic behind the proxy | HTTP is in clear on the bridge. It needs root on the host, or a compromised container on the same network |
| Fingerprinting | `header -Server` applies to the site only. The redirect of port 80 still says `Server: Caddy`, and the site answers `via: 1.1 Caddy` |
| Exhaustion | No rate limit in Caddy: `app` counts, after the request has crossed the proxy |

### Verify

Protocol, suite and certificate:

```bash
openssl s_client -connect localhost:443 -servername localhost -tls1_3 </dev/null 2>/dev/null | grep -E 'Protocol|Cipher|issuer|Temp Key'
```

An old version must fail:

```bash
openssl s_client -connect localhost:443 -tls1_1 </dev/null
```

A private file must answer `404`:

```bash
curl -k -o /dev/null -w "%{http_code}\n" https://localhost/.env
```

On a real domain, `testssl.sh` or SSL Labs give the complete report.

### Details that matter

- **`proxy-data` is state.** It holds the ACME account key and the certificates. Without the volume, each restart orders a new certificate, and Let’s Encrypt limits identical certificates to five in a week.
- **Behind another proxy or a CDN**, set `TRUSTED_PROXIES`. Otherwise every visitor has the address of that proxy, and shares its counters.
- **IPv6.** When the bridge has no IPv6, Docker relays an IPv6 client through `docker-proxy`, and Caddy sees the gateway of the bridge instead of the client. The counters "for one place" are then shared. Give the network an IPv6 subnet, or publish on IPv4 only.

Related: [Deployment](../11-deployment.md#https) · [Docker](01-docker.md) · [Security](../06-security.md) · [socket.io](06-socket-io.md)
