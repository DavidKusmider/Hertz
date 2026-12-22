import { accounts } from "./db.ts";
import { hashOf, newToken } from "./secrets.ts";

/** A device that is not used for this long has to sign in again. */
const REST = "30 days";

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

const isSecure = (site: string) => site.startsWith("https:");
/** "__Host-": the browser refuses this cookie from another subdomain, or without HTTPS. */
const prefix = (site: string) => (isSecure(site) ? "__Host-" : "");
const settings = (site: string) => ({ path: "/", httpOnly: true, sameSite: "lax" as const, secure: isSecure(site) });

/** Scripts of the page cannot read it. The database decides when it stops working. */
export const sessionCookie = (site: string) => ({ name: `${prefix(site)}hertz-session`, ...settings(site), maxAge: 400 * 86_400 });
/** The secret behind the token of our forms: src/server/formToken.ts. */
export const formCookie = (site: string) => ({ name: `${prefix(site)}hertz-form`, ...settings(site) });
/** Between the click on "Google" and the way back. */
export const oauthCookie = (site: string) => ({ name: `${prefix(site)}hertz-oauth`, ...settings(site), maxAge: 600 });

/** Returns the token for the cookie. */
export async function openSession(account: string, userAgent: string | null, mayReset = false): Promise<string> {
  const token = newToken();
  await accounts("delete from auth.session where id_account = $1 and last_used < now() - $2::interval", [account, REST]);
  await accounts(
    "insert into auth.session (token_hash, id_account, user_agent, may_reset_until) values ($1, $2, $3, case when $4 then now() + interval '1 hour' end)",
    [hashOf(token), account, userAgent?.slice(0, 300) ?? null, mayReset],
  );
  return token;
}

export async function readSession(token: string | undefined): Promise<Account | null> {
  if (!token || token.length > 100) return null;
  const [row] = await accounts<Account & { isStale: boolean }>(
    `select a.id, s.id as session, a.email, a.password_hash is not null as "hasPassword", a.totp_since is not null as "hasSecondFactor",
       case when a.totp_since is null or s.second_step then 'ok' else 'second' end as status,
       coalesce(s.may_reset_until > now(), false) as "mayReset", s.last_used < now() - interval '5 minutes' as "isStale"
     from auth.session s join auth.account a on a.id = s.id_account
     where s.token_hash = $1 and s.last_used > now() - $2::interval`,
    [hashOf(token), REST],
  );
  if (!row) return null;
  const { isStale, ...account } = row;
  if (isStale) await accounts("update auth.session set last_used = now() where id = $1", [account.session]);
  return account;
}
export const closeSession = (session: string) => accounts("delete from auth.session where id = $1", [session]);
export const closeOtherSessions = ({ id, session }: Account) =>
  accounts<{ id: string }>("delete from auth.session where id_account = $1 and id <> $2 returning id", [id, session]);
