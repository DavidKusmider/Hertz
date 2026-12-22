import { NextResponse } from "next/server";
import { getAccount } from "@/server/account";
import { readBody } from "@/server/request";
import { isId, loadFile, saveFile } from "@/server/files";
import { announce } from "@/server/data";
import { live } from "@/server/live";
import { createClient } from "@/utils/supabase/server";

const isWebp = (data: Uint8Array) =>
  Buffer.from(data.subarray(0, 4)).toString() === "RIFF" && Buffer.from(data.subarray(8, 12)).toString() === "WEBP";

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if ((await getAccount()).status !== "ok" || !isId(id)) return new NextResponse(null, { status: 404 });
  const file = await loadFile("avatars", id);
  if (!file) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(file), {
    headers: { "content-type": "image/webp", "cache-control": "private, max-age=86400", "x-content-type-options": "nosniff" },
  });
}

/** A small square picture, made by the browser. */
export async function POST(request: Request) {
  const body = await readBody(request, 200_000);
  const { user, status } = await getAccount();
  if (!user || status !== "ok") return NextResponse.json(null, { status: 401 });
  if (!body || !isWebp(body)) return NextResponse.json(null, { status: 400 });
  await saveFile("avatars", user.id, body);
  const { error } = await createClient().from("users")
    .update({ user_profile_picture: `/api/avatar?id=${user.id}&v=${Date.now()}` }).eq("id", user.id);
  if (error) return NextResponse.json(null, { status: 500 });
  live.changed([user.id]);
  await announce(user.id);
  return NextResponse.json({ ok: true });
}
