import { NextResponse } from "next/server";
import { getAccount } from "@/server/account";
import { announce, read } from "@/server/data";
import { isId, isWebp, loadFile, saveFile } from "@/server/files";
import { live } from "@/server/live";
import { readBody } from "@/server/request";

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if ((await getAccount()).status !== "ok" || !isId(id)) return new NextResponse(null, { status: 404 });
  const file = await loadFile("avatars", id);
  if (!file) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(file), {
    headers: { "content-type": "image/webp", "cache-control": "private, max-age=86400" },
  });
}

/** A small square picture, made by the browser. */
export async function POST(request: Request) {
  const body = await readBody(request, 200_000);
  const { account, status } = await getAccount();
  if (!account || status !== "ok") return NextResponse.json(null, { status: 401 });
  if (!body || !isWebp(body)) return NextResponse.json(null, { status: 400 });
  await saveFile("avatars", account.id, body);
  await read(async (db, id) => {
    await db.rows("update users set user_profile_picture = $2 where id = $1", [id, `/api/avatar?id=${id}&v=${Date.now()}`]);
    await announce(db, id);
    db.after(() => live.changed([id]));
  });
  return NextResponse.json({ ok: true });
}
