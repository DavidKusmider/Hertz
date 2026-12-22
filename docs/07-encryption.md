---
title: Encryption
date: 2026-12-22
tags: [hertz, security, cryptography]
aliases: [End-to-end encryption, Life of a message]
---

![Encryption](assets/banners/07-encryption.svg)

# Encryption

Everything on this page happens **in the browser**, in the three files of `src/crypto/`.

| File | Job |
|---|---|
| `identity.ts` | Makes the keys and the 12 words, closes and opens the backup |
| `envelope.ts` | Closes and opens messages and files, draws the signal of a key |
| `deviceStore.ts` | Keeps the private keys in the browser |

Hertz invents no algorithm. It uses Web Crypto, the native code of the browser, and two small audited libraries.

## The keys of a person

![Two key pairs: the public keys go to the server, the private keys stay in the browser, and a copy closed with the 12 words is stored](assets/diagrams/identity.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
flowchart LR
    K["Two key pairs<br/>RSA-OAEP 3072 · ECDSA P-256"] -->|"public keys"| S[("Server<br/>users.public_key")]
    K -->|"private keys,<br/>not extractable"| I["IndexedDB<br/>of the browser"]
    K --> H["AES-256-GCM"]
    W["12 words<br/>128 random bits"] -->|HKDF| H
    H -->|"closed box"| B[("Server<br/>user_backup")]
```

</details>

1. The browser makes two key pairs: **RSA-OAEP 3072** to receive messages, **ECDSA P-256** to sign.
2. It draws 128 random bits, and writes them as 12 words (BIP-39).
3. HKDF turns the words into a key, which closes a copy of the private keys. The server keeps this box and cannot open it.
4. The private keys are stored in IndexedDB as keys that **cannot be exported**. A script can use them, but cannot read them.

> [!CAUTION]
> Nobody can bring back lost words. Without them and without a device that has the key, the old messages stay closed. The person can start again with a new key, and the friends are warned.

## Closing a message

![The text is closed with a new AES key, the key is closed once for each member with RSA, and the author signs](assets/diagrams/envelope.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
flowchart LR
    T["Text"] --> A["AES-256-GCM"]
    N["New random key"] --> A
    N --> R["RSA-OAEP<br/>once per member"]
    A --> G["ECDSA P-256<br/>signature"]
    A --> E["Envelope"]
    R --> E
    G --> E
```

</details>

`seal()` returns JSON. The sizes are before base64, which adds one third.

| Field | Size | Content |
|---|---|---|
| `v` | 1 | Version of the format. Anything but 3 is refused |
| `iv` | 12 bytes | Random nonce of AES-GCM |
| `data` | The text + 16 bytes | The encrypted body: text, answered message, file, "forwarded" |
| `keys` | 384 bytes for each member | The key of the message, closed for that person |
| `sig` | 64 bytes | Signature of the place, `iv` and `data` |

**The place** is `message:<group>:<author>`. It enters the encryption and the signature without being written in the envelope. So an envelope that is copied into another group, or given to another author, no longer opens.

A reaction uses the same format, with `reaction:<message>:<author>`.

## The life of a message

![Ada closes the message, the server stores it, socket.io passes it on, and Bob opens it](assets/diagrams/message-sequence.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
sequenceDiagram
    participant A as Ada’s browser
    participant S as Server
    participant D as PostgreSQL
    participant B as Bob’s browser
    A->>A: new AES key, close the text, sign
    A->>S: sendMessage(envelope)
    S->>S: session, format, 90 per minute
    S->>D: send_message() as Ada
    D->>D: is Ada a member?
    D-->>S: saved, with a number
    S-->>B: event "message": the envelope
    B->>B: check the signature, open the key, open the text
    B->>S: markRead()
```

</details>

What can go wrong when a message is opened:

| What the browser finds | What the person sees |
|---|---|
| No key for them in `keys`, or another private key | "This message was not encrypted for the key of this device." |
| The data was changed or moved | The same: AES-GCM refuses it |
| The signature does not match the key of the author | The text, with "Signature not verified" |

## Files and voice messages

1. The browser makes another AES-256 key, and closes the file with it.
2. It sends the closed bytes to `/api/files`.
3. The key, the nonce, the name, the type and the size go **inside the encrypted message**.

The server therefore stores bytes without a name or a type.

## Signals: is it really her key?

The server gives the public keys, so it could lie. For this reason each key is drawn as a **signal**: the SHA-256 of the public key, as a wave and as a code of four groups of four signs.
Two friends compare it in person or on a call. When a key changes, the conversation shows a warning with the new code.

## Another device

1. Sign in, on the new device.
2. "This browser does not have your key yet. Enter your 12 words to read your messages here."
3. The browser downloads the closed box, opens it with the words, and stores the keys. The whole history can be read.

## Compared with Signal

| | Hertz | Signal |
|---|---|---|
| Encrypted from device to device | Yes | Yes |
| Key of a message | New and random, closed with RSA | From the Double Ratchet |
| Forward secrecy | **No** | Yes |
| New device | 12 words, whole history | Linked device or backup |
| Checked by experts | **No** | Yes |

The page `/security/signal` of the site shows the difference with working examples.

## Known limits

> [!CAUTION]
> - **No forward secrecy.** The RSA key does not change. Somebody who gets it can open every message closed for it.
> - **Trust at the first contact.** The server could give a false key to somebody new. Only comparing the signals shows it.
> - **The list of keys is not signed.** The server could remove the copy of one member. It cannot add a reader.
> - **Order and repetition.** The server could hold back a message, or show an envelope twice in the same group.
> - **Metadata.** See [what the server can read](05-data-model.md#what-the-server-can-read).
> - **Quantum computers.** A large one would break RSA and ECDSA. Recorded messages could then be opened.
> - **The page comes from the server.** See [Security](06-security.md#known-limits).

Related: [Security](06-security.md) · [Data model](05-data-model.md) · [Features](02-features.md) · [Architecture](03-architecture.md)
