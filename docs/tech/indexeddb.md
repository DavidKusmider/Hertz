---
title: IndexedDB
date: 2026-12-22
tags: [hertz, tech-stack, browser, storage]
---

![IndexedDB](../assets/banners/tech/indexeddb.svg)

# IndexedDB

[IndexedDB](https://developer.mozilla.org/docs/Web/API/IndexedDB_API) is a small database inside the browser. Each site has its own, and no other site can read it.

## Why not localStorage or a cookie

| | Cookie | localStorage | IndexedDB |
|---|---|---|---|
| Can hold | 4 kB of text | 5 MB of text | Objects, files, **keys** |
| Sent to the server | At each request | Never | Never |
| Keeps a `CryptoKey` that cannot be read | No | No | **Yes** |

The last line decides. A private key in `localStorage` would be a text that any script can copy.

## The idea

![Open the database, start a transaction on one store, ask, and wait until it is complete](../assets/diagrams/tech/indexeddb.svg)

The same steps in Mermaid:

```mermaid
flowchart LR
    A["open('hertz', 1)"] --> B["transaction<br/>on one store"] --> C["get, put, delete"] --> D["complete"]
    A -.->|"first visit"| E["onupgradeneeded<br/>creates the stores"]
```

## In Hertz

The database `hertz` has two stores:

| Store | Key | Value |
|---|---|---|
| `identities` | The person | The public key, and the two private keys |
| `signals` | `<me>:<other>` | The last signal seen, to notice a key that changes |

IndexedDB is old, and works with events. One function turns it into promises. From `src/crypto/deviceStore.ts`:

```ts
const transaction = db.transaction(store, mode);
const request = action(transaction.objectStore(store));
transaction.oncomplete = () => resolve(request.result);
transaction.onerror = transaction.onabort = () => reject(transaction.error);
```

The rest is then one line for each use:

```ts
export const loadIdentity = (userId: string) => run<Identity | undefined>("identities", "readonly", (store) => store.get(userId));
```

> [!NOTE]
> `resolve` waits for `transaction.oncomplete`, and not for the request. Before that moment, the data may still not be written.

## Look at it yourself

Open the developer tools, **Application** (**Storage** in Firefox), **IndexedDB**, then `hertz`. The private keys appear as `CryptoKey`, with `extractable: false`, and without their content.

Then paste this in the console of any page:

```js
const request = indexedDB.open("try", 1);
request.onupgradeneeded = () => request.result.createObjectStore("notes");
request.onsuccess = () => {
  const store = request.result.transaction("notes", "readwrite").objectStore("notes");
  store.put("kept after a reload", "one");
  store.get("one").onsuccess = (event) => console.log(event.target.result);
};
```

## Traps

- **The person can erase it**: "clear the data of this site" removes the keys. The 12 words bring them back.
- **A private window** forgets everything when it closes.
- **To change the stores, increase the version**, here `1`. Without that, `onupgradeneeded` does not run.

Related: [Web Crypto](web-crypto.md) · [Encryption](../07-encryption.md#the-keys-of-a-person)
