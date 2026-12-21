import { NextResponse } from "next/server";
import { isId, loadFile } from "@/server/files";
import { createClient } from "@/utils/supabase/server";

/** The access rules of the database decide: members of the conversation only. */
export async function GET(_: Request, { params }: { params: { id: string } }) {
  if (!isId(params.id)) return new NextResponse(null, { status: 404 });
  const { data } = await createClient().from("attachment").select("id").eq("id", params.id).maybeSingle();
  const file = data && (await loadFile("shared", params.id));
  if (!file) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(file), {
    headers: { "content-type": "application/octet-stream", "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff" },
  });
}
