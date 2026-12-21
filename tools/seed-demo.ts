// Creates four people to write to: docker compose run --rm demo
// Their passwords and words are derived from JWT_SECRET, so running this again
// prints the same ones. They accept every friend request at once.
import { createHmac } from "node:crypto";
import { createIdentity, newPhrase } from "../src/crypto/identity.ts";

const { SUPABASE_URL, JWT_SECRET } = process.env;
if (!SUPABASE_URL || !JWT_SECRET) throw new Error("SUPABASE_URL and JWT_SECRET are needed");

const people = ["Nova", "Marco", "Inès", "Theo"].map((name) => ({
  name, email: `${name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()}@example.com`,
}));
const derive = (label: string) => createHmac("sha256", JWT_SECRET).update(`demo:${label}`).digest();

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
const claims = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ role: "service_role", exp: Math.floor(Date.now() / 1000) + 300 })}`;
const token = `${claims}.${createHmac("sha256", JWT_SECRET).update(claims).digest("base64url")}`;

async function call(method: string, path: string, body?: object) {
  const answer = await fetch(SUPABASE_URL + path, {
    method,
    headers: { apikey: token, authorization: `Bearer ${token}`, "content-type": "application/json", prefer: "resolution=ignore-duplicates,return=representation" },
    body: body && JSON.stringify(body),
  });
  const text = await answer.text();
  if (!answer.ok) throw new Error(`${method} ${path}: ${answer.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

const { users } = await call("GET", "/auth/v1/admin/users?per_page=1000");
const ids: string[] = [];
for (const { name, email } of people) {
  const password = derive(`password:${email}`).toString("base64url").slice(0, 14);
  const phrase = newPhrase(new Uint8Array(derive(`words:${email}`).subarray(0, 16)));
  let id = users.find((user: { email: string }) => user.email === email)?.id;
  if (!id) {
    id = (await call("POST", "/auth/v1/admin/users", { email, password, email_confirm: true, user_metadata: { user_name: name } })).id;
    const { identity, backup } = await createIdentity(id, phrase);
    await call("PATCH", `/rest/v1/users?id=eq.${id}`, { public_key: identity.publicKey, is_demo: true });
    await call("POST", "/rest/v1/user_backup", { id_user: id, backup });
  }
  ids.push(id);
  console.log(`\n${name}\n  email     ${email}\n  password  ${password}\n  12 words  ${phrase}`);
}
// They know each other already.
const pairs = ids.flatMap((a, i) => ids.slice(i + 1).map((b) => ({ id_user: a, id_other_user: b, state_relation: 1 })));
await call("POST", "/rest/v1/user_relation?on_conflict=id_user,id_other_user", pairs);
console.log("\nSign in as one of them in a private window to answer yourself.");
