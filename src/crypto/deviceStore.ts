// IndexedDB of this browser: the private keys, which scripts can use but not
// read, and the last signal seen for every contact.
import type { Identity } from "./envelope";

const connect = () => new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open("hertz", 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore("identities");
    request.result.createObjectStore("signals");
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

async function run<T>(store: string, mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await connect();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(store, mode);
      const request = action(transaction.objectStore(store));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export const loadIdentity = (userId: string) => run<Identity | undefined>("identities", "readonly", (store) => store.get(userId));
export const saveIdentity = (userId: string, identity: Identity) => run("identities", "readwrite", (store) => store.put(identity, userId));
export const forgetIdentity = (userId: string) => run("identities", "readwrite", (store) => store.delete(userId));

export const knownSignal = (me: string, other: string) => run<string | undefined>("signals", "readonly", (store) => store.get(`${me}:${other}`));
export const trustSignal = (me: string, other: string, signal: string) => run("signals", "readwrite", (store) => store.put(signal, `${me}:${other}`));
