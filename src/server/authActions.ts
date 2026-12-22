"use server";

import { redirect } from "next/navigation";
import type { Text } from "@/i18n";
import { getLang } from "@/i18n/server";
import { enter, getAccount } from "./account";
import { accounts } from "./core/db.ts";
import { checkPassword, hashPassword, isLeaked, MAX_LENGTH, MIN_LENGTH } from "./core/passwords.ts";
import { hashOf, newToken, unseal } from "./core/secrets.ts";
import { closeOtherSessions } from "./core/sessions.ts";
import { stepOf } from "./core/totp.ts";
import { isOurForm } from "./formToken";
import { forgive, isAllowed, visitor } from "./limits";
import { live } from "./live";
import { sendLink } from "./mail";

/** field: the one to correct. */
export type FormState = { error?: Text; field?: "name" | "email" | "password" | "code"; notice?: Text; email?: string; name?: string; unconfirmed?: boolean };

const field = (form: FormData, name: string) => String(form.get(name) ?? "");
const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length < 255;
const TOO_MANY: Text = "Too many attempts. Wait a few minutes and try again.";
const OLD_PAGE: Text = "This page was open for too long. Reload it and try again.";
const SENT: Text = "Check your inbox. If this address can be used, a link is on its way.";

/** Writes the link of an email. Older ones of the same kind stop working. */
async function mailLink(kind: "confirm" | "reset", id: string, email: string) {
  const token = newToken();
  await accounts("delete from auth.mail_link where expires_at < now() or (id_account = $1 and kind = $2)", [id, kind]);
  await accounts("insert into auth.mail_link (token_hash, id_account, kind, expires_at) values ($1, $2, $3, now() + interval '1 hour')", [hashOf(token), id, kind]);
  sendLink(kind, email, token, await getLang());
}
const find = async (email: string) => (await accounts<{ id: string, password_hash: string | null, isConfirmed: boolean }>(
  `select id, password_hash, confirmed_at is not null as "isConfirmed" from auth.account where email = $1`, [email]))[0];
async function badPassword(password: string): Promise<Text | null> {
  if (password.length < MIN_LENGTH) return "The password needs at least 10 characters.";
  if (password.length > MAX_LENGTH) return "The password is too long.";
  return (await isLeaked(password)) ? "This password was found in a data leak. Choose another one." : null;
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email").trim().toLowerCase();
  if (!(await isOurForm(form))) return { email, error: OLD_PAGE };
  if (!isEmail(email)) return { email, field: "email", error: "Enter a valid email address." };
  const from = await visitor();

  if (field(form, "intent") === "resend") {
    if (!isAllowed([`mail:${from}`, 15, 60], [`mail:${email}`, 4, 60])) return { email, error: TOO_MANY };
    // The answer is the same for every address: it must not tell which ones have an account.
    const account = await find(email);
    if (account && !account.isConfirmed) await mailLink("confirm", account.id, email);
    return { email, notice: SENT };
  }
  // Per address and place first, so that a stranger cannot lock somebody out.
  const own = `login:${from}:${email}`;
  if (!isAllowed([own, 8, 15], [`login:${from}`, 60, 15], [`login:${email}`, 100, 60])) return { email, error: TOO_MANY };
  const password = field(form, "password").slice(0, MAX_LENGTH + 1);
  const account = await find(email);
  const { isRight, isOld } = await checkPassword(password, account?.password_hash ?? null);
  if (!account || !isRight) return { email, field: "password", error: "The email address or the password is not correct." };
  if (!account.isConfirmed) return { email, unconfirmed: true, field: "email", error: "Confirm your email address first." };
  if (isOld) await accounts("update auth.account set password_hash = $2 where id = $1", [account.id, await hashPassword(password)]);
  forgive(own);
  await enter(account.id);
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
  if (password.length >= MIN_LENGTH && (new Set(words).size < 5 || own.some((part) => words.includes(part)))) {
    return { ...filled, field: "password", error: "This password is too easy to guess. Do not use your name, or the same characters again and again." };
  }
  if (!isAllowed([`signup:${await visitor()}`, 30, 60], [`mail:${email}`, 4, 60])) return { ...filled, error: TOO_MANY };
  const problem = await badPassword(password);
  if (problem) return { ...filled, field: "password", error: problem };

  // An address that already has an account gets the same answer as a new one.
  const hash = await hashPassword(password);
  const account = await find(email);
  if (account?.isConfirmed) return { notice: SENT, email };
  // Never confirmed: the last person who asks starts again, with their own password.
  if (account) await accounts("delete from auth.account where id = $1 and confirmed_at is null", [account.id]);
  const [{ free }] = await accounts<{ free: boolean }>("select public.is_name_free($1) as free", [name]);
  if (!free) return { ...filled, field: "name", error: "This name is already taken." };
  try {
    const [{ id }] = await accounts<{ id: string }>("select auth.create_account($1, $2, $3, '', false) as id", [email, hash, name]);
    await mailLink("confirm", id, email);
  } catch (error) {
    console.error("signUp:", error);
    return { ...filled, error: "The account could not be created. Try again." };
  }
  return { notice: SENT, email };
}

export async function askReset(_: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email").trim().toLowerCase();
  if (!(await isOurForm(form))) return { email, error: OLD_PAGE };
  if (!isEmail(email)) return { email, field: "email", error: "Enter a valid email address." };
  if (!isAllowed([`mail:${await visitor()}`, 15, 60], [`mail:${email}`, 4, 60])) return { email, error: TOO_MANY };
  const account = await find(email);
  if (account?.isConfirmed) await mailLink("reset", account.id, email);
  return { email, notice: SENT };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  if (!(await isOurForm(form))) return { error: OLD_PAGE };
  const { account, status } = await getAccount();
  if (!account?.mayReset) redirect("/forgot"); // only just after the link of the email
  if (status === "second") redirect("/verify?next=/reset");
  const password = field(form, "password");
  const problem = await badPassword(password);
  if (problem) return { field: "password", error: problem };
  await accounts("update auth.account set password_hash = $2 where id = $1", [account.id, await hashPassword(password)]);
  await accounts("update auth.session set may_reset_until = null where id = $1", [account.session]);
  live.signOut((await closeOtherSessions(account)).map(({ id }) => `s:${id}`));
  redirect("/conversations");
}

export async function verifyCode(_: FormState, form: FormData): Promise<FormState> {
  if (!(await isOurForm(form))) return { error: OLD_PAGE };
  const { account } = await getAccount();
  if (!account?.hasSecondFactor) redirect("/login");
  if (!isAllowed([`code:${account.id}`, 8, 15])) return { error: TOO_MANY };
  const [{ totp_secret: secret }] = await accounts<{ totp_secret: string }>("select totp_secret from auth.account where id = $1", [account.id]);
  const step = stepOf(unseal(secret), field(form, "code").replace(/\s/g, ""));
  // A code works once: whoever reads it over a shoulder comes too late.
  const [accepted] = step === null ? [] : await accounts("update auth.account set totp_last = $2 where id = $1 and totp_last < $2 returning id", [account.id, step]);
  if (!accepted) return { field: "code", error: "This code is not correct. Wait for the next one and try again." };
  await accounts("update auth.session set second_step = true where id = $1", [account.session]);
  redirect(field(form, "next") === "/reset" ? "/reset" : "/conversations");
}
