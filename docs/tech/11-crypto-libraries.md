---
title: Crypto libraries
date: 2026-12-22
tags: [hertz, tech-stack, cryptography]
aliases: [noble, scure, BIP-39, Argon2id, bcrypt, node:crypto, HMAC, TOTP]
---

![Crypto libraries](../assets/banners/tech/crypto-libraries.svg)

# Crypto libraries

[Web Crypto](10-web-crypto.md) does the heavy work in the browser. Two small packages and the module `node:crypto` do the rest: the 12 words and the keys of the server. [Supabase](09-supabase.md) takes care of the passwords and of the two-factor codes.

## The 12 words

![128 random bits, a checksum of 4 bits, 12 indexes of 11 bits, 12 words](../assets/diagrams/tech/crypto-libraries.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
flowchart LR
    A["128 random bits<br/>getRandomValues"] --> B["+ 4 bits<br/>start of SHA-256"] --> C["12 × 11 bits"] --> D["12 words<br/>of a list of 2048"]
    A --> E["HKDF-SHA-256<br/>salt: user id"] --> F["AES-256-GCM<br/>closes the backup"]
```

</details>

The 12 words are a **random number written for humans**. The browser draws 128 bits, adds a small checksum, cuts the result in 12, and each part chooses a word in a public list of 2048.

They encrypt a copy of your private key, which the server keeps. On a new device, the words open this copy. The server never sees the words. Nobody can guess them: there are 2^128 possibilities.

## In Hertz

**A password needs a slow hash.** The server must not store a password, only a fingerprint that cannot be turned back. But people choose weak passwords, and an attacker who steals the fingerprints can try billions of them. So each try has to be expensive.

| | Fast hash, SHA-256 | Slow hash, bcrypt |
|---|---|---|
| Time for one try | One or two microseconds | About a tenth of a second |
| Good for | A long random token | A password chosen by a person |

**One secret gives several keys.** `APP_SECRET` is never used directly. It is mixed with the name of each use, so one key does not reveal another. From `src/server/core/secrets.ts`:

```ts
return createHmac("sha256", secret).update(use).digest();
```

**A two-factor code can be used once.** It changes every 30 seconds, and Hertz refuses one that was already accepted.

## More technical

[Web Crypto](10-web-crypto.md) covers the messages. The rest needs a key that a person can write down, a synchronous hash, and the keys of the server. [Supabase Auth](09-supabase.md) computes the password hashes and the TOTP codes.

| Tool | Runs in | Used for |
|---|---|---|
| `@scure/bip39` 2.5 | Browser | 128 bits of entropy as 12 words, with a checksum |
| `@noble/hashes` 2.5 | Browser | SHA-256 without a promise. No dependency |
| `node:crypto` | Server | HMAC-SHA-256, SHA-256, constant-time comparison |

### From the bits to the words

From `src/crypto/identity.ts`:

```ts
export const newPhrase = (entropy: Uint8Array = crypto.getRandomValues(new Uint8Array(16))) => entropyToMnemonic(entropy, wordlist);
```

- The checksum has 4 bits, so one wrong phrase in 16 is accepted by `validateMnemonic`. The real check is the tag of AES-GCM, when the backup opens.
- Hertz uses the **encoding** of BIP-39, not its derivation. The standard makes a seed with PBKDF2 and 2048 rounds. Here the words are decoded back to the 128 bits, which go into HKDF.
- **Why HKDF and not Argon2id?** The input is uniform, not chosen by a person. A slow hash compensates for a small space. At 2^128, it adds nothing. The backup can therefore sit on the server: an offline attack has to search 128 bits.
- The salt is the identifier of the person, so one computation cannot be tested against several backups.

### The hash of the passwords

A password has a small space, often below 2^40. The cost of each guess is the only defence after a leak. Supabase Auth uses **bcrypt**. The version of Hertz without Supabase uses **Argon2id**:

| | bcrypt, here | Argon2id, 64 MiB |
|---|---|---|
| Cost | CPU time, `2^cost` rounds | CPU time **and** memory |
| Against graphics cards and FPGAs | Weak: 4 KiB of state fits in a cache | Each guess needs its 64 MiB, so the bandwidth is the limit |
| Input | 72 bytes at most | No practical limit |
| Format | `$2a$cost$salt+hash` | `$argon2id$v=19$m,t,p$salt$hash` |

The choice is made by Supabase and cannot be changed in the project. Long passwords, and the check of leaked passwords in the settings, compensate for it.

### Why a token has a fast hash

| | Password | Random token |
|---|---|---|
| Entropy | Low, unknown | 256 bits |
| Storage | bcrypt with a salt | SHA-256, without a salt |
| Reason | The guess must be expensive | A guess is impossible, and the hash is computed at **every request** |

The access token of Supabase is another case: a **JWT**, signed and not stored. The signature proves who it is for, until it expires. So Hertz also asks the database whether its session still exists: see [Supabase](09-supabase.md#a-session-in-cookies).

### One secret, several keys

From `src/server/core/secrets.ts`:

```ts
return createHmac("sha256", secret).update(use).digest();
```

This is a derivation with **domain separation**: HMAC is a pseudo-random function, so the key of one use says nothing about another one, nor about `APP_SECRET`. Hertz derives the passwords and the words of the demo accounts this way.

> [!CAUTION]
> There is no rotation. Changing `APP_SECRET` changes the password of the role `hertz_app`: run `migrate` again. The sessions stay, because they belong to Supabase.

### TOTP

Supabase Auth implements RFC 6238: HMAC-SHA-1 of the time step, dynamic truncation, 6 digits. SHA-1 is broken for collisions, not as an HMAC. After the code, the session gets the level `aal2`, and `session_ok()` asks for it in every policy.

- `isNewCode` in `src/server/limits.ts` refuses a code that was already accepted: Supabase alone would take it twice in its window.
- TOTP is not resistant to phishing: a false site can relay the code. WebAuthn would be.

### Verify

```js run
import { createHash, createHmac, argon2Sync, randomBytes, timingSafeEqual } from "node:crypto";
import { entropyToMnemonic, mnemonicToEntropy, validateMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";

// The words are an encoding: the entropy comes back.
const entropy = crypto.getRandomValues(new Uint8Array(16));
const words = entropyToMnemonic(entropy, wordlist);
console.log(words, "→", Buffer.from(mnemonicToEntropy(words, wordlist)).equals(entropy));

// The checksum has 4 bits: about one random phrase in 16 passes.
let valid = 0;
for (let i = 0; i < 4000; i++) valid += validateMnemonic(Array.from(crypto.getRandomValues(new Uint16Array(12)), (n) => wordlist[n % 2048]).join(" "), wordlist);
console.log(`random phrases accepted: 1 in ${(4000 / valid).toFixed(1)}`);

// The price of one guess.
const time = (work, times = 1) => {
  const start = performance.now();
  for (let i = 0; i < times; i++) work();
  return (performance.now() - start) / times;
};
const fast = time(() => createHash("sha256").update("a password").digest(), 100_000);
const slow = time(() => argon2Sync("argon2id", { message: "a password", nonce: randomBytes(16), memory: 65536, passes: 3, parallelism: 4, tagLength: 32 }), 3);
console.log(`SHA-256 ${(fast * 1000).toFixed(2)} µs, Argon2id ${slow.toFixed(0)} ms: ${Math.round(slow / fast).toLocaleString("en")} times more`);

// Two uses, two keys without a relation.
const derive = (use) => createHmac("sha256", "a secret of the server").update(use).digest();
console.log(derive("demo:password:nova").toString("hex").slice(0, 16), derive("demo:words:nova").toString("hex").slice(0, 16), timingSafeEqual(derive("a"), derive("a")));
```

### Details that matter

- **`timingSafeEqual`** throws when the lengths differ. Compare the lengths first: a length is not a secret here.
- **`Math.random()`** is xorshift128+ in V8. A few outputs give the state, and every value that follows. It appears in Hertz only where nothing depends on it.
- **Supply chain.** `@noble` and `@scure` have the same author, published audits, and no other dependency. The versions are fixed by hash in `package-lock.json`.

Related: [Web Crypto](10-web-crypto.md) · [Encryption](../07-encryption.md) · [Security](../06-security.md) · [Configuration](../12-configuration.md#one-secret-several-keys)
