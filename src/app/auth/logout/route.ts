import { NextResponse } from "next/server";
import { browserAuth, forgetCookie, getAccount } from "@/server/account";
import { isOurForm } from "@/server/formToken";
import { live } from "@/server/live";
import { siteUrl } from "@/utils/env";

export async function POST(request: Request) {
  if (!(await isOurForm(await request.formData()))) return NextResponse.redirect(`${siteUrl()}/error`, 303);
  const { account } = await getAccount();
  if (account) {
    const { error } = await (await browserAuth()).signOut({ scope: "local" });
    if (error) console.error("logout:", error.message);
    live.signOut([`s:${account.session}`]);
  }
  await forgetCookie();
  return NextResponse.redirect(`${siteUrl()}/login`, 303);
}
