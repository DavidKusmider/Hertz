// Slows down guessing. One process serves the site, so memory is enough:
// after a restart, the counters start again from zero.
import { headers } from "next/headers";

/** What is counted, how many times it may happen, and in how many minutes. */
export type Limit = [key: string, max: number, minutes: number];

const shared = globalThis as typeof globalThis & { hertzLimits?: Map<string, { count: number, until: number }> };
const counters = (shared.hertzLimits ??= new Map());

/** Counts one attempt. False: there were too many, and nothing may be done. */
export function isAllowed(...limits: Limit[]): boolean {
  const now = Date.now();
  if (counters.size > 20_000) counters.forEach(({ until }, key) => until < now && counters.delete(key));
  return limits.map(([key, max, minutes]) => {
    const counter = counters.get(key);
    if (!counter || counter.until < now) {
      counters.set(key, { count: 1, until: now + minutes * 60_000 });
      return true;
    }
    counter.count++;
    return counter.count <= max;
  }).every(Boolean);
}
/** A code of an authenticator app stays valid for up to 90 seconds. It must not work twice. */
export const isNewCode = (account: string, code: string) => isAllowed([`used:${account}:${code}`, 1, 2]);
export const forgive = (key: string) => counters.delete(key);

/** Written by our proxy (docker/proxy/Caddyfile), which never trusts the visitor for it. */
export const visitor = async () => (await headers()).get("x-real-ip") ?? "unknown";
