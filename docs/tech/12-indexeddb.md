---
title: IndexedDB
date: 2026-12-22
tags: [hertz, tech-stack, browser, storage]
aliases: [Browser storage, Key storage]
---

![IndexedDB](../assets/banners/tech/indexeddb.svg)

# IndexedDB

[IndexedDB](https://developer.mozilla.org/docs/Web/API/IndexedDB_API) is a small database inside the browser. Hertz uses it to keep your private keys on your device: they are never sent to the server.

## A transaction

![Open the database, open a transaction on one store, make the request, and wait for complete](../assets/diagrams/tech/indexeddb.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
flowchart LR
    A["open('hertz', 1)"] --> B["transaction<br/>readonly or readwrite"] --> C["get, put, delete"] --> D["complete"]
    A -.->|"version is higher"| E["onupgradeneeded<br/>creates the stores"]
    C -.->|"error, quota"| F["abort: nothing is written"]
```

</details>

As in a larger database, every change is a **transaction**: it succeeds completely, or nothing is written. Hertz waits for `complete` before it says that a key is saved.

Why not a cookie or `localStorage`? A cookie goes to the server at each request, and `localStorage` only holds text. IndexedDB can hold a key **as an object that the page can use but not read**: see [Web Crypto](10-web-crypto.md).

## In Hertz

Two small tables, in `src/crypto/deviceStore.ts`:

- `identities`: your keys, for each account of this browser;
- `signals`: the last signal seen for each friend. If the key of a friend changes, Hertz warns you.

| Who | Can they take your keys? |
|---|---|
| Another website | No |
| The server of Hertz | No, unless it sends a modified page |
| Malware on your computer, or a stolen disk without encryption | **Yes** |

The last line is important: the browser does not encrypt this database. Encrypt your disk, and lock your session. If the browser loses its data, the 12 words bring the keys back.

## More technical

[IndexedDB](https://developer.mozilla.org/docs/Web/API/IndexedDB_API) is the transactional object store of the browser, isolated by origin. Hertz needs it for one reason: it is the only storage that accepts a `CryptoKey` **without converting it to bytes**, through the *structured clone* algorithm.

### When a write is certain

From `src/crypto/deviceStore.ts`:

```ts
const transaction = db.transaction(store, mode);
const request = action(transaction.objectStore(store));
transaction.oncomplete = () => resolve(request.result);
transaction.onerror = transaction.onabort = () => reject(transaction.error);
```

The promise waits for `transaction.oncomplete`, not for `request.onsuccess`. A request can succeed in a transaction that then aborts, for a full disk for example. For a private key, the difference is a lost history.

### The choice

| | Cookie | `localStorage` | IndexedDB |
|---|---|---|---|
| Stores | Text, 4 kB | Text, about 5 MB | Objects, `Blob`, `CryptoKey` |
| Sent to the server | At each request | Never | Never |
| Hidden from scripts | Yes, with `HttpOnly` | No | No, but a non-extractable key stays opaque |
| Interface | – | Synchronous | Asynchronous, with transactions |

The two secrets of a person are therefore in two places. The **session** is in an `HttpOnly` cookie: a script cannot read it, and the browser sends it. The **private keys** are in IndexedDB: a script can use them, and the browser never sends them.

### The two stores

| Store | Key | Value |
|---|---|---|
| `identities` | Identifier of the person | `publicKey`, `decryptKey`, `signKey` |
| `signals` | `<me>:<other>` | The last fingerprint seen for this contact |

`signals` is a *trust on first use* list, as `known_hosts` for SSH. The server distributes the public keys and could replace one. The browser compares with its own memory and shows a warning. This only detects a **change**: a false key given at the first contact is found by comparing the signals out of band.

### At rest

> [!CAUTION]
> `extractable: false` is a rule of the JavaScript interface, **not an encryption on the disk**. Chromium writes the key material in clear in the LevelDB folder of the profile. This was checked for this page: a P-256 key was stored as non-extractable, the browser was closed, and its 32 private bytes were found with a binary search in `Default/IndexedDB/https_localhost_….indexeddb.leveldb/`.

| Who | Can take the keys |
|---|---|
| Another site | No: another origin |
| A script injected in Hertz | Can use them, cannot copy them |
| A browser extension with access to the page | Can use them |
| Another account of the computer | Not without reading your home folder |
| Malware that runs as you, a stolen disk without encryption | **Yes** |

The defence is outside of the application: full-disk encryption (LUKS, BitLocker, FileVault) and a session that locks. A passphrase asked at each opening would close this gap, at the price of convenience.

### Life of the data

- **Eviction.** By default the storage is *best effort*: the browser may delete a whole origin when the disk is full. `navigator.storage.persist()` asks for more. Hertz does not call it.
- **Safari** deletes what scripts have written after 7 days of use of the browser without a visit to the site.
- **Private window**: deleted at the end.
- **Logout** keeps the keys, unless the person asks to remove them.

In every case, the [12 words](11-crypto-libraries.md#the-12-words) restore the identity.

### Verify

In the developer tools, **Application** (**Storage** in Firefox), **IndexedDB**, `hertz`. Then, in the console of Hertz:

```js
const request = indexedDB.open("hertz");
request.onsuccess = () => {
  request.result.transaction("identities").objectStore("identities").getAll().onsuccess = async ({ target }) => {
    const [{ decryptKey }] = target.result;
    console.log(decryptKey.extractable, decryptKey.usages); // false, ["decrypt"]
    await crypto.subtle.exportKey("pkcs8", decryptKey).catch((error) => console.log(error.name)); // InvalidAccessError
  };
};
```

This is also exactly what an injected script could do. It explains the strict [Content Security Policy](05-nextjs.md#before-every-page).

### Details that matter

- **A transaction closes itself** as soon as the event loop turns without a request in it. An `await` on something else inside a transaction ends it.
- **A new store needs a higher version**, here `1`. `onupgradeneeded` is the only place where the structure can change, and another open tab can block it.

Related: [Web Crypto](10-web-crypto.md#a-handle-not-the-bytes) · [Encryption](../07-encryption.md#the-keys-of-a-person) · [Security](../06-security.md)
