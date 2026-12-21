/** Scripts of the page cannot read the session. The name is also in socket.js. */
export const sessionCookie = (site: string) => ({
  name: "hertz-session",
  path: "/",
  httpOnly: true,
  sameSite: "lax" as const,
  secure: site.startsWith("https:"),
});
