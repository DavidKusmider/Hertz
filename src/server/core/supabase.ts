// Supabase, over HTTPS: the accounts (Auth) and the files (Storage).
// The tables are read through PostgreSQL itself: see db.ts.
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { sessionCookie } from "./cookies.ts";

const env = process.env;
const site = () => env.SITE_URL || "http://localhost:3000";
export const supabaseUrl = () => env.SUPABASE_URL || "http://localhost:54321";
/** Gives every right. It stays on this server: the browser never talks to Supabase. */
export const secretKey = () => env.SUPABASE_SECRET_KEY || "";

const shared = globalThis as typeof globalThis & { hertzSupabase?: SupabaseClient };
/** In the name of the site: files, demo accounts, and the signatures of the sessions. */
export const supabase = () => (shared.hertzSupabase ??= createClient(supabaseUrl(), secretKey(), { auth: { persistSession: false, autoRefreshToken: false } }));

/**
 * In the name of one browser: it reads and writes the session in the cookies.
 * Supabase counts the attempts of each visitor, so it has to know who asks.
 */
export const authOf = (cookies: CookieMethodsServer, visitor: { address: string | null, userAgent: string | null }) =>
  createServerClient(supabaseUrl(), secretKey(), {
    cookies,
    cookieOptions: sessionCookie(site()),
    global: { headers: { ...(visitor.address && { "sb-forwarded-for": visitor.address }), ...(visitor.userAgent && { "user-agent": visitor.userAgent.slice(0, 300) }) } },
  }).auth;
