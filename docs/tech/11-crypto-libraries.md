---
title: Crypto libraries
date: 2026-12-22
tags: [hertz, tech-stack, cryptography]
aliases: [noble, scure, BIP-39, Argon2id, bcryptjs, node:crypto, HMAC, TOTP]
---

![Crypto libraries](../assets/banners/tech/crypto-libraries.svg)

# Crypto libraries

[Web Crypto](10-web-crypto.md) does the heavy work in the browser. Three small packages and the module `node:crypto` do the rest: the 12 words, the passwords, the two-factor codes and the keys of the server.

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

| | Fast hash, SHA-256 | Slow hash, Argon2id |
|---|---|---|
| Time for one try | One or two microseconds | About 100 ms, and 64 MB of memory |
| Good for | A long random token | A password chosen by a person |

**One secret gives several keys.** `APP_SECRET` is never used directly. It is mixed with the name of each use, so one key does not reveal another. From `src/server/core/secrets.ts`:

```ts
return createHmac("sha256", secret).update(use).digest();
```

**A two-factor code can be used once.** It changes every 30 seconds, and Hertz refuses one that was already accepted.

## More technical

[Web Crypto](10-web-crypto.md) covers the messages. The rest needs a password hash, a key that a person can write down, a synchronous hash, and the keys of the server.

| Tool | Runs in | Used for |
|---|---|---|
| `@scure/bip39` 2.5 | Browser | 128 bits of entropy as 12 words, with a checksum |
| `@noble/hashes` 2.5 | Browser | SHA-256 without a promise. No dependency |
| `node:crypto` | Server | Argon2id, HMAC-SHA-256, AES-256-GCM, random bytes, constant-time comparison |
| `bcryptjs` 3.0 | Server | Verification of the hashes of the first versions only |

### From the bits to the words

From `src/crypto/identity.ts`:

```ts
export const newPhrase = (entropy: Uint8Array = crypto.getRandomValues(new Uint8Array(16))) => entropyToMnemonic(entropy, wordlist);
```

- The checksum has 4 bits, so one wrong phrase in 16 is accepted by `validateMnemonic`. The real check is the tag of AES-GCM, when the backup opens.
- Hertz uses the **encoding** of BIP-39, not its derivation. The standard makes a seed with PBKDF2 and 2048 rounds. Here the words are decoded back to the 128 bits, which go into HKDF.
- **Why HKDF and not Argon2id?** The input is uniform, not chosen by a person. A slow hash compensates for a small space. At 2^128, it adds nothing. The backup can therefore sit on the server: an offline attack has to search 128 bits.
- The salt is the identifier of the person, so one computation cannot be tested against several backups.

### Argon2id

A password has a small space, often below 2^40. The cost of each guess is the only defence after a leak. From `src/server/core/passwords.ts`:

```ts
// RFC 9106, second recommended choice: 64 MB of memory for each attempt.
const COST = { memory: 65_536, passes: 3, parallelism: 4 };
```

| Property | Detail |
|---|---|
| Memory | 64 MiB for each guess. A graphics card is limited by its memory and its bandwidth, not by its number of cores |
| Variant `id` | The first half pass reads memory in an order that does not depend on the password (as Argon2i, against side channels), the rest does (as Argon2d, against time-memory trade-offs) |
| Salt | 16 random bytes for each account. Equal passwords have different hashes |
| Format | `$argon2id$v=19$m=65536,t=3,p=4$salt$hash`. The parameters travel with the hash, so they can be raised later |
| Migration | `isOld` is true for a bcrypt hash or lower parameters. The next successful sign-in writes a new hash |

There is no *pepper*: a key of the server mixed in the hash. With one, a leak of the database alone would give nothing to attack. This is a possible improvement.

An unknown address runs the same calculation, so the time does not tell who has an account:

```ts
await hashPassword(password); // as long as a real check: the time must not tell who has an account
```

> [!NOTE]
> bcrypt ignores everything after 72 bytes. This matters for the old hashes only.

### Why a token has a fast hash

| | Password | Session token, link of an email |
|---|---|---|
| Entropy | Low, unknown | 256 bits |
| Storage | Argon2id with a salt | SHA-256, without a salt |
| Reason | The guess must be expensive | A guess is impossible, and the hash is computed at **every request** |

A salt would also prevent the search by index: `where s.token_hash = $1` needs a deterministic value. The index lookup is not constant-time, but it compares hashes, which the visitor cannot steer towards a prefix.

### One secret, several keys

From `src/server/core/secrets.ts`:

```ts
return createHmac("sha256", secret).update(use).digest();
```

This is a derivation with **domain separation**: HMAC is a pseudo-random function, so the key of `seal` says nothing about another one, nor about `APP_SECRET`. `seal()` then uses AES-256-GCM with a random nonce for the TOTP secrets, the only values that the server must read again.

> [!CAUTION]
> There is no rotation. All sealed values depend on the current `APP_SECRET`, and changing it breaks every second factor and the password of the role `hertz_app`. The prefix `v1.` of a sealed value leaves room for a second key.

### TOTP

`src/server/core/totp.ts` implements RFC 6238 in 31 lines: HMAC-SHA-1 of the time step, dynamic truncation, 6 digits. SHA-1 is broken for collisions, not as an HMAC, and it is the only algorithm that every authenticator application supports.

- The window is ±1 step: three codes are valid at any moment, a chance of 3 in a million for a guess. The limit is 8 tries in 15 minutes.
- The last accepted step is stored. The same code is refused twice, even inside its window.
- TOTP is not resistant to phishing: a false site can relay the code. WebAuthn would be.

### Leaked passwords

Optional, `CHECK_LEAKED_PASSWORDS=true`. The server sends the first 5 hexadecimal characters of the SHA-1, 20 bits, and receives every known suffix. `add-padding` hides the number of results in the size of the answer. The service learns the prefix, never the password. When it does not answer, the sign-up continues: this check *fails open*, on purpose.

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
console.log(derive("seal").toString("hex").slice(0, 16), derive("demo").toString("hex").slice(0, 16), timingSafeEqual(derive("seal"), derive("seal")));
```

### Details that matter

- **`timingSafeEqual`** throws when the lengths differ. Compare the lengths first: a length is not a secret here.
- **`Math.random()`** is xorshift128+ in V8. A few outputs give the state, and every value that follows. It appears in Hertz only where nothing depends on it.
- **Supply chain.** `@noble` and `@scure` have the same author, published audits, and no other dependency. The versions are fixed by hash in `package-lock.json`.

Related: [Web Crypto](10-web-crypto.md) · [Encryption](../07-encryption.md) · [Security](../06-security.md) · [Configuration](../12-configuration.md#one-secret-several-keys)
