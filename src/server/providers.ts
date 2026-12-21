const env = process.env;

/** Sign-in with another service. A button shows when its client ID is set. */
const providers = [
  { id: "google", label: "Google", on: () => env.GOOGLE_CLIENT_ID },
  { id: "github", label: "GitHub", on: () => env.GITHUB_CLIENT_ID },
  { id: "linkedin_oidc", label: "LinkedIn", on: () => env.LINKEDIN_CLIENT_ID },
  { id: "facebook", label: "Facebook", on: () => env.FACEBOOK_CLIENT_ID },
] as const;

export type ProviderId = (typeof providers)[number]["id"];
export const activeProviders = () => providers.filter((provider) => provider.on()).map(({ id, label }) => ({ id, label }));
