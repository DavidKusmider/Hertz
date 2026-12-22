// Sign-in with another service: OAuth 2.0, with "state" against forged answers
// and PKCE so that a stolen code is useless.
import { createHash } from "node:crypto";
import { newToken } from "./core/secrets.ts";
import { siteUrl } from "@/utils/env";

const env = process.env;

export type Visitor = { subject: string, email: string | null, name: string, picture: string };
type Read = (path: string) => Promise<any>;
type Service = {
  id: "google" | "github" | "linkedin" | "facebook";
  label: string;
  keys: () => [id: string | undefined, secret: string | undefined];
  authorize: () => string;
  token: () => string;
  scope: string;
  hasPkce: boolean;
  /** The email only counts when the service has checked it: it can open an existing account. */
  read: (get: Read) => Promise<Visitor>;
};

// GitHub Enterprise has the same pages on another address.
const github = () => env.GITHUB_URL || "https://github.com";
const githubApi = () => (env.GITHUB_URL ? `${env.GITHUB_URL}/api/v3` : "https://api.github.com");
const META = "v23.0";

/** What Google and LinkedIn both answer (OpenID Connect). */
const readOpenId = (address: string) => async (get: Read): Promise<Visitor> => {
  const user = await get(address);
  return { subject: user.sub, email: user.email && String(user.email_verified) === "true" ? user.email : null, name: user.name ?? "", picture: user.picture ?? "" };
};

const services: Service[] = [
  {
    id: "google", label: "Google", keys: () => [env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET],
    authorize: () => "https://accounts.google.com/o/oauth2/v2/auth", token: () => "https://oauth2.googleapis.com/token",
    scope: "openid email profile", hasPkce: true, read: readOpenId("https://openidconnect.googleapis.com/v1/userinfo"),
  },
  {
    id: "github", label: "GitHub", keys: () => [env.GITHUB_CLIENT_ID, env.GITHUB_CLIENT_SECRET],
    authorize: () => `${github()}/login/oauth/authorize`, token: () => `${github()}/login/oauth/access_token`,
    scope: "read:user user:email", hasPkce: true,
    read: async (get) => {
      const [user, emails] = await Promise.all([get(`${githubApi()}/user`), get(`${githubApi()}/user/emails`)]);
      const email = emails.find((one: { primary: boolean, verified: boolean }) => one.primary && one.verified)?.email ?? null;
      return { subject: String(user.id), email, name: user.login, picture: user.avatar_url ?? "" };
    },
  },
  {
    id: "linkedin", label: "LinkedIn", keys: () => [env.LINKEDIN_CLIENT_ID, env.LINKEDIN_CLIENT_SECRET],
    authorize: () => "https://www.linkedin.com/oauth/v2/authorization", token: () => "https://www.linkedin.com/oauth/v2/accessToken",
    scope: "openid email profile", hasPkce: false, read: readOpenId("https://api.linkedin.com/v2/userinfo"),
  },
  {
    id: "facebook", label: "Facebook", keys: () => [env.FACEBOOK_CLIENT_ID, env.FACEBOOK_CLIENT_SECRET],
    authorize: () => `https://www.facebook.com/${META}/dialog/oauth`, token: () => `https://graph.facebook.com/${META}/oauth/access_token`,
    scope: "email public_profile", hasPkce: false,
    // Facebook does not say whether it has checked the address: it is not used.
    read: async (get) => {
      const user = await get(`https://graph.facebook.com/${META}/me?fields=id,name,picture.type(large)`);
      return { subject: user.id, email: null, name: user.name ?? "", picture: user.picture?.data?.url ?? "" };
    },
  },
];
export type ServiceId = Service["id"];

/** A button shows when the client ID is set. */
export const activeServices = () => services.filter(({ keys }) => keys()[0]);
export const findService = (id: unknown) => activeServices().find((service) => service.id === id);

/** The same address for every service. It has not changed since the first version. */
const callback = () => `${siteUrl()}/auth/v1/callback`;

export type Trip = { service: string, state: string, verifier: string };

/** Where to send the browser, and what to keep in a cookie until it comes back. */
export function leaveFor(service: Service): { address: string, trip: Trip } {
  const trip = { service: service.id, state: newToken(), verifier: newToken() };
  const address = new URL(service.authorize());
  const query: Record<string, string> = { client_id: service.keys()[0]!, redirect_uri: callback(), response_type: "code", scope: service.scope, state: trip.state };
  if (service.hasPkce) Object.assign(query, { code_challenge: createHash("sha256").update(trip.verifier).digest("base64url"), code_challenge_method: "S256" });
  Object.entries(query).forEach(([name, value]) => address.searchParams.set(name, value));
  return { address: address.href, trip };
}

async function call(address: string, options: RequestInit = {}) {
  const answer = await fetch(address, { ...options, headers: { accept: "application/json", "user-agent": "Hertz", ...options.headers }, signal: AbortSignal.timeout(10_000) });
  if (!answer.ok) throw new Error(`${new URL(address).host} answered ${answer.status}`);
  return answer.json();
}

/** Exchanges the code for the identity. Nothing of the service is kept afterwards. */
export async function comeBack(service: Service, code: string, trip: Trip): Promise<Visitor> {
  const [id, secret] = service.keys();
  const body = new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: callback(), client_id: id!, client_secret: secret ?? "" });
  if (service.hasPkce) body.set("code_verifier", trip.verifier);
  const { access_token: token } = await call(service.token(), { method: "POST", body });
  if (typeof token !== "string") throw new Error(`${service.label} refused the code`);
  const visitor = await service.read((address) => call(address, { headers: { authorization: `Bearer ${token}` } }));
  if (!visitor.subject || visitor.subject === "undefined") throw new Error(`${service.label} gave no identity`);
  return visitor;
}
