import { NextResponse, type NextRequest } from "next/server";
import { siteUrl } from "@/utils/env";
import { formCookie, sessionCookie } from "./server/core/cookies.ts";
import { authOf } from "./server/core/supabase.ts";

const isProduction = process.env.NODE_ENV === "production";

/** What the page may load and run. Only scripts that carry the nonce of this answer start. */
const contentRules = (nonce: string, isSecure: boolean) => [
  "default-src 'self'",
  `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
  `style-src 'self' 'nonce-${nonce}'`,
  "style-src-attr 'unsafe-inline'", // positions and colours of the waves
  "img-src 'self' blob: data:",
  "media-src 'self' blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isSecure ? ["upgrade-insecure-requests"] : []),
].join("; ");

/** Runs before every page: origin of the forms, session, and security headers. */
export async function proxy(request: NextRequest) {
  const site = new URL(siteUrl());
  const isSecure = site.protocol === "https:";
  if (!["GET", "HEAD"].includes(request.method) && request.headers.get("origin") !== site.origin) {
    return new NextResponse(null, { status: 403 });
  }

  const nonce = btoa(crypto.randomUUID());
  const rules = contentRules(nonce, isSecure);
  const { name: secretName, ...options } = formCookie(site.origin);
  const newSecret = request.cookies.has(secretName) ? null : `${crypto.randomUUID()}${crypto.randomUUID()}`;
  if (newSecret) request.cookies.set(secretName, newSecret);

  // Renews the session when it is about to expire. Most of the time, nothing leaves this server.
  const written: Parameters<NextResponse["cookies"]["set"]>[] = [];
  if (request.cookies.getAll().some(({ name }) => name.startsWith(sessionCookie(site.origin).name))) {
    await authOf({
      getAll: () => request.cookies.getAll(),
      setAll: (list) => list.forEach(({ name, value, options }) => {
        request.cookies.set(name, value);
        written.push([name, value, options]);
      }),
    }, { address: request.headers.get("x-real-ip"), userAgent: request.headers.get("user-agent") }).getSession();
  }

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  if (isProduction) headers.set("content-security-policy", rules); // Next.js reads the nonce here
  const response = NextResponse.next({ request: { headers } });

  if (newSecret) response.cookies.set(secretName, newSecret, options);
  written.forEach((cookie) => response.cookies.set(...cookie));
  if (isProduction) response.headers.set("content-security-policy", rules);
  // Not on localhost: every other project of this computer would be forced to HTTPS.
  if (isSecure && site.hostname !== "localhost") response.headers.set("strict-transport-security", "max-age=31536000");
  return response;
}

export const config = {
  matcher: ["/((?!api/health|_next/static|_next/image|.*\\.(?:svg|png|jpg|webp|woff2)$).*)"],
};
