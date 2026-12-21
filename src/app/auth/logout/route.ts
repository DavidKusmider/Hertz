import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { siteUrl } from "@/utils/env";

// The private key stays on this device: without it, old messages are lost.
export async function POST() {
  await createClient(cookies()).auth.signOut({ scope: "local" });
  return NextResponse.redirect(`${siteUrl()}/`, 303);
}
