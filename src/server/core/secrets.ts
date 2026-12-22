// Everything secret comes from one value, APP_SECRET. Each use gets a key of its own.
// The files of this folder also run without Next.js: socket.js, tools/seed-demo.ts.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";

export function derive(use: string): Buffer {
  const secret = process.env.APP_SECRET;
  if (!secret || secret.length < 32) throw new Error("APP_SECRET is missing or too short: node tools/generate-secrets.mjs >> .env");
  return createHmac("sha256", secret).update(use).digest();
}

/** Given to one browser or one email. The database only keeps the hash. */
export const newToken = () => randomBytes(32).toString("base64url");
export const hashOf = (token: string) => createHash("sha256").update(token).digest();

const PREFIX = "v1.";
/** AES-256-GCM, for the few secrets that the server must read again. */
export function seal(text: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", derive("seal"), iv);
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return PREFIX + Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}
export function unseal(value: string): string {
  if (!value.startsWith(PREFIX)) return value; // kept by a version that did not encrypt it
  const all = Buffer.from(value.slice(PREFIX.length), "base64url");
  const decipher = createDecipheriv("aes-256-gcm", derive("seal"), all.subarray(0, 12));
  decipher.setAuthTag(all.subarray(12, 28));
  return Buffer.concat([decipher.update(all.subarray(28)), decipher.final()]).toString("utf8");
}
