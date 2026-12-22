import { NextResponse } from "next/server";
import { read } from "@/server/data";
import { isId, loadFile } from "@/server/files";

/** The access rules of the database decide: members of the conversation only. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isAllowed = isId(id) && (await read((db) => db.one("select id from attachment where id = $1", [id])));
  const file = isAllowed ? await loadFile("shared", id) : null;
  if (!file) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(file), {
    headers: { "content-type": "application/octet-stream", "cache-control": "private, max-age=3600" },
  });
}
