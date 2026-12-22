---
title: Crypto libraries
date: 2026-12-22
tags: [hertz, tech-stack, cryptography]
aliases: [noble, scure, BIP-39, Argon2id, bcryptjs, node:crypto]
---

![Crypto libraries](../assets/banners/tech/crypto-libraries.svg)

# Crypto libraries

[Web Crypto](web-crypto.md) does the heavy work in the browser. Three small packages and `node:crypto` do the rest.

| Tool | Runs in | Job |
|---|---|---|
| `@scure/bip39` 2.5 | Browser | The 12 words |
| `@noble/hashes` 2.5 | Browser | SHA-256 of a public key, at once |
| `node:crypto` | Server | Argon2id, HMAC, AES-256-GCM, random numbers |
| `bcryptjs` 3.0 | Server | Reads the passwords of the first versions |

## @scure/bip39: a key made of words

![128 random bits, a checksum of 4 bits, 12 parts of 11 bits, 12 words](../assets/diagrams/tech/crypto-libraries.svg)

The same steps in Mermaid:

```mermaid
flowchart LR
    A["128 random bits"] --> B["+ 4 bits<br/>checksum"] --> C["12 × 11 bits"] --> D["12 words<br/>of a list of 2048"]
```

128 bits are impossible to guess, and hard to copy by hand. Words are easy to write down, and the checksum finds most mistakes. From `src/crypto/identity.ts`:

```ts
export const newPhrase = (entropy: Uint8Array = crypto.getRandomValues(new Uint8Array(16))) => entropyToMnemonic(entropy, wordlist);
```

Try it:

```js run
import { entropyToMnemonic, validateMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";

const words = entropyToMnemonic(crypto.getRandomValues(new Uint8Array(16)), wordlist);
console.log(words);
console.log("Valid:", validateMnemonic(words, wordlist));
console.log("Three words are not:", validateMnemonic("noise signal wave", wordlist));
```

## @noble/hashes: at once, without waiting

Web Crypto can also compute SHA-256, but only with `await`. The wave of a person is drawn while the component renders, so the result is needed **now**. From `src/crypto/envelope.ts`:

```ts
publicKey ? bytesToHex(sha256(utf8ToBytes(publicKey))) : null;
```

## Argon2id: a slow hash, on purpose

A password must never be stored. The server keeps a **hash**: easy to compute from the password, impossible to turn back. Argon2id also needs 64 MB of memory for each attempt, so a graphics card cannot try millions at once. From `src/server/core/passwords.ts`:

```ts
// RFC 9106, second recommended choice: 64 MB of memory for each attempt.
const COST = { memory: 65_536, passes: 3, parallelism: 4 };
```

| | SHA-256 | Argon2id |
|---|---|---|
| Made to be | Fast | Slow, and hungry |
| Good for | A random token of 256 bits | A password chosen by a person |
| In Hertz | Session tokens, links of the emails | Passwords |

Measure the difference:

```js run
import { argon2Sync, createHash, randomBytes } from "node:crypto";

const time = (name, work) => {
  const start = performance.now();
  work();
  console.log(`${name}: ${(performance.now() - start).toFixed(2)} ms`);
};
time("SHA-256 ", () => createHash("sha256").update("a password").digest());
time("Argon2id", () => argon2Sync("argon2id", { message: "a password", nonce: randomBytes(16), memory: 65536, passes: 3, parallelism: 4, tagLength: 32 }));
```

## One secret, several keys

From `src/server/core/secrets.ts`:

```ts
return createHmac("sha256", secret).update(use).digest();
```

HMAC mixes `APP_SECRET` with the name of a use, such as `seal`. Each use gets its own key, and one does not help to find another. See [Configuration](../12-configuration.md#one-secret-several-keys).

## Traps

- **Compare secrets with `timingSafeEqual`**. The operator `===` stops at the first difference, and the time tells how much was right.
- **`Math.random()` is not random enough** for a secret. Hertz only uses `randomBytes` and `crypto.getRandomValues`.
- **Do not write an algorithm yourself.** The authors of these packages publish audits.

Related: [Web Crypto](web-crypto.md) · [Encryption](../07-encryption.md) · [Security](../06-security.md) · [Node.js](nodejs.md)
