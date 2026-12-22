import { cookies, headers } from "next/headers";
import { cache } from "react";
import { siteUrl } from "@/utils/env";
import { sessionCookie } from "./core/cookies.ts";
import { asPerson } from "./core/db.ts";
import { readSession, type Account } from "./core/sessions.ts";
import { authOf } from "./core/supabase.ts";
import { live } from "./live";

/** The person who sent this request. status "second": their authenticator code is still missing. */
export const getAccount = cache(async () => {
  const account = await readSession(sessionCookie(siteUrl()).name, (await cookies()).getAll());
  return account ? { account, status: account.status } : { account: null, status: "none" as const };
});

/** Supabase Auth for this browser. Only in forms and routes: they may write the cookies. */
export async function browserAuth() {
  const [jar, sent] = [await cookies(), await headers()];
  return authOf(
    { getAll: () => jar.getAll(), setAll: (list) => list.forEach(({ name, value, options }) => jar.set(name, value, options)) },
    { address: sent.get("x-real-ip"), userAgent: sent.get("user-agent") },
  );
}
/** The other devices are signed out, and their open pages too. */
export async function closeOtherSessions(account: Account, auth: Awaited<ReturnType<typeof browserAuth>>) {
  const others = await asPerson(account, (db) => db.rows<{ id: string }>("select id from my_sessions() where not is_current"));
  const { error } = await auth.signOut({ scope: "others" });
  if (error) throw error;
  live.signOut(others.map(({ id }) => `s:${id}`));
}
export async function forgetCookie() {
  const { name, ...options } = sessionCookie(siteUrl());
  const jar = await cookies();
  jar.getAll().forEach((one) => one.name.startsWith(name) && jar.set(one.name, "", { ...options, maxAge: 0 }));
}
