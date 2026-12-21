import { NextResponse } from "next/server";
import { getSnapshot } from "@/server/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = await getSnapshot();
  return NextResponse.json(snapshot, { status: snapshot ? 200 : 401 });
}
