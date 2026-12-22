import { NextResponse } from "next/server";
import { getMessages } from "@/server/data";
import { isId } from "@/server/files";

const isNumber = (value: number) => Number.isSafeInteger(value) && value > 0;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const group = params.get("group");
  const before = Number(params.get("before"));
  const ids = params.get("ids")?.split(",").map(Number) ?? null;
  if ((group !== null && !isId(group)) || (ids && (ids.length > 50 || !ids.every(isNumber)))) return NextResponse.json(null, { status: 400 });
  const rows = await getMessages({ group, ids, before: isNumber(before) ? before : null });
  return NextResponse.json(rows, { status: rows ? 200 : 401 });
}
