// The PostgreSQL database of the Supabase project.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import pg from "pg";

pg.types.setTypeParser(20, Number); // bigint: identifiers and counts, far below 2^53
pg.types.setTypeParser(1184, (value) => new Date(value).toISOString());

const shared = globalThis as typeof globalThis & { hertzPool?: pg.Pool };

function connect(): pg.Pool {
  const { SUPABASE_URL = "", SUPABASE_DB_HOST: host = "localhost", SUPABASE_DB_CA: ca = "certificates/supabase.crt", APP_SECRET } = process.env;
  const project = /^https:\/\/([a-z0-9]+)\.supabase\.co/.exec(SUPABASE_URL)?.[1];
  const pool = new pg.Pool({
    host, port: 5432, database: "postgres",
    // The pooler is shared by many projects: it wants to know which one.
    user: host.endsWith(".pooler.supabase.com") ? `hertz_app.${project}` : "hertz_app",
    password: createHash("sha256").update(`database:${APP_SECRET}`).digest("hex"), // given to the role by database/migrate.sh
    ssl: /\.supabase\.com?$/.test(host) ? { ca: readFileSync(/*turbopackIgnore: true*/ ca, "utf8") } : false,
    max: 10, // the smallest project accepts 15 for each role
    connectionTimeoutMillis: 5000, statement_timeout: 15_000,
  });
  pool.on("error", (error) => console.error("Database connection lost:", error.message)); // the pool opens another one
  return pool;
}
const pool = () => (shared.hertzPool ??= connect());

/** The few functions that need no person. Messages are out of reach here: see asPerson(). */
export async function accounts<T = Record<string, unknown>>(sql: string, values: unknown[] = []): Promise<T[]> {
  return (await pool().query(sql, values)).rows as T[];
}

export type Db = {
  rows: <T>(sql: string, values?: unknown[]) => Promise<T[]>;
  /** The first row, or null. */
  one: <T>(sql: string, values?: unknown[]) => Promise<T | null>;
  /** Runs once the changes are saved, so that whoever is told can already read them. */
  after: (task: () => void) => void;
};

/**
 * One transaction, in the name of one person. The database then applies its
 * rules to every table (row level security), even if a query here forgets one.
 */
export async function asPerson<T>(who: { id: string, session: string }, work: (db: Db) => Promise<T>): Promise<T> {
  const client = await pool().connect();
  const tasks: (() => void)[] = [];
  const rows = async <R>(sql: string, values: unknown[] = []) => (await client.query(sql, values)).rows as R[];
  let broken: Error | undefined;
  try {
    await client.query("begin");
    // What Supabase does for its own API: auth.uid() and auth.jwt() read these claims.
    await client.query("select set_config('role', 'authenticated', true), set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: who.id, session_id: who.session, role: "authenticated" })]);
    const result = await work({ rows, one: async <R>(sql: string, values?: unknown[]) => (await rows<R>(sql, values))[0] ?? null, after: (task) => tasks.push(task) });
    await client.query("commit");
    tasks.forEach((task) => task());
    return result;
  } catch (error) {
    await client.query("rollback").catch((problem) => (broken = problem));
    throw error;
  } finally {
    client.release(broken); // a broken connection does not go back to the pool
  }
}
/** Name of the unique index or of the check that refused a change. */
export const refusedBy = (error: unknown) => (error instanceof pg.DatabaseError ? error.constraint : undefined);
