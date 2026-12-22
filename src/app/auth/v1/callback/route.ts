import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { enter } from "@/server/account";
import { accounts } from "@/server/core/db.ts";
import { oauthCookie } from "@/server/core/sessions.ts";
import { comeBack, findService, type Trip } from "@/server/oauth";
import { siteUrl } from "@/utils/env";

/** The account behind an identity of another service. A new one is made at the first visit. */
async function accountOf(service: string, { subject, email, name, picture }: Awaited<ReturnType<typeof comeBack>>): Promise<string> {
  const [known] = await accounts<{ id_account: string }>("select id_account from auth.identity where provider = $1 and subject = $2", [service, subject]);
  if (known) return known.id_account;
  const address = email?.toLowerCase() ?? null;
  // The service has checked this address. An account that never confirmed it belongs to nobody.
  await accounts("delete from auth.account where email = $1 and confirmed_at is null", [address]);
  const [same] = await accounts<{ id: string }>("select id from auth.account where email = $1", [address]);
  const id = same?.id ?? (await accounts<{ id: string }>("select auth.create_account($1, null, $2, $3, true) as id", [address, name || address?.split("@")[0], picture]))[0].id;
  await accounts("insert into auth.identity (provider, subject, id_account) values ($1, $2, $3)", [service, subject, id]);
  return id;
}

/** The way back from Google, GitHub, LinkedIn or Facebook. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const jar = await cookies();
  const { name, ...options } = oauthCookie(siteUrl());
  try {
    const trip: Trip = JSON.parse(jar.get(name)?.value ?? "{}");
    jar.set(name, "", { ...options, maxAge: 0 }); // one way back for each departure
    const service = findService(trip.service);
    const code = params.get("code");
    if (!service || !code || !trip.state || params.get("state") !== trip.state) throw new Error(params.get("error") ?? "unexpected answer");
    await enter(await accountOf(service.id, await comeBack(service, code, trip)));
  } catch (error) {
    console.error("Sign-in failed:", (error as Error).message);
    return NextResponse.redirect(`${siteUrl()}/error`);
  }
  return NextResponse.redirect(`${siteUrl()}/conversations`);
}
