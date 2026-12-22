import { NextResponse } from "next/server";
import { enter } from "@/server/account";
import { accounts } from "@/server/core/db.ts";
import { hashOf } from "@/server/core/secrets.ts";
import { siteUrl } from "@/utils/env";

/** The links of the emails: address confirmation and password reset. Each works once. */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const [link] = await accounts<{ id_account: string, kind: "confirm" | "reset" }>(
    "delete from auth.mail_link where token_hash = $1 and expires_at > now() returning id_account, kind", [hashOf(token)]);
  if (!link) return NextResponse.redirect(`${siteUrl()}/error`);
  if (link.kind === "confirm") await accounts("update auth.account set confirmed_at = now() where id = $1", [link.id_account]);
  await enter(link.id_account, link.kind === "reset");
  return NextResponse.redirect(`${siteUrl()}${link.kind === "reset" ? "/reset" : "/conversations"}`);
}
