import { combineChunks, stringFromBase64URL } from "@supabase/ssr";
import { accounts } from "./db.ts";
import { supabase } from "./supabase.ts";

export type Account = {
  id: string;
  /** The session of this device. */
  session: string;
  email: string | null;
  hasPassword: boolean;
  hasSecondFactor: boolean;
  /** "second": the code of the authenticator app is still missing. */
  status: "ok" | "second";
  mayReset: boolean;
};

/**
 * Who sent these cookies? The signature of the token gives the person and the
 * session. The database then says whether this session still exists: signing out
 * works at once, without waiting for the end of the token. An expired token is
 * fine for the same reason. src/proxy.ts renews it.
 */
export async function readSession(cookie: string, cookies: { name: string, value: string }[]): Promise<Account | null> {
  try {
    const value = await combineChunks(cookie, (part) => cookies.find(({ name }) => name === part)?.value);
    if (!value) return null;
    const { access_token: token } = JSON.parse(value.startsWith("base64-") ? stringFromBase64URL(value.slice(7)) : value);
    const { data } = await supabase().auth.getClaims(token, { allowExpired: true });
    if (!data?.claims.session_id) return null;
    const [account] = await accounts<Account>("select * from hertz_internal.read_session($1, $2)", [data.claims.sub, data.claims.session_id]);
    return account ?? null;
  } catch (error) {
    console.error("readSession:", (error as Error).message);
    return null;
  }
}
