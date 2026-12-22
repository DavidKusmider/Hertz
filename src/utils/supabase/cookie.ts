const isSecure = (site: string) => site.startsWith("https:");
/** "__Host-": the browser refuses this cookie from another subdomain, or without HTTPS. */
const prefix = (site: string) => (isSecure(site) ? "__Host-" : "");

/** Scripts of the page cannot read the session. The name is also in socket.js. */
export const sessionCookie = (site: string) => ({
  name: `${prefix(site)}hertz-session`,
  path: "/",
  httpOnly: true,
  sameSite: "lax" as const,
  secure: isSecure(site),
});
/** The secret behind the token of our forms: src/server/formToken.ts. */
export const formCookie = (site: string) => `${prefix(site)}hertz-form`;
