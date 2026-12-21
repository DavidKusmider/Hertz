import { cache } from "react";
import { createClient } from "@/utils/supabase/server";

const aalOf = (token?: string) => {
  try {
    return JSON.parse(Buffer.from(token!.split(".")[1], "base64url").toString()).aal;
  } catch {
    return null;
  }
};

/** The signed-in person. "second": their authenticator code is still missing. */
export const getAccount = cache(async () => {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { user: null, factorId: null, status: "none" as const };
  const { data: { session } } = await supabase.auth.getSession();
  const factorId = user.factors?.find((factor) => factor.status === "verified")?.id ?? null;
  const status = factorId && aalOf(session?.access_token) !== "aal2" ? ("second" as const) : ("ok" as const);
  return { user, factorId, status };
});
