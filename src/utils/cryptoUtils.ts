// Hybrid encryption with the Web Crypto API (same code in Node and browsers):
// the text is encrypted once with a fresh AES-256-GCM key, and that key is
// encrypted with the RSA-OAEP (SHA-256) public key of every member.

export interface EncryptedMessage {
  v: 2;
  iv: string;
  data: string;
  keys: Record<string, string>;
}

/** Ties a message to its author and conversation: it cannot be moved. */
export interface MessageContext {
  groupId: string;
  authorId: string;
}

const rsa = { name: "RSA-OAEP", hash: "SHA-256" };

const toBase64 = (buffer: ArrayBuffer | Uint8Array) =>
  btoa(Array.from(new Uint8Array(buffer), (byte) => String.fromCharCode(byte)).join(""));
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
const fromPem = (pem: string) => fromBase64(pem.replace(/-----[^-]+-----|\s/g, ""));
const contextBytes = ({ groupId, authorId }: MessageContext) => new TextEncoder().encode(`${groupId}:${authorId}`);

export async function encryptMessage(
  text: string,
  members: { id: string; publicKey: string }[],
  context: MessageContext
): Promise<EncryptedMessage> {
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const rawKey = await crypto.subtle.exportKey("raw", key);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: contextBytes(context) },
    key,
    new TextEncoder().encode(text)
  );

  const keys = await Promise.all(
    members.map(async ({ id, publicKey }) => {
      const memberKey = await crypto.subtle.importKey("spki", fromPem(publicKey), rsa, false, ["encrypt"]);
      return [id, toBase64(await crypto.subtle.encrypt(rsa, memberKey, rawKey))] as const;
    })
  );
  return { v: 2, iv: toBase64(iv), data: toBase64(data), keys: Object.fromEntries(keys) };
}

/** Throws when the message was not encrypted for this key, or was changed. */
export async function decryptMessage(
  message: EncryptedMessage,
  userId: string,
  privateKey: string,
  context: MessageContext
): Promise<string> {
  const memberKey = await crypto.subtle.importKey("pkcs8", fromPem(privateKey), rsa, false, ["decrypt"]);
  const rawKey = await crypto.subtle.decrypt(rsa, memberKey, fromBase64(message.keys[userId]));
  const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["decrypt"]);
  const text = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(message.iv), additionalData: contextBytes(context) },
    key,
    fromBase64(message.data)
  );
  return new TextDecoder().decode(text);
}
