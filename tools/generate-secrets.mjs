// Prints fresh values for the Docker stack: node tools/generate-secrets.mjs >> .env
import { createHmac, randomBytes } from "node:crypto";

const secret = randomBytes(32).toString("hex");
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const now = Math.floor(Date.now() / 1000);
const payload = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({
  role: "anon",
  iss: "supabase",
  iat: now,
  exp: now + 10 * 365 * 24 * 3600,
})}`;

console.log(`
# Docker stack
POSTGRES_PASSWORD=${randomBytes(24).toString("hex")}
JWT_SECRET=${secret}
ANON_KEY=${payload}.${createHmac("sha256", secret).update(payload).digest("base64url")}`);
