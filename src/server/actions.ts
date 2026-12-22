"use server";

import type { Text } from "@/i18n";
import type { DeviceSession, MessageRow, Notification } from "@/types";
import { browserAuth, closeOtherSessions, forgetCookie, getAccount } from "./account";
import { asPerson, refusedBy, type Db } from "./core/db.ts";
import type { Account } from "./core/sessions.ts";
import { announce, MESSAGE, NOTIFICATION } from "./data";
import { isId } from "./files";
import { isAllowed, isNewCode } from "./limits";
import { live } from "./live";

// Every function goes through run(): signed in, second step included. Then the
// row level security rules of the database decide.

export type Result<T = object> = ({ error: null } & T) | { error: Text };

const EXPIRED = { error: "Your session has expired. Sign in again." } as const;
const FAILED = { error: "Something went wrong. Try again." } as const;
const TOO_MANY = { error: "Too many attempts. Wait a few minutes and try again." } as const;
const DONE = { error: null } as const;
function failed(label: string, error: { message: string }) {
  console.error(`${label}:`, error.message);
  return FAILED;
}
const MAX_CONTENT = 200_000;

/** One transaction. What the database refuses becomes a message for the person. */
async function run<T extends { error: Text | null }>(label: string, work: (db: Db, me: Account) => Promise<T>, refused?: (error: unknown) => Text | undefined): Promise<T | { error: Text }> {
  const { account, status } = await getAccount();
  if (!account || status !== "ok") return EXPIRED;
  try {
    return await asPerson(account, (db) => work(db, account));
  } catch (error) {
    const text = refused?.(error);
    if (text) return { error: text };
    return failed(label, error as Error);
  }
}
const membersOf = async (db: Db, groupId: string) =>
  (await db.rows<{ id_user: string }>("select id_user from user_group where id_group = $1", [groupId])).map((row) => row.id_user);
/** Everybody who shares a conversation with this person, and the person. */
const circle = async (db: Db, me: Account) => {
  const people = await db.rows<{ id_user: string }>("select distinct id_user from user_group where id_group in (select id_group from user_group where id_user = $1)", [me.id]);
  return Array.from(new Set([me.id, ...people.map((row) => row.id_user)]));
};
/** Shows the new state of a message to its conversation. */
async function show(db: Db, id: number) {
  const row = await db.one<MessageRow>(`${MESSAGE} where m.id = $1`, [id]);
  if (row) db.after(() => live.message(row.id_group, row));
}

// ------------------------------------------------------------------ messages

/** answers: the person whose message gets a reply. They receive a notification. */
export async function sendMessage(groupId: string, content: string, fileId: string | null, answers: string | null = null): Promise<Result<{ row: MessageRow }>> {
  if (!isId(groupId) || typeof content !== "string" || content.length > MAX_CONTENT || (fileId !== null && !isId(fileId)) || (answers !== null && !isId(answers))) return FAILED;
  return run("sendMessage", async (db, me) => {
    if (!isAllowed([`message:${me.id}`, 90, 1])) return TOO_MANY;
    const row = (await db.one<MessageRow>(
      "select id, id_group, id_user, content, created_at, edited_at, expires_at, '[]'::json as reaction from send_message($1, $2, $3, $4)", [groupId, content, fileId, answers]))!;
    db.after(() => live.message(groupId, row, true));
    return { error: null, row };
  });
}

/** New encrypted text, or null to delete the message for everyone. */
export async function changeMessage(id: number, content: string | null): Promise<Result> {
  if (!Number.isSafeInteger(id) || (content !== null && (typeof content !== "string" || content.length > MAX_CONTENT))) return FAILED;
  return run("changeMessage", async (db) => {
    if (!(await db.one("update message set content = $2 where id = $1 returning id", [id, content]))) return FAILED;
    await show(db, id);
    return DONE;
  });
}

/** One reaction per person. null takes it back. */
export async function react(id: number, content: string | null): Promise<Result> {
  if (!Number.isSafeInteger(id) || (content !== null && (typeof content !== "string" || content.length > 60_000))) return FAILED;
  return run("react", async (db, me) => {
    if (!isAllowed([`react:${me.id}`, 120, 1])) return TOO_MANY;
    if (content === null) await db.rows("delete from reaction where id_message = $1 and id_user = $2", [id, me.id]);
    else await db.rows("insert into reaction (id_message, content) values ($1, $2) on conflict (id_message, id_user) do update set content = excluded.content", [id, content]);
    await show(db, id);
    return DONE;
  });
}

