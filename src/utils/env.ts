// Read through a variable so that Next.js does not freeze the values at build
// time: one Docker image can then run anywhere.
const env = process.env;

/** Address used by the server. Inside Docker it differs from the public one. */
export const supabaseUrl = () => env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL!;
/** Address used by the browser during the GitHub sign-in. */
export const supabasePublicUrl = () => env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL!;
export const supabaseAnonKey = () => env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
/** Address of the site itself, without a trailing slash. */
export const siteUrl = () => (env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
