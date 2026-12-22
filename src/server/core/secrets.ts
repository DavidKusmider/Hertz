// What Hertz computes itself comes from one value, APP_SECRET.
import { createHmac } from "node:crypto";

export function derive(use: string): Buffer {
  const secret = process.env.APP_SECRET;
  if (!secret || secret.length < 32) throw new Error("APP_SECRET is missing or too short: node tools/generate-secrets.mjs >> .env");
  return createHmac("sha256", secret).update(use).digest();
}
