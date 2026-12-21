import { siteUrl } from "@/utils/env";

/** Reads a request made by our own pages, and stops when it is too large. */
export async function readBody(request: Request, limit: number): Promise<Uint8Array | null> {
  if (request.headers.get("origin") !== new URL(siteUrl()).origin) return null;
  if (!request.body || Number(request.headers.get("content-length") ?? 0) > limit) return null;
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = request.body.getReader();
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    size += part.value.length;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    parts.push(part.value);
  }
  return size ? new Uint8Array(Buffer.concat(parts)) : null;
}
