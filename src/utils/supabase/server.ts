import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { siteUrl, supabaseAnonKey, supabaseUrl } from "@/utils/env";
import { sessionCookie } from "./cookie";

/** Talks to Supabase as the person who sent this request. */
export function createClient() {
  const store = cookies();
  return createServerClient(supabaseUrl(), supabaseAnonKey(), {
    cookieOptions: sessionCookie(siteUrl()),
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Pages cannot set cookies: the middleware has already done it.
        }
      },
    },
  });
}
