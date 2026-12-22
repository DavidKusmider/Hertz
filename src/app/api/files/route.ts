import { NextResponse } from "next/server";
import { getAccount } from "@/server/account";
import { rows } from "@/server/data";
import { cleanFiles, isId, saveFile } from "@/server/files";
import { isAllowed } from "@/server/limits";
import { readBody } from "@/server/request";
import { createClient } from "@/utils/supabase/server";

/** 10 MB, plus what the encryption adds. */
const MAX_SIZE = 10 * 1024 * 1024 + 64;

/** Receives a file that the browser has already encrypted. */
export async function POST(request: Request) {
  const group = new URL(request.url).searchParams.get("group");
  const body = await readBody(request, MAX_SIZE);
  if (!isId(group) || !body) return NextResponse.json(null, { status: 400 });
  const { user, status } = await getAccount();
  if (!user || status !== "ok") return NextResponse.json(null, { status: 401 });
  if (!isAllowed([`file:${user.id}`, 60, 10])) return NextResponse.json(null, { status: 429 });

  const db = createClient();
  const { data, error } = await db.from("attachment").insert({ id_group: group, size: body.length }).select("id").single();
  if (error) return NextResponse.json(null, { status: 403 });
  await saveFile("shared", data.id, body);
  await cleanFiles(async (ids) => {
    const answer = await db.rpc("unused_files", { ids });
    return rows<string>("unused_files", answer);
  });
  return NextResponse.json({ id: data.id });
}
