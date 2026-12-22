// Sign-in with another service. Supabase keeps the keys and talks to the service.
import { secretKey, supabaseUrl } from "./core/supabase.ts";

const services = [
  { id: "google", label: "Google" },
  { id: "github", label: "GitHub" },
  { id: "linkedin_oidc", label: "LinkedIn" },
  { id: "facebook", label: "Facebook" },
] as const;

let known: { until: number, ids: string[] } = { until: 0, ids: [] };
/** A button shows by itself when the service is turned on in Supabase, one minute later at most. */
export async function activeServices() {
  if (known.until < Date.now()) {
    try {
      const answer = await fetch(`${supabaseUrl()}/auth/v1/settings`, { headers: { apikey: secretKey() }, cache: "no-store", signal: AbortSignal.timeout(3000) });
      if (!answer.ok) throw new Error(`status ${answer.status}`);
      const { external } = await answer.json();
      known = { until: Date.now() + 60_000, ids: Object.keys(external).filter((id) => external[id]) };
    } catch (error) {
      console.error("Supabase did not give the list of sign-in services:", (error as Error).message);
      known.until = Date.now() + 5000;
    }
  }
  return services.filter(({ id }) => known.ids.includes(id));
}
export const findService = async (id: unknown) => (await activeServices()).find((service) => service.id === id);

/** On a local stack, the browser does not reach Supabase at the same address as this server. */
export const forBrowser = (address: string) => address.replace(supabaseUrl(), process.env.SUPABASE_PUBLIC_URL || supabaseUrl());
