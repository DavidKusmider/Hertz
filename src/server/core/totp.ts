// The codes of authenticator apps (RFC 6238): 6 digits, a new one every 30 seconds.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function newSecret(): string {
  let bits = "";
  for (const byte of randomBytes(20)) bits += byte.toString(2).padStart(8, "0");
  return bits.match(/.{5}/g)!.map((part) => LETTERS[parseInt(part, 2)]).join("");
}
function decode(secret: string): Buffer {
  let bits = "";
  for (const letter of secret.replace(/=+$/, "")) bits += LETTERS.indexOf(letter).toString(2).padStart(5, "0");
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((part) => parseInt(part, 2)));
}
export const secretAddress = (secret: string, email: string) =>
  `otpauth://totp/Hertz:${encodeURIComponent(email)}?secret=${secret}&issuer=Hertz`;

export function codeAt(secret: string, step: number): string {
  const moment = Buffer.alloc(8);
  moment.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", decode(secret)).update(moment).digest();
  const at = mac[19] & 15;
  return String((mac.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
/** The step this code belongs to: now, or one before or after for a clock that is off. */
export function stepOf(secret: string, code: string, now = Date.now()): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const current = Math.floor(now / 30_000);
  return [current, current - 1, current + 1].find((step) => timingSafeEqual(Buffer.from(codeAt(secret, step)), Buffer.from(code))) ?? null;
}
