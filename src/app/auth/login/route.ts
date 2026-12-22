import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { oauthCookie } from "@/server/core/sessions.ts";
import { isOurForm } from "@/server/formToken";
import { isAllowed, visitor } from "@/server/limits";
import { findService, leaveFor } from "@/server/oauth";
import { siteUrl } from "@/utils/env";

/** Leaves for Google, GitHub, LinkedIn or Facebook. The way back is auth/v1/callback. */
export async function POST(request: Request) {
  const form = await request.formData();
  const service = findService(form.get("provider"));
  if (!service || !(await isOurForm(form)) || !isAllowed([`oauth:${await visitor()}`, 60, 15])) return NextResponse.redirect(`${siteUrl()}/error`, 303);
  const { address, trip } = leaveFor(service);
  const { name, ...options } = oauthCookie(siteUrl());
  (await cookies()).set(name, JSON.stringify(trip), options);
  // Our forms may only lead to our own site (form-action). "refresh" ends the
  // form here, then the browser leaves by itself.
  return new NextResponse(null, { status: 200, headers: { refresh: `0;url=${address}` } });
}
