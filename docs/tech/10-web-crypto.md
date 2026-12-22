---
title: Web Crypto
date: 2026-12-22
tags: [hertz, tech-stack, cryptography, browser]
aliases: [SubtleCrypto, AES-GCM, RSA-OAEP, ECDSA, HKDF]
---

![Web Crypto](../assets/banners/tech/web-crypto.svg)

# Web Crypto

[Web Crypto](https://developer.mozilla.org/docs/Web/API/Web_Crypto_API) is the cryptography that every browser already contains. Hertz uses it for all the messages: they are encrypted **before** they leave the device, and the server never has a key.

## A handle, not the bytes

![The page can ask to decrypt with a CryptoKey, but exportKey is refused](../assets/diagrams/tech/web-crypto.svg)

<details>
<summary>The same idea in Mermaid</summary>

```mermaid
flowchart LR
    P["script of the page"] -->|"decrypt: allowed by usages"| K["CryptoKey<br/>type: private<br/>extractable: false"]
    P -->|"exportKey: InvalidAccessError"| K
    K <--> N["key material<br/>outside of the JavaScript heap"]
```

</details>

Hertz combines three tools, and each one does what it is good at:

| Tool | Role | Image |
|---|---|---|
| **AES-256-GCM** | Encrypts the text. Fast, one key to close and to open. It also detects any change | A box with one key |
| **RSA-OAEP 3072** | Encrypts the small AES key for each member. The public key closes, only the private key opens | A letter box: everybody can put something in, one person opens |
| **ECDSA P-256** | Signs. Proves who wrote the message | A signature |

To send a message to three people, the text is encrypted **once**, with a new AES key. This key is then encrypted three times, once for each person.

The picture shows how the private key is protected: the page receives a handle. It can say "decrypt this", but never "give me the key".

## In Hertz

The code is short, in `src/crypto/envelope.ts`. A new key and a random number for each message:

```ts
const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
```

The name of the conversation and of the author are part of the calculation. A message that the server copies into another conversation no longer opens.

Two limits to know. If somebody steals the private key, they can read the old messages too: there is no [forward secrecy](../07-encryption.md#compared-with-signal). And the code of the page comes from the server, so a malicious server could change it.

## More technical

[Web Crypto](https://www.w3.org/TR/webcrypto-2/) is the cryptographic interface of the browser: `crypto.subtle` for the operations, `crypto.getRandomValues` for the random numbers. The primitives are the native ones of the browser (BoringSSL in Chromium, NSS in Firefox, CoreCrypto in Safari). It gives **primitives, not a protocol**: the way they are combined is in `src/crypto/`, about 170 lines, and this is the part to review.

### What extractable: false covers

`extractable: false` means that no JavaScript can obtain the bytes. Its limits are exact:

| Threat | Covered |
|---|---|
| Injected script that wants to copy the key | Yes |
| Injected script that **uses** the key while the page is open | **No.** It is an oracle: it can decrypt and sign |
| Malware or a copy of the browser profile | **No.** See [IndexedDB](12-indexeddb.md#at-rest) |
| Injected script during the creation of the key | **No.** The keys are extractable for a moment, to make the backup |

### The parameters

| Primitive | Parameters | Security | Sizes |
|---|---|---|---|
| AES-GCM | 256-bit key, 96-bit nonce, 128-bit tag | 256 bits classical, about 128 against Grover | + 16 bytes |
| RSA-OAEP | 3072 bits, e = 65537, SHA-256 and MGF1-SHA-256 | About 128 bits. Broken by Shor | Input 318 bytes at most, output 384 |
| ECDSA | P-256, SHA-256 | About 128 bits. Broken by Shor | 64 bytes, `r ‖ s` (IEEE P1363, not DER) |
| HKDF | SHA-256, salt = user id, info = `hertz key backup` | That of its input, 128 bits | 32 bytes |

The scheme is hybrid. RSA-OAEP only wraps a key of 32 bytes, once for each member, and AES-GCM encrypts the content once.

### The code: `seal`

From `src/crypto/envelope.ts`:

```ts
const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
const rawKey = await crypto.subtle.exportKey("raw", key);
const iv = randomIv();
const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: encode(context) }, key, encode(text));
```

- **A new key for each message.** Reusing a nonce under one GCM key is fatal: the XOR of the two plaintexts leaks, and the authentication key `H` can be recovered. With one encryption for each key, it cannot happen, and the limit of 2^32 random nonces does not matter.
- **`additionalData`** is `message:<group>:<author>`. It is authenticated and not sent. An envelope moved by the server to another group fails with `OperationError`.

The signature covers the ciphertext and the same context:

```ts
const sig = toBase64(await crypto.subtle.sign(ECDSA, identity.signKey, signedPart(context, part)));
```

GCM alone would not identify the author: every member of the group holds the message key, and could forge a message of another member. ECDSA closes this gap.

### What the construction does not give

This list matters more than the choice of the primitives:

- **`keys` is not signed.** The signature covers the context, `iv` and `data`. The server can remove or damage the wrapped key of one member, who then sees an unreadable message. It cannot add a reader, because it never has the message key.
- **AES-GCM does not commit to its key.** A malicious *author* could build one ciphertext that opens to two texts under two keys, and give each half of the group a different one (*invisible salamanders*). The signature would be valid for both. The correction is to include a hash of the key in the signed part.
- **No forward secrecy, no post-compromise security.** The RSA key is static. Its theft opens the past and the future. [Compare with Signal](../07-encryption.md#compared-with-signal).
- **No protection against replay.** The context has no counter. The server can deliver the same envelope twice in the same group.
- **Signatures give non-repudiation**, not the deniability of Signal: a member can prove to a third person what somebody wrote.
- **The length is visible.** GCM is a stream mode: the size of the ciphertext is the size of the text plus 16 bytes, without padding.

> [!CAUTION]
> The code comes from the server, at each visit. A malicious server sends another `seal`, and no primitive protects against that. See [Known limits](../06-security.md#known-limits).

### The order of the checks

`open()` unwraps the key, decrypts, then verifies the signature. An invalid signature does not hide the text: the function returns `verified: false`, and the interface shows "Signature not verified". The reason is the legitimate case where the author has made a new key since. A reaction, less important, is dropped.

### Verify

The four properties that Hertz relies on. Node.js has the same interface. Save this as `try-crypto.mjs`:

```js run
const bytes = (value) => new TextEncoder().encode(value);
const RSA = { name: "RSA-OAEP", modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" };
const refused = (name) => (error) => console.log(`${name}: ${error.name}`);
const { subtle } = crypto;

const bob = await subtle.generateKey(RSA, false, ["encrypt", "decrypt"]);
const key = await subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
const iv = crypto.getRandomValues(new Uint8Array(12));
const context = bytes("message:lab:ada");
const data = await subtle.encrypt({ name: "AES-GCM", iv, additionalData: context }, key, bytes("See you at eight"));
const wrapped = await subtle.encrypt("RSA-OAEP", bob.publicKey, await subtle.exportKey("raw", key));
console.log("ciphertext:", data.byteLength, "bytes, wrapped key:", wrapped.byteLength, "bytes");

// 1. The hybrid scheme opens.
const raw = await subtle.decrypt("RSA-OAEP", bob.privateKey, wrapped);
const same = await subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
console.log(new TextDecoder().decode(await subtle.decrypt({ name: "AES-GCM", iv, additionalData: context }, same, data)));

// 2. Another context, the same bytes: refused.
await subtle.decrypt({ name: "AES-GCM", iv, additionalData: bytes("message:family:ada") }, same, data).catch(refused("moved to another group"));

// 3. One bit changed: refused.
new Uint8Array(data)[0] ^= 1;
await subtle.decrypt({ name: "AES-GCM", iv, additionalData: context }, same, data).catch(refused("one bit changed"));

// 4. The private key cannot be exported.
await subtle.exportKey("pkcs8", bob.privateKey).catch(refused("export of the private key"));

// Why a nonce is never used twice under one key: the XOR of the ciphertexts is the XOR of the texts.
const [a, b] = await Promise.all(["attack at dawn", "defend at dusk"].map((text) => subtle.encrypt({ name: "AES-GCM", iv }, key, bytes(text))));
const known = bytes("attack at dawn");
console.log("nonce reused:", new TextDecoder().decode(new Uint8Array(b).slice(0, known.length).map((byte, i) => byte ^ new Uint8Array(a)[i] ^ known[i])));
```

The last line prints a text that was never decrypted.

### Details that matter

- `crypto.subtle` exists only in a **secure context**: HTTPS or `localhost`. Over HTTP it is `undefined`.
- Every failure of `decrypt` is the same `OperationError`, without a reason. This is on purpose: a detailed error is an oracle.
- AES-CBC and AES-CTR exist in the interface too, without authentication. Hertz does not use them.
- X25519 and Ed25519 are now available in the current browsers, with shorter keys. Moving to them needs a new version of the envelope, the field `v`.

Related: [Encryption](../07-encryption.md) · [Crypto libraries](11-crypto-libraries.md) · [IndexedDB](12-indexeddb.md) · [Security](../06-security.md)