export async function markRead(groupId: string, messageId: number): Promise<Result> {
  if (!isId(groupId) || !Number.isSafeInteger(messageId)) return FAILED;
  return run("markRead", async (db, me) => {
    await db.rows("update user_group set last_read = $3 where id_group = $1 and id_user = $2 and last_read < $3", [groupId, me.id, messageId]);
    db.after(() => live.changed([me.id]));
    return DONE;
  });
}

// ------------------------------------------------------------- conversations

export async function createGroup(name: string, people: string[]): Promise<Result<{ id: string }>> {
  const title = String(name ?? "").trim();
  if (!title || title.length > 80) return { error: "The name needs 1 to 80 characters." };
  if (!Array.isArray(people) || !people.length || people.length > 49 || !people.every(isId)) return { error: "Choose at least one person." };
  return run("createGroup", async (db, me) => {
    if (!isAllowed([`invite:${me.id}`, 60, 60])) return TOO_MANY;
    const { id } = (await db.one<{ id: string }>("select create_group($1, $2) as id", [title, people]))!;
    const everyone = [me.id, ...people];
    db.after(() => {
      live.join(everyone, id);
      live.changed(everyone);
    });
    return { error: null, id };
  });
}

export async function openDirect(person: string): Promise<Result<{ id: string }>> {
  if (!isId(person)) return FAILED;
  return run("openDirect", async (db, me) => {
    const { id } = (await db.one<{ id: string }>("select open_direct($1) as id", [person]))!;
    db.after(() => {
      live.join([me.id, person], id);
      live.changed([me.id, person]);
    });
    return { error: null, id };
  }, (error) => ((error as Error).message === "not_friend" ? "You can only write to friends. Send a request first." : undefined));
}

export async function addMember(groupId: string, person: string): Promise<Result> {
  if (!isId(groupId) || !isId(person)) return FAILED;
  return run("addMember", async (db, me) => {
    if (!isAllowed([`invite:${me.id}`, 60, 60])) return TOO_MANY;
    await db.rows("select add_member($1, $2)", [groupId, person]);
    const members = await membersOf(db, groupId);
    db.after(() => {
      live.join([person], groupId);
      live.changed(members);
    });
    return DONE;
  });
}

/** Name, description, emoji and colour. The picture has its own address: api/groups. */
export async function customizeGroup(groupId: string, look: { name: string, about: string, emoji: string, tint: number | null }): Promise<Result> {
  const [name, about, emoji] = [look?.name, look?.about, look?.emoji].map((value) => String(value ?? "").trim());
  if (!name || name.length > 80) return { error: "The name needs 1 to 80 characters." };
  const { tint } = look;
  if (!isId(groupId) || about.length > 200 || emoji.length > 12 || (tint !== null && ![0, 1, 2, 3, 4, 5].includes(tint))) return FAILED;
  return run("customizeGroup", async (db) => {
    await db.rows("select customize_group($1, $2, $3, $4, $5::smallint)", [groupId, name, about, emoji, tint]);
    db.after(() => live.groupChanged(groupId));
    return DONE;
  });
}

/** Only the owner names co-admins. */
export async function setAdmin(groupId: string, person: string, enabled: boolean): Promise<Result> {
  if (!isId(groupId) || !isId(person) || typeof enabled !== "boolean") return FAILED;
  return run("setAdmin", async (db) => {
    await db.rows("select set_admin($1, $2, $3)", [groupId, person, enabled]);
    const members = await membersOf(db, groupId);
    db.after(() => live.changed(members));
    return DONE;
  });
}

/** An admin removes somebody, or a member leaves. */
export async function removeMember(groupId: string, person: string): Promise<Result> {
  if (!isId(groupId) || !isId(person)) return FAILED;
  return run("removeMember", async (db) => {
    const members = await membersOf(db, groupId);
    if (!(await db.one("delete from user_group where id_group = $1 and id_user = $2 returning id", [groupId, person]))) return FAILED;
    db.after(() => {
      live.leave([person], groupId);
      live.changed(members);
    });
    return DONE;
  });
}

export async function deleteGroup(groupId: string): Promise<Result> {
  if (!isId(groupId)) return FAILED;
  return run("deleteGroup", async (db) => {
    if (!(await db.one('delete from "group" where id = $1 returning id', [groupId]))) return FAILED;
    db.after(() => live.closeGroup(groupId));
    return DONE;
  });
}

export async function setTimer(groupId: string, seconds: number | null): Promise<Result> {
  if (!isId(groupId) || (seconds !== null && !Number.isSafeInteger(seconds))) return FAILED;
  return run("setTimer", async (db) => {
    await db.rows("select set_message_ttl($1, $2)", [groupId, seconds]);
    const members = await membersOf(db, groupId);
    db.after(() => live.changed(members));
    return DONE;
  });
}

// ------------------------------------------------------------------- friends

