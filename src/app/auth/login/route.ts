import { NextResponse } from "next/server";
import { activeProviders } from "@/server/providers";
import { siteUrl, supabasePublicUrl, supabaseUrl } from "@/utils/env";
import { createClient } from "@/utils/supabase/server";

/** Leaves for Google, GitHub, LinkedIn or Facebook. The way back is auth/callback. */
export async function POST(request: Request) {
  const wanted = (await request.formData()).get("provider");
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
  return NextResponse.redirect(data.url.replace(supabaseUrl(), supabasePublicUrl()), 303);
}
