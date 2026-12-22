import { NextResponse } from "next/server";
import { isOurForm } from "@/server/formToken";
import { siteUrl } from "@/utils/env";
import { createClient } from "@/utils/supabase/server";

export async function POST(request: Request) {
  if (!isOurForm(await request.formData())) return NextResponse.redirect(`${siteUrl()}/error`, 303);
  await createClient().auth.signOut({ scope: "local" });
  return NextResponse.redirect(`${siteUrl()}/login`, 303);
}
