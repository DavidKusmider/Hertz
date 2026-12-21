// Everything here runs in the browser. The server only stores the results.
//
// Text:  one fresh AES-256-GCM key per message, encrypted for every member
//        with RSA-OAEP (3072 bits, SHA-256).
// Proof: the author signs the encrypted text with ECDSA P-256.
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";

export interface Identity {
  /** "v3.<encryption key>.<signing key>", both in base64. */
  publicKey: string;
  /** These two never leave this browser: they cannot be exported. */
  decryptKey: CryptoKey;
  signKey: CryptoKey;
}
export interface Envelope { v: 3; iv: string; data: string; keys: Record<string, string>; sig: string }
export interface Recipient { id: string; publicKey: string }

const RSA = { name: "RSA-OAEP", hash: "SHA-256" };
const EC = { name: "ECDSA", namedCurve: "P-256" };
const ECDSA = { name: "ECDSA", hash: "SHA-256" };

type Bytes = Uint8Array<ArrayBuffer>;
export const toBase64 = (buffer: ArrayBuffer | Uint8Array) => {
  let text = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...Array.from(bytes.subarray(i, i + 8192)));
  return btoa(text);
};
export const fromBase64 = (text: string): Bytes => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
export const encode = (text: string) => new TextEncoder().encode(text) as Bytes;
const randomIv = () => crypto.getRandomValues(new Uint8Array(12)) as Bytes;

/** SHA-256 of a public key: what people compare, and what draws their wave. */
export const signalOf = (publicKey: string | null | undefined) =>
  publicKey ? bytesToHex(sha256(utf8ToBytes(publicKey))) : null;

/** What a message belongs to: it cannot be moved or given to another author. */
export const messageContext = (groupId: string, authorId: string) => `message:${groupId}:${authorId}`;
export const reactionContext = (messageId: number, authorId: string) => `reaction:${messageId}:${authorId}`;

const cache = new Map<string, Promise<CryptoKey>>();
const once = (id: string, load: () => Promise<CryptoKey>) => {
  if (!cache.has(id)) cache.set(id, load());
  return cache.get(id)!;
};
const encryptionKey = (publicKey: string) =>
  once(`e${publicKey}`, () => crypto.subtle.importKey("spki", fromBase64(publicKey.split(".")[1]), RSA, false, ["encrypt"]));
const verifyKey = (publicKey: string) =>
  once(`s${publicKey}`, () => crypto.subtle.importKey("spki", fromBase64(publicKey.split(".")[2]), EC, false, ["verify"]));

const signedPart = (context: string, envelope: Pick<Envelope, "iv" | "data">) => encode(`${context}|${envelope.iv}|${envelope.data}`);

export async function seal(text: string, recipients: Recipient[], identity: Identity, context: string): Promise<string> {
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const rawKey = await crypto.subtle.exportKey("raw", key);
  const iv = randomIv();
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: encode(context) }, key, encode(text));
  const keys = await Promise.all(recipients.map(async ({ id, publicKey }) =>
    [id, toBase64(await crypto.subtle.encrypt(RSA, await encryptionKey(publicKey), rawKey))] as const));
  const part = { iv: toBase64(iv), data: toBase64(data) };
  const sig = toBase64(await crypto.subtle.sign(ECDSA, identity.signKey, signedPart(context, part)));
  return JSON.stringify({ v: 3, ...part, keys: Object.fromEntries(keys), sig } satisfies Envelope);
}

/** Throws when it was not encrypted for this key, or was changed on the way. */
export async function open(content: string, userId: string, identity: Identity, context: string, authorKey?: string | null) {
  const envelope: Envelope = JSON.parse(content);
  if (envelope.v !== 3) throw new Error("older format");
  const rawKey = await crypto.subtle.decrypt(RSA, identity.decryptKey, fromBase64(envelope.keys[userId]));
  const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["decrypt"]);
  const data = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(envelope.iv), additionalData: encode(context) }, key, fromBase64(envelope.data));
  const verified = !!authorKey && await crypto.subtle.verify(
    ECDSA, await verifyKey(authorKey), fromBase64(envelope.sig), signedPart(context, envelope));
  return { text: new TextDecoder().decode(data), verified };
}

// Files have their own key, which travels inside the encrypted message.
export async function sealFile(bytes: ArrayBuffer) {
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const iv = randomIv();
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytes);
  return { data, key: toBase64(await crypto.subtle.exportKey("raw", key)), iv: toBase64(iv) };
}
export async function openFile(data: ArrayBuffer, key: string, iv: string) {
  const fileKey = await crypto.subtle.importKey("raw", fromBase64(key), "AES-GCM", false, ["decrypt"]);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(iv) }, fileKey, data);
}
