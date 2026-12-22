// Creates four people to write to: docker compose run --rm demo
// Their passwords and words are derived from APP_SECRET, so running this again
// prints the same ones. They accept every friend request at once.
import { createIdentity, newPhrase } from "../src/crypto/identity.ts";
import { accounts, asPerson } from "../src/server/core/db.ts";
import { hashPassword } from "../src/server/core/passwords.ts";
import { derive } from "../src/server/core/secrets.ts";
import { closeSession, openSession, readSession } from "../src/server/core/sessions.ts";

const people = ["Nova", "Marco", "Inès", "Theo"].map((name) => ({
  name, email: `${name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()}@example.com`,
}));

const ids: string[] = [];
for (const { name, email } of people) {
  const password = derive(`demo:password:${email}`).toString("base64url").slice(0, 14);
  const phrase = newPhrase(new Uint8Array(derive(`demo:words:${email}`).subarray(0, 16)));
  let [account] = await accounts<{ id: string }>("select id from auth.account where email = $1", [email]);
  if (!account) {
    [account] = await accounts<{ id: string }>("select auth.create_account($1, $2, $3, '', true) as id", [email, await hashPassword(password), name]);
    const { identity, backup } = await createIdentity(account.id, phrase);
    const me = (await readSession(await openSession(account.id, "Demo")))!;
    await asPerson(me, (db) => db.rows("select save_identity($1, $2)", [identity.publicKey, backup]));
    await closeSession(me.session);
  }
  ids.push(account.id);
  console.log(`\n${name}\n  email     ${email}\n  password  ${password}\n  12 words  ${phrase}`);
}
await accounts("select auth.prepare_demo($1)", [ids]); // they accept requests, and know each other already
console.log("\nSign in as one of them in a private window to answer yourself.");
process.exit(0);
