// The key pair of a person, made in the browser, and its backup.
import { entropyToMnemonic, mnemonicToEntropy, validateMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";
import { encode, fromBase64, toBase64, type Identity } from "./envelope.ts";

const RSA = { name: "RSA-OAEP", modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" };
const EC = { name: "ECDSA", namedCurve: "P-256" };

/** Twelve common words that hold 128 random bits. */
export const newPhrase = (entropy: Uint8Array = crypto.getRandomValues(new Uint8Array(16))) => entropyToMnemonic(entropy, wordlist);
export const cleanPhrase = (phrase: string) => phrase.trim().toLowerCase().split(/\s+/).join(" ");
export const isPhrase = (phrase: string) => validateMnemonic(cleanPhrase(phrase), wordlist);

/** The words are already random, so HKDF is enough: there is nothing to guess. */
async function backupKey(phrase: string, userId: string) {
  const secret = await crypto.subtle.importKey("raw", new Uint8Array(mnemonicToEntropy(cleanPhrase(phrase), wordlist)), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: encode(userId), info: encode("hertz key backup") },
    secret, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

const loadPrivate = async (rsa: BufferSource, ec: BufferSource) => ({
  decryptKey: await crypto.subtle.importKey("pkcs8", rsa, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["decrypt"]),
  signKey: await crypto.subtle.importKey("pkcs8", ec, EC, false, ["sign"]),
});

export async function createIdentity(userId: string, phrase: string): Promise<{ identity: Identity; backup: string }> {
  const [rsa, ec] = await Promise.all([
    crypto.subtle.generateKey(RSA, true, ["encrypt", "decrypt"]),
    crypto.subtle.generateKey(EC, true, ["sign", "verify"]),
  ]);
  const [rsaPrivate, ecPrivate, rsaPublic, ecPublic] = await Promise.all([
    crypto.subtle.exportKey("pkcs8", rsa.privateKey), crypto.subtle.exportKey("pkcs8", ec.privateKey),
    crypto.subtle.exportKey("spki", rsa.publicKey), crypto.subtle.exportKey("spki", ec.publicKey),
  ]);
  const publicKey = `v3.${toBase64(rsaPublic)}.${toBase64(ecPublic)}`;

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await backupKey(phrase, userId),
    encode(JSON.stringify({ publicKey, rsa: toBase64(rsaPrivate), ec: toBase64(ecPrivate) })));
  return {
    identity: { publicKey, ...(await loadPrivate(rsaPrivate, ecPrivate)) },
    backup: JSON.stringify({ v: 1, iv: toBase64(iv), data: toBase64(data) }),
  };
}

/** Throws when the words are not the right ones. */
export async function restoreIdentity(userId: string, phrase: string, backup: string): Promise<Identity> {
  const { iv, data } = JSON.parse(backup);
  const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(iv) }, await backupKey(phrase, userId), fromBase64(data));
  const { publicKey, rsa, ec } = JSON.parse(new TextDecoder().decode(clear));
  return { publicKey, ...(await loadPrivate(fromBase64(rsa), fromBase64(ec))) };
}
