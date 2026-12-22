import { NextResponse } from "next/server";
import { browserAuth } from "@/server/account";
import { siteUrl } from "@/utils/env";

/** The links of the emails: address confirmation and password reset. Each works once. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const type = params.get("type") === "recovery" ? "recovery" : "email";
  const { error } = await (await browserAuth()).verifyOtp({ type, token_hash: params.get("token_hash") ?? "" });
  if (error) return NextResponse.redirect(`${siteUrl()}/error`);
  return NextResponse.redirect(`${siteUrl()}${type === "recovery" ? "/reset" : "/conversations"}`);
}
