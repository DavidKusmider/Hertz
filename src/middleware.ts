import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { siteUrl, supabaseAnonKey, supabaseUrl } from "@/utils/env";
import { formCookie, sessionCookie } from "@/utils/supabase/cookie";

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
export async function middleware(request: NextRequest) {
  const site = new URL(siteUrl());
  const isSecure = site.protocol === "https:";
  if (!["GET", "HEAD"].includes(request.method) && request.headers.get("origin") !== site.origin) {
    return new NextResponse(null, { status: 403 });
  }

  const nonce = btoa(crypto.randomUUID());
  const rules = contentRules(nonce, isSecure);
  const secretName = formCookie(site.origin);
  const newSecret = request.cookies.has(secretName) ? null : `${crypto.randomUUID()}${crypto.randomUUID()}`;
  if (newSecret) request.cookies.set(secretName, newSecret);

  const next = () => {
    const headers = new Headers(request.headers);
    headers.set("x-nonce", nonce);
    if (isProduction) headers.set("content-security-policy", rules); // Next.js reads the nonce here
    return NextResponse.next({ request: { headers } });
  };
  let response = next();
  const supabase = createServerClient(supabaseUrl(), supabaseAnonKey(), {
    cookieOptions: sessionCookie(site.origin),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = next();
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  // Renews the session when it is about to expire.
  await supabase.auth.getUser();

  if (newSecret) response.cookies.set(secretName, newSecret, { path: "/", httpOnly: true, sameSite: "lax", secure: isSecure });
  // Left by versions before the "__Host-" names.
  if (isSecure) request.cookies.getAll().forEach(({ name }) => name.startsWith("hertz-session") && response.cookies.delete(name));
  if (isProduction) response.headers.set("content-security-policy", rules);
  // Not on localhost: every other project of this computer would be forced to HTTPS.
  if (isSecure && site.hostname !== "localhost") response.headers.set("strict-transport-security", "max-age=31536000");
  return response;
}

export const config = {
  matcher: ["/((?!api/health|_next/static|_next/image|.*\\.(?:svg|png|jpg|webp|woff2)$).*)"],
};
