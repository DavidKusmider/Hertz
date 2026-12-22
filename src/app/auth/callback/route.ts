import { NextResponse } from "next/server";
import { browserAuth } from "@/server/account";
import { siteUrl } from "@/utils/env";

/** The way back from Google, GitHub, LinkedIn or Facebook, through Supabase. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  // The code only works with the verifier that this browser received when it left (PKCE).
  const { error } = code ? await (await browserAuth()).exchangeCodeForSession(code) : { error: { message: params.get("error_description") ?? "no code" } };
  if (error) console.error("Sign-in failed:", error.message);
  return NextResponse.redirect(`${siteUrl()}${error ? "/error" : "/conversations"}`);
}
