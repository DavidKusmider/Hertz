import { NextResponse } from "next/server";
import { siteUrl } from "@/utils/env";
import { createClient } from "@/utils/supabase/server";

/** The way back from Google, GitHub, LinkedIn or Facebook. */
export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  const { error } = code ? await createClient().auth.exchangeCodeForSession(code) : { error: { message: "no code" } };
  if (error) console.error("Sign-in failed:", error.message);
  return NextResponse.redirect(`${siteUrl()}${error ? "/error" : "/conversations"}`);
}
