// PostgreSQL, without anything in between.
import { createHash } from "node:crypto";
import pg from "pg";

pg.types.setTypeParser(20, Number); // bigint: identifiers and counts, far below 2^53
pg.types.setTypeParser(1184, (value) => new Date(value).toISOString());

const shared = globalThis as typeof globalThis & { hertzPool?: pg.Pool };

function connect(): pg.Pool {
  const address = new URL(process.env.DATABASE_URL || "postgres://hertz_app@localhost:5432/hertz");
  // Without a password in the address: the one that database/migrate.sh gives to the role.
  if (!address.password) address.password = createHash("sha256").update(`database:${process.env.APP_SECRET}`).digest("hex");
  const pool = new pg.Pool({ connectionString: address.href, max: 20, connectionTimeoutMillis: 5000, statement_timeout: 15_000 });
  pool.on("error", (error) => console.error("Database connection lost:", error.message)); // the pool opens another one
  return pool;
}
const pool = () => (shared.hertzPool ??= connect());

/** The accounts and their sessions. Messages are out of reach here: see asPerson(). */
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
    await client.query("select set_config('role', 'hertz_user', true), set_config('hertz.account', $1, true), set_config('hertz.session', $2, true)", [who.id, who.session]);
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
