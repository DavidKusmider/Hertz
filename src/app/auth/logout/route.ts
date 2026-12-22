import { NextResponse } from "next/server";
import { forgetCookie, getAccount } from "@/server/account";
import { closeSession } from "@/server/core/sessions.ts";
import { isOurForm } from "@/server/formToken";
import { live } from "@/server/live";
import { siteUrl } from "@/utils/env";

export async function POST(request: Request) {
  if (!(await isOurForm(await request.formData()))) return NextResponse.redirect(`${siteUrl()}/error`, 303);
  const { account } = await getAccount();
  if (account) {
    await closeSession(account.session);
    live.signOut([`s:${account.session}`]);
  }
  await forgetCookie();
  return NextResponse.redirect(`${siteUrl()}/login`, 303);
}
