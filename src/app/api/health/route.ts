import { accounts } from "@/server/core/db.ts";

export const dynamic = "force-dynamic";

/** For Docker: the site answers and reaches its database. */
export async function GET() {
  try {
    await accounts("select 1");
    return Response.json({ status: "ok" });
  } catch {
    return Response.json({ status: "no database" }, { status: 503 });
  }
}
