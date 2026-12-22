const isSecure = (site: string) => site.startsWith("https:");
/** "__Host-": the browser refuses this cookie from another subdomain, or without HTTPS. */
const prefix = (site: string) => (isSecure(site) ? "__Host-" : "");
const settings = (site: string) => ({ path: "/", httpOnly: true, sameSite: "lax" as const, secure: isSecure(site) });

/** The tokens of Supabase, cut into parts when they are long. Scripts of the page cannot read them. */
export const sessionCookie = (site: string) => ({ name: `${prefix(site)}hertz-session`, ...settings(site) });
/** The secret behind the token of our forms: src/server/formToken.ts. */
export const formCookie = (site: string) => ({ name: `${prefix(site)}hertz-form`, ...settings(site) });
