import { NextResponse } from "next/server";
import { getAccount } from "@/server/account";
import { read } from "@/server/data";
import { cleanFiles, isId, saveFile } from "@/server/files";
import { isAllowed } from "@/server/limits";
import { readBody } from "@/server/request";

/** 10 MB, plus what the encryption adds. */
const MAX_SIZE = 10 * 1024 * 1024 + 64;

/** Receives a file that the browser has already encrypted. */
export async function POST(request: Request) {
  const group = new URL(request.url).searchParams.get("group");
  const body = await readBody(request, MAX_SIZE);
  if (!isId(group) || !body) return NextResponse.json(null, { status: 400 });
  const { account, status } = await getAccount();
  if (!account || status !== "ok") return NextResponse.json(null, { status: 401 });
  if (!isAllowed([`file:${account.id}`, 60, 10])) return NextResponse.json(null, { status: 429 });

  // The database refuses anybody who is not in the conversation.
  const made = await read((db) => db.one<{ id: string }>("insert into attachment (id_group, size) values ($1, $2) returning id", [group, body.length])).catch(() => null);
  if (!made) return NextResponse.json(null, { status: 403 });
  await saveFile("shared", made.id, body);
  await cleanFiles(async (ids) => (await read((db) => db.rows<{ id: string }>("select unused_files($1) as id", [ids])))?.map(({ id }) => id) ?? []);
  return NextResponse.json({ id: made.id });
}
