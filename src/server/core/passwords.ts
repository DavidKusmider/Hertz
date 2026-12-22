import { argon2, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import bcrypt from "bcryptjs";

const run = promisify(argon2);
// RFC 9106, second recommended choice: 64 MB of memory for each attempt.
const COST = { memory: 65_536, passes: 3, parallelism: 4 };
const plain = (data: Buffer) => data.toString("base64").replace(/=+$/, "");
const compute = (password: string, nonce: Buffer, cost: typeof COST) =>
  run("argon2id", { message: password.normalize("NFKC"), nonce, tagLength: 32, ...cost });

export const MIN_LENGTH = 10;
export const MAX_LENGTH = 200;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const { memory, passes, parallelism } = COST;
  return `$argon2id$v=19$m=${memory},t=${passes},p=${parallelism}$${plain(salt)}$${plain(await compute(password, salt, COST))}`;
}

/** isOld: the hash is weaker than those made today, and should be replaced. */
export async function checkPassword(password: string, hash: string | null): Promise<{ isRight: boolean, isOld: boolean }> {
  if (!hash) {
    await hashPassword(password); // as long as a real check: the time must not tell who has an account
    return { isRight: false, isOld: false };
  }
  if (hash.startsWith("$2")) return { isRight: await bcrypt.compare(password, hash), isOld: true };
  const [, , , costs, salt, expected] = hash.split("$");
  const [memory, passes, parallelism] = costs.split(",").map((part) => Number(part.slice(2)));
  const wanted = Buffer.from(expected, "base64");
  const found = await compute(password, Buffer.from(salt, "base64"), { memory, passes, parallelism });
  return { isRight: found.length === wanted.length && timingSafeEqual(found, wanted), isOld: memory < COST.memory || passes < COST.passes };
}

const known = new Map<string, { until: number, tails: Set<string> }>();
/**
 * Optional: was this password found in a leak (haveibeenpwned.com)? Only the
 * first 5 characters of a hash leave the server. Without an answer, nobody is blocked.
 */
export async function isLeaked(password: string): Promise<boolean> {
  if (process.env.CHECK_LEAKED_PASSWORDS !== "true") return false;
  const hash = createHash("sha1").update(password).digest("hex").toUpperCase();
  const start = hash.slice(0, 5);
  let list = known.get(start);
  if (!list || list.until < Date.now()) {
    try {
      const address = process.env.LEAKS_URL || "https://api.pwnedpasswords.com";
      const answer = await fetch(`${address}/range/${start}`, { headers: { "add-padding": "true" }, signal: AbortSignal.timeout(3000) });
      if (!answer.ok) throw new Error(`status ${answer.status}`);
      const lines = (await answer.text()).split("\n").map((line) => line.trim().split(":"));
      list = { until: Date.now() + 86_400_000, tails: new Set(lines.filter(([, count]) => count !== "0").map(([tail]) => tail)) };
      if (known.size > 200) known.clear();
      known.set(start, list);
    } catch (error) {
      console.error("The list of leaked passwords did not answer:", (error as Error).message);
      return false;
    }
  }
  return list.tails.has(hash.slice(5));
}
