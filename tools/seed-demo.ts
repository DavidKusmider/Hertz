// Creates four people to write to: docker compose run --rm demo
// Their passwords and words are derived from APP_SECRET, so running this again
// prints the same ones. They accept every friend request at once.
import { createIdentity, newPhrase } from "../src/crypto/identity.ts";
import { accounts, asPerson } from "../src/server/core/db.ts";
import { derive } from "../src/server/core/secrets.ts";
import { secretKey, supabase, supabaseUrl } from "../src/server/core/supabase.ts";
import { createClient } from "@supabase/supabase-js";

const people = ["Nova", "Marco", "Inès", "Theo"].map((name) => ({
  name, email: `${name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()}@example.com`,
}));

const ids: string[] = [];
for (const { name, email } of people) {
  const password = derive(`demo:password:${email}`).toString("base64url").slice(0, 14);
  const phrase = newPhrase(new Uint8Array(derive(`demo:words:${email}`).subarray(0, 16)));
  const { auth } = createClient(supabaseUrl(), secretKey(), { auth: { persistSession: false, autoRefreshToken: false } });
  const signIn = () => auth.signInWithPassword({ email, password });
  let { data } = await signIn();
  if (!data.user) {
    const { error } = await supabase().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { user_name: name } });
    if (error) throw error;
    ({ data } = await signIn());
    const { id } = data.user!;
    const session = (await auth.getClaims()).data!.claims.session_id as string;
    const { identity, backup } = await createIdentity(id, phrase);
    await asPerson({ id, session }, (db) => db.rows("select save_identity($1, $2)", [identity.publicKey, backup]));
  }
  ids.push(data.user!.id);
  await auth.signOut({ scope: "local" });
  console.log(`\n${name}\n  email     ${email}\n  password  ${password}\n  12 words  ${phrase}`);
}
await accounts("select hertz_internal.prepare_demo($1)", [ids]); // they accept requests, and know each other already
console.log("\nSign in as one of them in a private window to answer yourself.");
process.exit(0);