export async function askFriend(person: string): Promise<Result<{ accepted: boolean }>> {
  if (!isId(person)) return FAILED;
  return run("askFriend", async (db, me) => {
    if (!isAllowed([`friend:${me.id}`, 40, 60])) return TOO_MANY;
    const { state_relation: state } = (await db.one<{ state_relation: number }>("insert into user_relation (id_other_user) values ($1) returning state_relation", [person]))!;
    const accepted = state === 1;
    db.after(() => {
      if (accepted) live.friends(me.id, person, true);
      live.changed([me.id, person]);
    });
    return { error: null, accepted };
  }, (error) => (["user_relation_pair_key", "user_relation_pkey"].includes(refusedBy(error) ?? "") ? "There is already a request between you two." : undefined));
}

export async function acceptFriend(person: string): Promise<Result> {
  if (!isId(person)) return FAILED;
  return run("acceptFriend", async (db, me) => {
    if (!(await db.one("update user_relation set state_relation = 1 where id_user = $1 and id_other_user = $2 returning id_user", [person, me.id]))) return FAILED;
    db.after(() => {
      live.friends(me.id, person, true);
      live.changed([me.id, person]);
    });
    return DONE;
  });
}

/** Removes a friend, refuses a request or takes one back. */
export async function removeFriend(person: string): Promise<Result> {
  if (!isId(person)) return FAILED;
  return run("removeFriend", async (db, me) => {
    await db.rows("delete from user_relation where (id_user, id_other_user) in (($1, $2), ($2, $1))", [me.id, person]);
    db.after(() => {
      live.friends(me.id, person, false);
      live.changed([me.id, person]);
    });
    return DONE;
  });
}

// ------------------------------------------------------------- notifications

/** What the person does with a notification, or with all of them. A friend request stays until it has an answer. */
const NOTIFICATION_CHANGES = {
  read: "update notification set read_at = now() where read_at is null",
  archive: "update notification set archived_at = now(), read_at = coalesce(read_at, now()) where archived_at is null and kind <> 'friend_request'",
  restore: "update notification set archived_at = null, read_at = now() where archived_at is not null",
  erase: "delete from notification where archived_at is not null",
} as const;

export async function changeNotifications(change: keyof typeof NOTIFICATION_CHANGES, id?: number): Promise<Result> {
  if (!Object.hasOwn(NOTIFICATION_CHANGES, change) || (id !== undefined && !Number.isSafeInteger(id))) return FAILED;
  return run("changeNotifications", async (db, me) => {
    // Without a number, "archive" only takes those already read.
    const rest = id !== undefined ? " and id = $1" : change === "archive" ? " and read_at is not null" : "";
    await db.rows(NOTIFICATION_CHANGES[change] + rest, id === undefined ? [] : [id]);
    db.after(() => live.changed([me.id]));
    return DONE;
  });
}

/** The person has opened the conversation: its replies and reactions are seen. */
export async function readInteractions(groupId: string): Promise<Result> {
  if (!isId(groupId)) return FAILED;
  return run("readInteractions", async (db, me) => {
    await db.rows("update notification set read_at = now() where read_at is null and id_group = $1 and kind in ('reply', 'reaction')", [groupId]);
    db.after(() => live.changed([me.id]));
    return DONE;
  });
}

const HISTORY_PAGE = 30;
/** The old notifications, newest first. */
export async function getHistory(before?: number): Promise<Result<{ rows: Notification[], hasMore: boolean }>> {
  if (before !== undefined && !Number.isSafeInteger(before)) return FAILED;
  return run("getHistory", async (db) => {
    const rows = await db.rows<Notification>(`${NOTIFICATION} where archived_at is not null and ($1::bigint is null or id < $1) order by id desc limit $2`, [before ?? null, HISTORY_PAGE + 1]);
    return { error: null, rows: rows.slice(0, HISTORY_PAGE), hasMore: rows.length > HISTORY_PAGE };
  });
}

// ------------------------------------------------------------------- account

export async function saveIdentityKey(publicKey: string, backup: string): Promise<Result> {
  if (typeof publicKey !== "string" || !/^v3\.[\w+/=]+\.[\w+/=]+$/.test(publicKey) || typeof backup !== "string" || backup.length > 20_000) return FAILED;
  return run("saveIdentityKey", async (db, me) => {
    if (!isAllowed([`key:${me.id}`, 10, 60])) return TOO_MANY;
    await db.rows("select save_identity($1, $2)", [publicKey, backup]);
    await announce(db, me.id); // the first key: this person can now be found and written to
    const people = await circle(db, me);
    db.after(() => live.changed(people));
    return DONE;
  });
}

