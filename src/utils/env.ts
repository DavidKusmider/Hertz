// Read through a variable so that Next.js does not freeze the values at build
// time: one Docker image can then run anywhere.
const env = process.env;

/** Address of the site, without a trailing slash. */
export const siteUrl = () => (env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
