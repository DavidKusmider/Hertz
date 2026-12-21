import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { siteUrl, supabasePublicUrl, supabaseUrl } from "@/utils/env";

export async function POST() {
  const supabase = createClient(cookies());
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: { redirectTo: `${siteUrl()}/auth/callback`, skipBrowserRedirect: true },
  });

  if (error || !data.url) {
    console.error("GitHub sign-in failed:", error?.message);
    return NextResponse.redirect(`${siteUrl()}/error`, 303);
  }
  return NextResponse.redirect(data.url.replace(supabaseUrl(), supabasePublicUrl()), 303);
}
