import { NextResponse } from "next/server";
import { siteUrl } from "@/utils/env";
import { createClient } from "@/utils/supabase/server";

/** The links of the emails: address confirmation and password reset. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const type = params.get("type") === "recovery" ? "recovery" : "email";
  const { error } = await createClient().auth.verifyOtp({ type, token_hash: params.get("token_hash") ?? "" });
  if (error) return NextResponse.redirect(`${siteUrl()}/error`);
  return NextResponse.redirect(`${siteUrl()}${type === "recovery" ? "/reset" : "/conversations"}`);
}
