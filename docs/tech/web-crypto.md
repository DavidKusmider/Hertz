---
title: Web Crypto
date: 2026-12-22
tags: [hertz, tech-stack, cryptography, browser]
aliases: [SubtleCrypto, crypto.subtle]
---

![Web Crypto](../assets/banners/tech/web-crypto.svg)

# Web Crypto

[Web Crypto](https://developer.mozilla.org/docs/Web/API/Web_Crypto_API) is the cryptography that every browser already has. It is native code, tested by the makers of the browser. There is nothing to install.

## The idea

A script does not hold a key. It holds a **handle** to a key, and asks the browser to use it.

![The page can ask to decrypt with a key, but the browser refuses to export it](../assets/diagrams/tech/web-crypto.svg)

The same idea in Mermaid:

```mermaid
flowchart LR
    P["Script of the page"] -->|"decrypt: yes"| K["CryptoKey<br/>extractable: false"]
    P -->|"exportKey: refused"| K
    K <--> N["Native code<br/>holds the bytes"]
```

## The four tools of Hertz

| Algorithm | Kind | Used for |
|---|---|---|
| **AES-256-GCM** | One key closes and opens. Fast | The text and the files |
| **RSA-OAEP 3072** | A public key closes, a private key opens | The AES key, once per member |
| **ECDSA P-256** | A private key signs, a public key checks | Proof of the author |
| **HKDF** | Makes a key from another secret | The key that closes the backup |

Why two kinds? RSA can only close a few hundred bytes, and slowly. AES closes anything, but both sides need the same key. So AES closes the message, and RSA closes the AES key. This is called **hybrid encryption**.

## In Hertz: close a message

From `src/crypto/envelope.ts`:

```ts
const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
const rawKey = await crypto.subtle.exportKey("raw", key);
const iv = randomIv();
const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: encode(context) }, key, encode(text));
```

- `iv`: 12 random bytes. The same text never gives the same result twice.
- `additionalData`: the group and the author. They are not secret, but they are **sealed** with the message: it cannot be moved to another conversation.

## In Hertz: a key that cannot leave

From `src/crypto/identity.ts`:

```ts
decryptKey: await crypto.subtle.importKey("pkcs8", rsa, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["decrypt"]),
```

The `false` means *not extractable*, and `["decrypt"]` is the only permitted use.

## Try it yourself

Node.js has the same functions. Save this as `try-crypto.mjs`:

```js run
const text = (value) => new TextEncoder().encode(value);
const algorithm = { name: "RSA-OAEP", modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" };

// Bob makes a pair, and gives the public key to everybody.
const bob = await crypto.subtle.generateKey(algorithm, false, ["encrypt", "decrypt"]);

// Ada closes the text with AES, and the AES key with the public key of Bob.
const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
const iv = crypto.getRandomValues(new Uint8Array(12));
const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, text("See you at eight"));
const closedKey = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, bob.publicKey, await crypto.subtle.exportKey("raw", key));
console.log("The server sees:", Buffer.from(data).toString("hex"));

// Bob opens the key, then the text.
const rawKey = await crypto.subtle.decrypt({ name: "RSA-OAEP" }, bob.privateKey, closedKey);
const sameKey = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["decrypt"]);
console.log("Bob reads:", new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, sameKey, data)));

// One changed byte, and nothing opens.
new Uint8Array(data)[0] ^= 1;
await crypto.subtle.decrypt({ name: "AES-GCM", iv }, sameKey, data).catch((error) => console.log("Changed on the way:", error.name));

// The private key does not leave.
await crypto.subtle.exportKey("pkcs8", bob.privateKey).catch((error) => console.log("Export refused:", error.name));
```

## Traps

> [!CAUTION]
> With AES-GCM, **never use the same `iv` twice with the same key**. Hertz makes a new key for every message, so it cannot happen.

- `crypto.subtle` only exists on a **secure** page: HTTPS, or `localhost`. This is one more reason to use [Caddy](caddy.md).
- The names of the algorithms are easy to choose badly. A mode without a check, such as AES-CBC, lets somebody change a message without being noticed.
- The cryptography protects against a copy of the server. It cannot protect against a server that sends a **malicious page**. See [Security](../06-security.md#known-limits).

Related: [Encryption](../07-encryption.md) · [Crypto libraries](crypto-libraries.md) · [IndexedDB](indexeddb.md)
