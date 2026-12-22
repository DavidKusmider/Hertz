import { NextResponse } from "next/server";
import { browserAuth } from "@/server/account";
import { isOurForm } from "@/server/formToken";
import { isAllowed, visitor } from "@/server/limits";
import { findService, forBrowser } from "@/server/oauth";
import { siteUrl } from "@/utils/env";

/** Leaves for Google, GitHub, LinkedIn or Facebook. The way back is auth/callback. */
export async function POST(request: Request) {
  const form = await request.formData();
  const service = await findService(form.get("provider"));
  if (!service || !(await isOurForm(form)) || !isAllowed([`oauth:${await visitor()}`, 60, 15])) return NextResponse.redirect(`${siteUrl()}/error`, 303);
  const { data } = await (await browserAuth()).signInWithOAuth({ provider: service.id, options: { redirectTo: `${siteUrl()}/auth/callback`, skipBrowserRedirect: true } });
  if (!data.url) return NextResponse.redirect(`${siteUrl()}/error`, 303);
  // Our forms may only lead to our own site (form-action). "refresh" ends the
  // form here, then the browser leaves by itself.
  return new NextResponse(null, { status: 200, headers: { refresh: `0;url=${forBrowser(data.url)}` } });
}
