import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { siteUrl } from "@/utils/env";
import { generateUserKeyPair, isMatchingPair, legacyPrivateKeyCookie, privateKeyCookie } from "@/utils/userKeys";

const KEY_LIFETIME = 365 * 24 * 60 * 60; // seconds

/** Only allows a page of this site, never another address. */
const localTarget = (next: string | null) => {
  const home = new URL("/", siteUrl());
  try {
    const target = new URL(next ?? "/conversations", home);
    return target.origin === home.origin ? target : home;
  } catch {
    return home;
  }
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const failure = NextResponse.redirect(`${siteUrl()}/error`);
  if (!code) return failure;

  const cookieStore = cookies();
  const supabase = createClient(cookieStore);
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("Sign-in failed:", error.message);
    return failure;
  }

  const userId = data.user.id;
  const { data: profile } = await supabase.from("users").select("public_key").eq("id", userId).single();

  // Keep the key pair of this device when it is still the current one.
  // A new pair makes all earlier messages unreadable.
  const known = [privateKeyCookie(userId), legacyPrivateKeyCookie].map((name) => cookieStore.get(name)?.value);
  let privateKey = known.find((key) => key && profile?.public_key && isMatchingPair(key, profile.public_key));

  if (!privateKey) {
    const pair = generateUserKeyPair();
    const { error: saveError } = await supabase.from("users").update({ public_key: pair.publicKey }).eq("id", userId);
    if (saveError) {
      console.error("Saving the public key failed:", saveError.message);
      return failure;
    }
    privateKey = pair.privateKey;
  }

  const response = NextResponse.redirect(localTarget(searchParams.get("next")));
  response.cookies.set(privateKeyCookie(userId), privateKey, {
    path: "/",
    maxAge: KEY_LIFETIME,
    httpOnly: true,
    sameSite: "lax",
    secure: siteUrl().startsWith("https:"),
  });
  return response;
}
