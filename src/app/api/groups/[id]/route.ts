import { NextResponse } from "next/server";
import { getAccount } from "@/server/account";
import { deleteFile, isId, isWebp, loadFile, saveFile } from "@/server/files";
import { live } from "@/server/live";
import { readBody } from "@/server/request";
import { createClient } from "@/utils/supabase/server";

type Context = { params: { id: string } };

/** The picture of a group, for its members. */
export async function GET(_: Request, { params }: Context) {
  if (!isId(params.id) || (await getAccount()).status !== "ok") return new NextResponse(null, { status: 404 });
  const { data } = await createClient().from("group").select("id").eq("id", params.id).maybeSingle();
  const file = data && (await loadFile("groups", params.id));
  if (!file) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(file), { headers: { "content-type": "image/webp", "cache-control": "private, max-age=86400" } });
}

async function setPicture(id: string, picture: Uint8Array | null) {
  if ((await getAccount()).status !== "ok") return NextResponse.json(null, { status: 401 });
  // The database refuses anybody who is not an admin of the group.
  const { error } = await createClient().rpc("set_group_picture", { gid: id, has_picture: !!picture });
  if (error) return NextResponse.json(null, { status: 403 });
  await (picture ? saveFile("groups", id, picture) : deleteFile("groups", id));
  live.groupChanged(id);
  return NextResponse.json({ ok: true });
}

export async function POST(request: Request, { params }: Context) {
  const body = await readBody(request, 200_000);
  if (!isId(params.id) || !body || !isWebp(body)) return NextResponse.json(null, { status: 400 });
  return setPicture(params.id, body);
}
export async function DELETE(_: Request, { params }: Context) {
  return isId(params.id) ? setPicture(params.id, null) : NextResponse.json(null, { status: 400 });
}
