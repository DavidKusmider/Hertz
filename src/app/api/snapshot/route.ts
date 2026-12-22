import { NextResponse } from "next/server";
import { getSnapshot } from "@/server/data";

export const dynamic = "force-dynamic";

export async function GET() {
  // 42501: the session was closed after it was checked, and before the data was read.
  const snapshot = await getSnapshot().catch((error) => {
    if (error?.code === "42501") return null;
    throw error;
  });
  return NextResponse.json(snapshot, { status: snapshot ? 200 : 401 });
}