export async function rename(name: string): Promise<Result> {
  const pseudo = String(name ?? "").trim();
  if (pseudo.length < 2 || pseudo.length > 40) return { error: "The name needs 2 to 40 characters." };
  return run("rename", async (db, me) => {
    await db.rows("update users set user_pseudo = $2 where id = $1", [me.id, pseudo]);
    await announce(db, me.id);
    db.after(() => live.changed([me.id]));
    return DONE;
  }, (error) => (refusedBy(error) === "users_pseudo_key" ? "This name is already taken." : undefined));
}

export async function changePassword(current: string, next: string): Promise<Result> {
  const { account: me, status } = await getAccount();
  if (!me || status !== "ok") return EXPIRED;
  const [before, after] = [String(current ?? ""), String(next ?? "")];
  if (after.length < 10) return { error: "The password needs at least 10 characters." };
  if (Buffer.byteLength(after) > 72) return { error: "The password is too long." }; // the limit of bcrypt
  if (!isAllowed([`password:${me.id}`, 8, 15])) return TOO_MANY;
  // Checked in the database: a sign-in would open one more session.
  const answer = await asPerson(me, (db) => db.one<{ isRight: boolean }>(`select check_my_password($1) as "isRight"`, [before]));
  if (!answer?.isRight) return { error: "The current password is not correct." };
  const auth = await browserAuth();
  const { error } = await auth.updateUser({ password: after });
  if (error?.code === "same_password") return { error: "Choose a password that is different from the current one." };
  if (error?.code === "weak_password") return { error: "This password was found in a data leak. Choose another one." };
  if (error) return failed("changePassword", error);
  await closeOtherSessions(me, auth);
  return DONE;
}

export async function listSessions(): Promise<DeviceSession[]> {
  const answer = await run("listSessions", async (db) => ({ error: null, rows: await db.rows<DeviceSession>("select * from my_sessions()") }));
  return answer.error === null ? answer.rows : [];
}

export async function endSession(id: string): Promise<Result> {
  if (!isId(id)) return FAILED;
  return run("endSession", async (db) => {
    await db.rows("select end_session($1)", [id]);
    db.after(() => live.signOut([`s:${id}`]));
    return DONE;
  });
}

export async function deleteAccount(): Promise<Result> {
  const answer = await run("deleteAccount", async (db, me) => {
    const people = (await circle(db, me)).filter((id) => id !== me.id);
    await db.rows("select delete_my_account()");
    db.after(() => {
      live.signOut([`u:${me.id}`]);
      live.personGone(me.id);
      live.changed(people);
    });
    return DONE;
  });
  if (answer.error === null) await forgetCookie();
  return answer;
}

// -------------------------------------------------- two-factor sign-in (optional)

/** The secret waits in Supabase until a first code proves that the app has it. */
export async function startSecondFactor(): Promise<Result<{ qr: string; secret: string }>> {
  const { account: me, status } = await getAccount();
  if (!me || status !== "ok") return EXPIRED;
  if (me.hasSecondFactor) return FAILED;
  const { mfa } = await browserAuth();
  // An abandoned attempt would block a new one.
  for (const { id } of (await mfa.listFactors()).data?.all ?? []) await mfa.unenroll({ factorId: id });
  const { data, error } = await mfa.enroll({ factorType: "totp", issuer: "Hertz", friendlyName: "Hertz" });
  if (error) return failed("startSecondFactor", error);
  return { error: null, qr: data.totp.qr_code, secret: data.totp.secret };
}

export async function confirmSecondFactor(code: string): Promise<Result> {
  const { account: me, status } = await getAccount();
  if (!me || status !== "ok") return EXPIRED;
  if (!isAllowed([`code:${me.id}`, 8, 15])) return TOO_MANY;
  const { mfa } = await browserAuth();
  const factor = (await mfa.listFactors()).data?.all.find((one) => one.factor_type === "totp");
  const digits = String(code ?? "").replace(/\s/g, "");
  const { error } = factor && isNewCode(me.id, digits) ? await mfa.challengeAndVerify({ factorId: factor.id, code: digits }) : { error: true };
  if (error) return { error: "This code is not correct. Wait for the next one and try again." };
  // This device has just shown a code. The others are asked for one.
  live.changed([me.id]);
  return DONE;
}

export async function stopSecondFactor(): Promise<Result> {
  const { account: me, status } = await getAccount();
  if (!me || status !== "ok" || !me.hasSecondFactor) return FAILED;
  const { mfa } = await browserAuth();
  for (const { id } of (await mfa.listFactors()).data?.all ?? []) {
    const { error } = await mfa.unenroll({ factorId: id });
    if (error) return failed("stopSecondFactor", error);
  }
  live.changed([me.id]);
  return DONE;
}
