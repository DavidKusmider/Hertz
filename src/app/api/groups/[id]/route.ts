import { NextResponse } from "next/server";
import { read } from "@/server/data";
import { deleteFile, isId, isWebp, loadFile, saveFile } from "@/server/files";
import { live } from "@/server/live";
import { readBody } from "@/server/request";

type Context = { params: Promise<{ id: string }> };

/** The picture of a group, for its members. */
export async function GET(_: Request, { params }: Context) {
  const { id } = await params;
  const isAllowed = isId(id) && (await read((db) => db.one('select id from "group" where id = $1', [id])));
  const file = isAllowed ? await loadFile("groups", id) : null;
  if (!file) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(file), { headers: { "content-type": "image/webp", "cache-control": "private, max-age=86400" } });
}

async function setPicture(id: string, picture: Uint8Array | null) {
  // The database refuses anybody who is not an admin of the group.
  const done = await read(async (db) => {
    await db.rows("select set_group_picture($1, $2)", [id, !!picture]);
    return true;
  }).catch(() => false);
  if (!done) return NextResponse.json(null, { status: 403 });
  await (picture ? saveFile("groups", id, picture) : deleteFile("groups", id));
  live.groupChanged(id);
  return NextResponse.json({ ok: true });
}

export async function POST(request: Request, { params }: Context) {
  const { id } = await params;
  const body = await readBody(request, 200_000);
  if (!isId(id) || !body || !isWebp(body)) return NextResponse.json(null, { status: 400 });
  return setPicture(id, body);
}
export async function DELETE(_: Request, { params }: Context) {
  const { id } = await params;
  return isId(id) ? setPicture(id, null) : NextResponse.json(null, { status: 400 });
}
