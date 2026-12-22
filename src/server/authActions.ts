"use server";

import { redirect } from "next/navigation";
import type { Text } from "@/i18n";
import { getLang } from "@/i18n/server";
import { createClient } from "@/utils/supabase/server";
import { getAccount } from "./account";
import { isOurForm } from "./formToken";
import { forgive, isAllowed, visitor } from "./limits";

/** field: the one to correct. */
export type FormState = { error?: Text; field?: "name" | "email" | "password" | "code"; notice?: Text; email?: string; name?: string; unconfirmed?: boolean };

const field = (form: FormData, name: string) => String(form.get(name) ?? "");
const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length < 255;
const TOO_MANY: Text = "Too many attempts. Wait a few minutes and try again.";
const OLD_PAGE: Text = "This page was open for too long. Reload it and try again.";
const SENT: Text = "Check your inbox. If this address can be used, a link is on its way.";

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email").trim().toLowerCase();
  if (!isOurForm(form)) return { email, error: OLD_PAGE };
  if (!isEmail(email)) return { email, field: "email", error: "Enter a valid email address." };
  const auth = createClient().auth;
  const from = visitor();

  if (field(form, "intent") === "resend") {
    if (!isAllowed([`mail:${from}`, 15, 60], [`mail:${email}`, 4, 60])) return { email, error: TOO_MANY };
    // The answer is the same for every address: it must not tell which ones have an account.
    const { error } = await auth.resend({ type: "signup", email });
    if (error) console.error("resend:", error.message);
    return { email, notice: SENT };
  }
  // Per address and place first, so that a stranger cannot lock somebody out.
  const own = `login:${from}:${email}`;
  if (!isAllowed([own, 8, 15], [`login:${from}`, 60, 15], [`login:${email}`, 100, 60])) return { email, error: TOO_MANY };
  const { data, error } = await auth.signInWithPassword({ email, password: field(form, "password") });
  if (error) {
    if (error.code === "email_not_confirmed") return { email, unconfirmed: true, field: "email", error: "Confirm your email address first." };
    if (error.status === 429) return { email, error: TOO_MANY };
    if (error.code !== "invalid_credentials") console.error("signIn:", error.message);
    return { email, field: "password", error: "The email address or the password is not correct." };
  }
  forgive(own);
  redirect(data.user.factors?.some((factor) => factor.status === "verified") ? "/verify" : "/conversations");
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email").trim().toLowerCase();
  const name = field(form, "name").trim();
  const password = field(form, "password");
  const filled = { email, name };
  if (!isOurForm(form)) return { ...filled, error: OLD_PAGE };
  if (name.length < 2 || name.length > 30) return { ...filled, field: "name", error: "The name needs 2 to 30 characters." };
  if (!isEmail(email)) return { ...filled, field: "email", error: "Enter a valid email address." };
  if (password.length < 10) return { ...filled, field: "password", error: "The password needs at least 10 characters." };
  if (Buffer.byteLength(password) > 72) return { ...filled, field: "password", error: "The password is too long." };
  const words = password.toLowerCase();
  const own = [email.split("@")[0], name.toLowerCase()].filter((part) => part.length > 3);
  if (new Set(words).size < 5 || own.some((part) => words.includes(part))) {
    return { ...filled, field: "password", error: "This password is too easy to guess. Do not use your name, or the same characters again and again." };
  }
  if (!isAllowed([`signup:${visitor()}`, 30, 60], [`mail:${email}`, 4, 60])) return { ...filled, error: TOO_MANY };

  const db = createClient();
  const { data: free } = await db.rpc("is_name_free", { name });
  if (free === false) return { ...filled, field: "name", error: "This name is already taken." };
  const { error } = await db.auth.signUp({ email, password, options: { data: { user_name: name, locale: getLang() } } });
  if (error?.code === "weak_password") return { ...filled, field: "password", error: "This password was found in a data leak. Choose another one." };
  // An address that already has an account gets the same answer as a new one.
  if (error && !["user_already_exists", "over_email_send_rate_limit"].includes(error.code ?? "")) {
    console.error("signUp:", error.message);
    return { ...filled, error: "The account could not be created. Try again." };
  }
  return { notice: SENT, email };
}

export async function askReset(_: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email").trim().toLowerCase();
  if (!isOurForm(form)) return { email, error: OLD_PAGE };
  if (!isEmail(email)) return { email, field: "email", error: "Enter a valid email address." };
  if (!isAllowed([`mail:${visitor()}`, 15, 60], [`mail:${email}`, 4, 60])) return { email, error: TOO_MANY };
  const { error } = await createClient().auth.resetPasswordForEmail(email);
  if (error) console.error("askReset:", error.message);
  return { email, notice: SENT };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  if (!isOurForm(form)) return { error: OLD_PAGE };
  const { user, status } = await getAccount();
  if (!user) redirect("/forgot");
  if (status === "second") redirect("/verify?next=/reset");
  const password = field(form, "password");
  if (password.length < 10) return { field: "password", error: "The password needs at least 10 characters." };
  if (Buffer.byteLength(password) > 72) return { field: "password", error: "The password is too long." };
  const auth = createClient().auth;
  const { error } = await auth.updateUser({ password });
  if (error?.code === "weak_password") return { field: "password", error: "This password was found in a data leak. Choose another one." };
  if (error?.code === "same_password") return { field: "password", error: "Choose a password that is different from the current one." };
  if (error) {
    console.error("resetPassword:", error.message);
    return { error: "Something went wrong. Try again." };
  }
  await auth.signOut({ scope: "others" });
  redirect("/conversations");
}

export async function verifyCode(_: FormState, form: FormData): Promise<FormState> {
  if (!isOurForm(form)) return { error: OLD_PAGE };
  const { user, factorId } = await getAccount();
  if (!user || !factorId) redirect("/login");
  if (!isAllowed([`code:${user.id}`, 8, 15])) return { error: TOO_MANY };
  const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId, code: field(form, "code").replace(/\s/g, "") });
  if (error?.status === 429) return { error: TOO_MANY };
  if (error) return { field: "code", error: "This code is not correct. Wait for the next one and try again." };
  redirect(field(form, "next") === "/reset" ? "/reset" : "/conversations");
}
