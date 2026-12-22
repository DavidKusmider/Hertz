import { NextResponse } from "next/server";
import { isOurForm } from "@/server/formToken";
import { isAllowed, visitor } from "@/server/limits";
import { activeProviders } from "@/server/providers";
import { siteUrl, supabasePublicUrl, supabaseUrl } from "@/utils/env";
import { createClient } from "@/utils/supabase/server";

/** Leaves for Google, GitHub, LinkedIn or Facebook. The way back is auth/callback. */
export async function POST(request: Request) {
  const form = await request.formData();
  if (!isOurForm(form) || !isAllowed([`oauth:${visitor()}`, 60, 15])) return NextResponse.redirect(`${siteUrl()}/error`, 303);
  const wanted = form.get("provider");
  const provider = activeProviders().find(({ id }) => id === wanted);
  const { data, error } = provider
    ? await createClient().auth.signInWithOAuth({
        provider: provider.id,
        options: { redirectTo: `${siteUrl()}/auth/callback`, skipBrowserRedirect: true },
      })
    : { data: { url: null }, error: { message: "unknown service" } };
  if (error || !data.url) {
    console.error("OAuth sign-in failed:", error?.message);
    return NextResponse.redirect(`${siteUrl()}/error`, 303);
  }
  // Our forms may only lead to our own site (form-action). "refresh" ends the
  // form here, then the browser leaves by itself.
  return new NextResponse(null, { status: 200, headers: { refresh: `0;url=${data.url.replace(supabaseUrl(), supabasePublicUrl())}` } });
}
