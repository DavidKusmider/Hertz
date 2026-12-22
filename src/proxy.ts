import { NextResponse, type NextRequest } from "next/server";
import { siteUrl } from "@/utils/env";
import { formCookie, sessionCookie } from "./server/core/sessions.ts";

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

/** Runs before every page: origin of the forms, and security headers. */
export function proxy(request: NextRequest) {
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

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  if (isProduction) headers.set("content-security-policy", rules); // Next.js reads the nonce here
  const response = NextResponse.next({ request: { headers } });

  if (newSecret) response.cookies.set(secretName, newSecret, options);
  // Left by earlier versions: the session was longer, and cut into parts.
  request.cookies.getAll().forEach(({ name }) => name.startsWith(`${sessionCookie(site.origin).name}.`) && response.cookies.set(name, "", { ...options, maxAge: 0 }));
  if (isProduction) response.headers.set("content-security-policy", rules);
  // Not on localhost: every other project of this computer would be forced to HTTPS.
  if (isSecure && site.hostname !== "localhost") response.headers.set("strict-transport-security", "max-age=31536000");
  return response;
}

export const config = {
  matcher: ["/((?!api/health|_next/static|_next/image|.*\\.(?:svg|png|jpg|webp|woff2)$).*)"],
};
