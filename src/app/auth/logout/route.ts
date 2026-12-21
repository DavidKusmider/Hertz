import { NextResponse } from "next/server";
import { siteUrl } from "@/utils/env";
import { createClient } from "@/utils/supabase/server";

export async function POST() {
  await createClient().auth.signOut({ scope: "local" });
  return NextResponse.redirect(`${siteUrl()}/login`, 303);
}
