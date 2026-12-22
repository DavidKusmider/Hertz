"use server";

import { redirect } from "next/navigation";
import type { Text } from "@/i18n";
import { getLang } from "@/i18n/server";
import { browserAuth, closeOtherSessions, getAccount } from "./account";
import { accounts } from "./core/db.ts";
import { isOurForm } from "./formToken";
import { forgive, isAllowed, isNewCode, visitor } from "./limits";
import { live } from "./live";

/** field: the one to correct. */
export type FormState = { error?: Text; field?: "name" | "email" | "password" | "code"; notice?: Text; email?: string; name?: string; unconfirmed?: boolean };

const field = (form: FormData, name: string) => String(form.get(name) ?? "");
const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length < 255;
const TOO_MANY: Text = "Too many attempts. Wait a few minutes and try again.";
const OLD_PAGE: Text = "This page was open for too long. Reload it and try again.";
const SENT: Text = "Check your inbox. If this address can be used, a link is on its way.";

const PWNED: Text = "This password was found in a data leak. Choose another one.";
/** Supabase uses bcrypt, which ignores everything after 72 bytes. */
const badLength = (password: string): Text | null =>
  password.length < 10 ? "The password needs at least 10 characters." : Buffer.byteLength(password) > 72 ? "The password is too long." : null;

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email").trim().toLowerCase();
  if (!(await isOurForm(form))) return { email, error: OLD_PAGE };
  if (!isEmail(email)) return { email, field: "email", error: "Enter a valid email address." };
  const from = await visitor();

  if (field(form, "intent") === "resend") {
    if (!isAllowed([`mail:${from}`, 15, 60], [`mail:${email}`, 4, 60])) return { email, error: TOO_MANY };
    // The answer is the same for every address: it must not tell which ones have an account.
    const { error } = await (await browserAuth()).resend({ type: "signup", email });
    if (error) console.error("resend:", error.message);
    return { email, notice: SENT };
  }
  // Per address and place first, so that a stranger cannot lock somebody out.
  const own = `login:${from}:${email}`;
  if (!isAllowed([own, 8, 15], [`login:${from}`, 60, 15], [`login:${email}`, 100, 60])) return { email, error: TOO_MANY };
  const { error } = await (await browserAuth()).signInWithPassword({ email, password: field(form, "password") });
  if (error) {
    if (error.code === "email_not_confirmed") return { email, unconfirmed: true, field: "email", error: "Confirm your email address first." };
    if (error.status === 429) return { email, error: TOO_MANY };
    if (error.code !== "invalid_credentials") console.error("signIn:", error.message);
    return { email, field: "password", error: "The email address or the password is not correct." };
  }
  forgive(own);
  redirect("/conversations"); // which asks for the second step when there is one
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email").trim().toLowerCase();
  const name = field(form, "name").trim();
  const password = field(form, "password");
  const filled = { email, name };
  if (!(await isOurForm(form))) return { ...filled, error: OLD_PAGE };
  if (name.length < 2 || name.length > 30) return { ...filled, field: "name", error: "The name needs 2 to 30 characters." };
  if (!isEmail(email)) return { ...filled, field: "email", error: "Enter a valid email address." };
  const words = password.toLowerCase();
  const own = [email.split("@")[0], name.toLowerCase()].filter((part) => part.length > 3);
  if (password.length >= 10 && (new Set(words).size < 5 || own.some((part) => words.includes(part)))) {
    return { ...filled, field: "password", error: "This password is too easy to guess. Do not use your name, or the same characters again and again." };
  }
  if (!isAllowed([`signup:${await visitor()}`, 30, 60], [`mail:${email}`, 4, 60])) return { ...filled, error: TOO_MANY };
  const problem = badLength(password);
  if (problem) return { ...filled, field: "password", error: problem };

  // Never confirmed: the last person who asks starts again, with their own password.
  await accounts("select hertz_internal.forget_unconfirmed($1)", [email]);
  const [{ free }] = await accounts<{ free: boolean }>("select public.is_name_free($1) as free", [name]);
  if (!free) return { ...filled, field: "name", error: "This name is already taken." };
  // An address that already has an account gets the same answer as a new one.
  const { error } = await (await browserAuth()).signUp({ email, password, options: { data: { user_name: name, locale: await getLang() } } });
  if (error?.code === "weak_password") return { ...filled, field: "password", error: PWNED };
  if (error && error.code !== "user_already_exists") {
    console.error("signUp:", error.message);
    return { ...filled, error: "The account could not be created. Try again." };
  }
  return { notice: SENT, email };
}

export async function askReset(_: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email").trim().toLowerCase();
  if (!(await isOurForm(form))) return { email, error: OLD_PAGE };
  if (!isEmail(email)) return { email, field: "email", error: "Enter a valid email address." };
  if (!isAllowed([`mail:${await visitor()}`, 15, 60], [`mail:${email}`, 4, 60])) return { email, error: TOO_MANY };
  const { error } = await (await browserAuth()).resetPasswordForEmail(email);
  if (error) console.error("askReset:", error.message);
  return { email, notice: SENT };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  if (!(await isOurForm(form))) return { error: OLD_PAGE };
  const { account, status } = await getAccount();
  if (!account?.mayReset) redirect("/forgot"); // only just after the link of the email
  if (status === "second") redirect("/verify?next=/reset");
  const password = field(form, "password");
  const problem = badLength(password);
  if (problem) return { field: "password", error: problem };
  const auth = await browserAuth();
  const { error } = await auth.updateUser({ password });
  if (error?.code === "weak_password") return { field: "password", error: PWNED };
  if (error?.code === "same_password") return { field: "password", error: "Choose a password that is different from the current one." };
  if (error) {
    console.error("resetPassword:", error.message);
    return { error: "Something went wrong. Try again." };
  }
  await closeOtherSessions(account, auth);
  redirect("/conversations");
}

export async function verifyCode(_: FormState, form: FormData): Promise<FormState> {
  if (!(await isOurForm(form))) return { error: OLD_PAGE };
  const { account } = await getAccount();
  if (!account?.hasSecondFactor) redirect("/login");
  if (!isAllowed([`code:${account.id}`, 8, 15])) return { error: TOO_MANY };
  const code = field(form, "code").replace(/\s/g, "");
  const auth = await browserAuth();
  const factorId = (await auth.mfa.listFactors()).data?.totp[0]?.id;
  // A code works once: whoever reads it over a shoulder comes too late.
  const { error } = factorId && isNewCode(account.id, code) ? await auth.mfa.challengeAndVerify({ factorId, code }) : { error: true };
  if (error) return { field: "code", error: "This code is not correct. Wait for the next one and try again." };
  redirect(field(form, "next") === "/reset" ? "/reset" : "/conversations");
}
