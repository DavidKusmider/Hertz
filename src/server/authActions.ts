"use server";

import { redirect } from "next/navigation";
import type { Text } from "@/i18n";
import { getLang } from "@/i18n/server";
import { createClient } from "@/utils/supabase/server";
import { getAccount } from "./account";

export type FormState = { error?: Text; notice?: Text; email?: string; name?: string; unconfirmed?: boolean };

const field = (form: FormData, name: string) => String(form.get(name) ?? "");
const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length < 255;
const TOO_MANY: Text = "Too many attempts. Wait a few minutes and try again.";
const SENT: Text = "Check your inbox. If this address can be used, a link is on its way.";

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email").trim().toLowerCase();
  if (!isEmail(email)) return { email, error: "Enter a valid email address." };
  const auth = createClient().auth;

  if (field(form, "intent") === "resend") {
    const { error } = await auth.resend({ type: "signup", email });
    return error?.status === 429 ? { email, error: TOO_MANY } : { email, notice: SENT };
  }
  const { data, error } = await auth.signInWithPassword({ email, password: field(form, "password") });
  if (error) {
    if (error.code === "email_not_confirmed") return { email, unconfirmed: true, error: "Confirm your email address first." };
    if (error.status === 429) return { email, error: TOO_MANY };
    if (error.code !== "invalid_credentials") console.error("signIn:", error.message);
    return { email, error: "The email address or the password is not correct." };
  }
  redirect(data.user.factors?.some((factor) => factor.status === "verified") ? "/verify" : "/conversations");
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email").trim().toLowerCase();
  const name = field(form, "name").trim();
  const password = field(form, "password");
  const filled = { email, name };
  if (name.length < 2 || name.length > 30) return { ...filled, error: "The name needs 2 to 30 characters." };
  if (!isEmail(email)) return { ...filled, error: "Enter a valid email address." };
  if (password.length < 10) return { ...filled, error: "The password needs at least 10 characters." };
  if (Buffer.byteLength(password) > 72) return { ...filled, error: "The password is too long." };

  const db = createClient();
  const { data: free } = await db.rpc("is_name_free", { name });
  if (free === false) return { ...filled, error: "This name is already taken." };
  const { error } = await db.auth.signUp({ email, password, options: { data: { user_name: name, locale: getLang() } } });
  if (error?.status === 429) return { ...filled, error: TOO_MANY };
  // An address that already has an account gets the same answer as a new one.
  if (error && error.code !== "user_already_exists") {
    console.error("signUp:", error.message);
    return { ...filled, error: "The account could not be created. Try again." };
  }
  return { notice: SENT, email };
}

export async function askReset(_: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email").trim().toLowerCase();
  if (!isEmail(email)) return { email, error: "Enter a valid email address." };
  const { error } = await createClient().auth.resetPasswordForEmail(email);
  if (error?.status === 429) return { email, error: TOO_MANY };
  if (error) console.error("askReset:", error.message);
  return { email, notice: SENT };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const { user, status } = await getAccount();
  if (!user) redirect("/forgot");
  if (status === "second") redirect("/verify?next=/reset");
  const password = field(form, "password");
  if (password.length < 10) return { error: "The password needs at least 10 characters." };
  if (Buffer.byteLength(password) > 72) return { error: "The password is too long." };
  const auth = createClient().auth;
  const { error } = await auth.updateUser({ password });
  if (error?.code === "same_password") return { error: "Choose a password that is different from the current one." };
  if (error) {
    console.error("resetPassword:", error.message);
    return { error: "Something went wrong. Try again." };
  }
  await auth.signOut({ scope: "others" });
  redirect("/conversations");
}

export async function verifyCode(_: FormState, form: FormData): Promise<FormState> {
  const { user, factorId } = await getAccount();
  if (!user || !factorId) redirect("/login");
  const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId, code: field(form, "code").replace(/\s/g, "") });
  if (error?.status === 429) return { error: TOO_MANY };
  if (error) return { error: "This code is not correct. Wait for the next one and try again." };
  redirect(field(form, "next") === "/reset" ? "/reset" : "/conversations");
}
