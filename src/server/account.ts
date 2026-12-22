import { cookies, headers } from "next/headers";
import { cache } from "react";
import { siteUrl } from "@/utils/env";
import { openSession, readSession, sessionCookie } from "./core/sessions.ts";

const cookie = () => sessionCookie(siteUrl());

/** The person who sent this request. status "second": their authenticator code is still missing. */
export const getAccount = cache(async () => {
  const account = await readSession((await cookies()).get(cookie().name)?.value);
  return account ? { account, status: account.status } : { account: null, status: "none" as const };
});

/** Signs in on this device. */
export async function enter(id: string, mayReset = false) {
  const token = await openSession(id, (await headers()).get("user-agent"), mayReset);
  const { name, ...options } = cookie();
  (await cookies()).set(name, token, options);
}
export async function forgetCookie() {
  const { name, ...options } = cookie();
  (await cookies()).set(name, "", { ...options, maxAge: 0 });
}
