import { NextResponse } from "next/server";
import { getAccount } from "@/server/account";
import { MESSAGE_FIELDS, PAGE, rows } from "@/server/data";
import { isId } from "@/server/files";
import { createClient } from "@/utils/supabase/server";
import type { MessageRow } from "@/types";

export const dynamic = "force-dynamic";

/** Newest first. Without a group: every conversation, for the search. With ids: those only. */
export async function GET(request: Request) {
  const { status } = await getAccount();
  if (status !== "ok") return NextResponse.json(null, { status: 401 });
  const params = new URL(request.url).searchParams;
  const group = params.get("group");
  const before = Number(params.get("before"));
  if (group !== null && !isId(group)) return NextResponse.json(null, { status: 400 });

  const ids = params.get("ids")?.split(",").map(Number);
  if (ids && (ids.length > 50 || !ids.every((id) => Number.isSafeInteger(id) && id > 0))) return NextResponse.json(null, { status: 400 });

  let query = createClient().from("message").select(MESSAGE_FIELDS).order("id", { ascending: false }).limit(group ? PAGE : 1000);
  if (ids) query = query.in("id", ids);
  if (group) query = query.eq("id_group", group);
  else query = query.not("content", "is", null);
  if (Number.isSafeInteger(before) && before > 0) query = query.lt("id", before);
  return NextResponse.json(rows<MessageRow>("messages", await query));
}
