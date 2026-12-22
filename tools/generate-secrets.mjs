// Prints fresh values for .env
//   node tools/generate-secrets.mjs           for a project on supabase.com
//   node tools/generate-secrets.mjs --local   for Supabase on this computer
import { generateKeyPairSync, randomBytes, randomUUID, sign } from "node:crypto";

const secret = (bytes) => randomBytes(bytes).toString("hex");
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");

console.log(`
# Hertz
APP_SECRET=${secret(32)}`);

if (process.argv.includes("--local")) {
  // The sessions are signed with this key, like in a project on supabase.com.
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const about = { kid: randomUUID(), alg: "ES256", use: "sig" };
  const privateJwk = { ...privateKey.export({ format: "jwk" }), ...about, key_ops: ["sign", "verify"] };
  const publicJwk = { ...publicKey.export({ format: "jwk" }), ...about, key_ops: ["verify"] };
  // What the secret key stands for, between the services: every right, for ten years.
  const now = Math.floor(Date.now() / 1000);
  const text = `${encode({ alg: "ES256", typ: "JWT", kid: about.kid })}.${encode({ iss: "supabase", role: "service_role", iat: now, exp: now + 315_360_000 })}`;
  const token = `${text}.${sign("sha256", Buffer.from(text), { key: privateKey, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
  console.log(`
# Supabase on this computer
COMPOSE_PATH_SEPARATOR=:
COMPOSE_FILE=docker-compose.yml:docker-compose.local.yml
SUPABASE_URL=http://gateway:8000
SUPABASE_SECRET_KEY=sb_secret_${secret(20)}
SUPABASE_DB_HOST=db
SUPABASE_DB_PASSWORD=${secret(24)}
LOCAL_JWT_SECRET=${secret(32)}
LOCAL_JWT_KEYS='${JSON.stringify([privateJwk])}'
LOCAL_JWKS='${JSON.stringify({ keys: [publicJwk] })}'
LOCAL_SERVICE_TOKEN=${token}`);
}
