"use server";

import type { Text } from "@/i18n";
import type { DeviceSession, MessageRow } from "@/types";
import { createClient } from "@/utils/supabase/server";
import { getAccount } from "./account";
import { announce, getMessage, rows } from "./data";
import { isId } from "./files";
import { isAllowed } from "./limits";
import { live } from "./live";

// Every function starts with session(): signed in, second step included.
// Then the row level security rules of the database decide.

export type Result<T = object> = ({ error: null } & T) | { error: Text };

const EXPIRED = { error: "Your session has expired. Sign in again." } as const;
const FAILED = { error: "Something went wrong. Try again." } as const;
const TOO_MANY = { error: "Too many attempts. Wait a few minutes and try again." } as const;
const MAX_CONTENT = 200_000;

async function session() {
  const { user, status, factorId } = await getAccount();
  return user && status === "ok" ? { user, factorId, db: createClient() } : null;
}
function failed(label: string, error: { message: string } | null): error is { message: string } {
  if (error) console.error(`${label}: ${error.message}`);
  return !!error;
}
const membersOf = async (db: ReturnType<typeof createClient>, groupId: string) =>
  rows<{ id_user: string }>("members", await db.from("user_group").select("id_user").eq("id_group", groupId)).map((row) => row.id_user);

// ------------------------------------------------------------------ messages

/** answers: the person whose message gets a reply. They receive a notification. */
export async function sendMessage(groupId: string, content: string, fileId: string | null, answers: string | null = null): Promise<Result<{ row: MessageRow }>> {
  const me = await session();
  if (!me) return EXPIRED;
  if (!isId(groupId) || typeof content !== "string" || content.length > MAX_CONTENT || (fileId !== null && !isId(fileId)) || (answers !== null && !isId(answers))) return FAILED;
  if (!isAllowed([`message:${me.user.id}`, 90, 1])) return TOO_MANY;
  const { data, error } = await me.db.rpc("send_message", { gid: groupId, body: content, file: fileId, answers });
  if (failed("sendMessage", error)) return FAILED;
  const { id, id_user, created_at, edited_at, expires_at } = data;
  const row: MessageRow = { id, id_group: groupId, id_user, content, created_at, edited_at, expires_at, reaction: [] };
  live.message(groupId, row, true);
  return { error: null, row };
}

/** New encrypted text, or null to delete the message for everyone. */
export async function changeMessage(id: number, content: string | null): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  if (!Number.isSafeInteger(id) || (content !== null && (typeof content !== "string" || content.length > MAX_CONTENT))) return FAILED;
  const { data, error } = await me.db.from("message").update({ content }).eq("id", id).select("id");
  if (failed("changeMessage", error) || !data?.length) return FAILED;
  const row = await getMessage(id);
  if (row) live.message(row.id_group, row);
  return { error: null };
}

/** One reaction per person. null takes it back. */
export async function react(id: number, content: string | null): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  if (!Number.isSafeInteger(id) || (content !== null && (typeof content !== "string" || content.length > 60_000))) return FAILED;
  if (!isAllowed([`react:${me.user.id}`, 120, 1])) return TOO_MANY;
  const { error } = content === null
    ? await me.db.from("reaction").delete().eq("id_message", id).eq("id_user", me.user.id)
    : await me.db.from("reaction").upsert({ id_message: id, content }, { onConflict: "id_message,id_user" });
  if (failed("react", error)) return FAILED;
  const row = await getMessage(id);
  if (row) live.message(row.id_group, row);
  return { error: null };
}

export async function markRead(groupId: string, messageId: number): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  if (!isId(groupId) || !Number.isSafeInteger(messageId)) return FAILED;
  const { error } = await me.db.from("user_group").update({ last_read: messageId })
    .eq("id_group", groupId).eq("id_user", me.user.id).lt("last_read", messageId);
  if (failed("markRead", error)) return FAILED;
  live.changed([me.user.id]);
  return { error: null };
}

// ------------------------------------------------------------- conversations

export async function createGroup(name: string, people: string[]): Promise<Result<{ id: string }>> {
  const me = await session();
  if (!me) return EXPIRED;
  const title = String(name ?? "").trim();
  if (!title || title.length > 80) return { error: "The name needs 1 to 80 characters." };
  if (!Array.isArray(people) || !people.length || people.length > 49 || !people.every(isId)) return { error: "Choose at least one person." };
  if (!isAllowed([`invite:${me.user.id}`, 60, 60])) return TOO_MANY;
  const { data, error } = await me.db.rpc("create_group", { name: title, members: people });
  if (failed("createGroup", error)) return FAILED;
  const everyone = [me.user.id, ...people];
  live.join(everyone, data);
  live.changed(everyone);
  return { error: null, id: data };
}

export async function openDirect(person: string): Promise<Result<{ id: string }>> {
  const me = await session();
  if (!me) return EXPIRED;
  if (!isId(person)) return FAILED;
  const { data, error } = await me.db.rpc("open_direct", { other: person });
  if (failed("openDirect", error)) return { error: "You can only write to friends. Send a request first." };
  live.join([me.user.id, person], data);
  live.changed([me.user.id, person]);
  return { error: null, id: data };
}

export async function addMember(groupId: string, person: string): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  if (!isId(groupId) || !isId(person)) return FAILED;
  if (!isAllowed([`invite:${me.user.id}`, 60, 60])) return TOO_MANY;
  const { error } = await me.db.rpc("add_member", { gid: groupId, person });
  if (failed("addMember", error)) return FAILED;
  live.join([person], groupId);
  live.changed(await membersOf(me.db, groupId));
  return { error: null };
}

/** Name, description, emoji and colour. The picture has its own address: api/groups. */
export async function customizeGroup(groupId: string, look: { name: string, about: string, emoji: string, tint: number | null }): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  const [name, about, emoji] = [look?.name, look?.about, look?.emoji].map((value) => String(value ?? "").trim());
  if (!name || name.length > 80) return { error: "The name needs 1 to 80 characters." };
  const { tint } = look;
  if (!isId(groupId) || about.length > 200 || emoji.length > 12 || (tint !== null && ![0, 1, 2, 3, 4, 5].includes(tint))) return FAILED;
  const { error } = await me.db.rpc("customize_group", { gid: groupId, new_name: name, new_about: about, new_emoji: emoji, new_tint: tint });
  if (failed("customizeGroup", error)) return FAILED;
  live.groupChanged(groupId);
  return { error: null };
}

/** Only the owner names co-admins. */
export async function setAdmin(groupId: string, person: string, enabled: boolean): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  if (!isId(groupId) || !isId(person) || typeof enabled !== "boolean") return FAILED;
  const { error } = await me.db.rpc("set_admin", { gid: groupId, person, enabled });
  if (failed("setAdmin", error)) return FAILED;
  live.changed(await membersOf(me.db, groupId));
  return { error: null };
}

/** An admin removes somebody, or a member leaves. */
export async function removeMember(groupId: string, person: string): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  if (!isId(groupId) || !isId(person)) return FAILED;
  const members = await membersOf(me.db, groupId);
  const { data, error } = await me.db.from("user_group").delete().eq("id_group", groupId).eq("id_user", person).select("id");
  if (failed("removeMember", error) || !data?.length) return FAILED;
  live.leave([person], groupId);
  live.changed(members);
  return { error: null };
}

export async function deleteGroup(groupId: string): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  if (!isId(groupId)) return FAILED;
  const { data, error } = await me.db.from("group").delete().eq("id", groupId).select("id");
  if (failed("deleteGroup", error) || !data?.length) return FAILED;
  live.closeGroup(groupId);
  return { error: null };
}

export async function setTimer(groupId: string, seconds: number | null): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  if (!isId(groupId) || (seconds !== null && !Number.isSafeInteger(seconds))) return FAILED;
  const { error } = await me.db.rpc("set_message_ttl", { gid: groupId, seconds });
  if (failed("setTimer", error)) return FAILED;
  live.changed(await membersOf(me.db, groupId));
  return { error: null };
}

// ------------------------------------------------------------------- friends

export async function askFriend(person: string): Promise<Result<{ accepted: boolean }>> {
  const me = await session();
  if (!me) return EXPIRED;
  if (!isId(person)) return FAILED;
  if (!isAllowed([`friend:${me.user.id}`, 40, 60])) return TOO_MANY;
  const { data, error } = await me.db.from("user_relation").insert({ id_other_user: person }).select("state_relation").single();
  if (error?.message.includes("user_relation_pair_key")) return { error: "There is already a request between you two." };
  if (failed("askFriend", error)) return FAILED;
  if (data!.state_relation === 1) live.friends(me.user.id, person, true);
  live.changed([me.user.id, person]);
  return { error: null, accepted: data!.state_relation === 1 };
}

export async function acceptFriend(person: string): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  if (!isId(person)) return FAILED;
  const { data, error } = await me.db.from("user_relation").update({ state_relation: 1 })
    .eq("id_user", person).eq("id_other_user", me.user.id).select("id_user");
  if (failed("acceptFriend", error) || !data?.length) return FAILED;
  live.friends(me.user.id, person, true);
  live.changed([me.user.id, person]);
  return { error: null };
}

/** Removes a friend, refuses a request or takes one back. */
export async function removeFriend(person: string): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  if (!isId(person)) return FAILED;
  const { error } = await me.db.from("user_relation").delete()
    .or(`and(id_user.eq.${me.user.id},id_other_user.eq.${person}),and(id_user.eq.${person},id_other_user.eq.${me.user.id})`);
  if (failed("removeFriend", error)) return FAILED;
  live.friends(me.user.id, person, false);
  live.changed([me.user.id, person]);
  return { error: null };
}

/** One notification, or all of them. */
export async function readNotifications(id?: number): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  if (id !== undefined && !Number.isSafeInteger(id)) return FAILED;
  const update = me.db.from("notification").update({ read_at: new Date().toISOString() }).is("read_at", null);
  const { error } = await (id === undefined ? update : update.eq("id", id));
  if (failed("readNotifications", error)) return FAILED;
  live.changed([me.user.id]);
  return { error: null };
}

/** The person has opened the conversation: its replies and reactions are seen. */
export async function readInteractions(groupId: string): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  if (!isId(groupId)) return FAILED;
  const { error } = await me.db.from("notification").update({ read_at: new Date().toISOString() })
    .is("read_at", null).eq("id_group", groupId).in("kind", ["reply", "reaction"]);
  if (failed("readInteractions", error)) return FAILED;
  live.changed([me.user.id]);
  return { error: null };
}

/** One notification, or all those already read. A friend request stays until it has an answer. */
export async function clearNotifications(id?: number): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  if (id !== undefined && !Number.isSafeInteger(id)) return FAILED;
  const removal = me.db.from("notification").delete().eq("id_user", me.user.id).neq("kind", "friend_request");
  const { error } = await (id === undefined ? removal.not("read_at", "is", null) : removal.eq("id", id));
  if (failed("clearNotifications", error)) return FAILED;
  live.changed([me.user.id]);
  return { error: null };
}

// ------------------------------------------------------------------- account

export async function saveIdentityKey(publicKey: string, backup: string): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  if (typeof publicKey !== "string" || !/^v3\.[\w+/=]+\.[\w+/=]+$/.test(publicKey) || typeof backup !== "string" || backup.length > 20_000) return FAILED;
  if (!isAllowed([`key:${me.user.id}`, 10, 60])) return TOO_MANY;
  const { error } = await me.db.rpc("save_identity", { new_key: publicKey, new_backup: backup });
  if (failed("saveIdentityKey", error)) return FAILED;
  await announce(me.user.id); // the first key: this person can now be found and written to
  const groups = rows<{ members: string[] }>("conversations", await me.db.rpc("my_conversations"));
  live.changed(Array.from(new Set([me.user.id, ...groups.flatMap((group) => group.members)])));
  return { error: null };
}

export async function rename(name: string): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  const pseudo = String(name ?? "").trim();
  if (pseudo.length < 2 || pseudo.length > 40) return { error: "The name needs 2 to 40 characters." };
  const { error } = await me.db.from("users").update({ user_pseudo: pseudo }).eq("id", me.user.id);
  if (error?.message.includes("users_pseudo_key")) return { error: "This name is already taken." };
  if (failed("rename", error)) return FAILED;
  await announce(me.user.id);
  live.changed([me.user.id]);
  return { error: null };
}

export async function changePassword(current: string, next: string): Promise<Result> {
  const me = await session();
  if (!me?.user.email) return EXPIRED;
  if (String(next ?? "").length < 10) return { error: "The password needs at least 10 characters." };
  if (Buffer.byteLength(String(next)) > 72) return { error: "The password is too long." };
  if (!isAllowed([`password:${me.user.id}`, 8, 15])) return TOO_MANY;
  // Checked in the database: a sign-in would open one more session.
  const { data: correct, error: checkError } = await me.db.rpc("check_my_password", { candidate: String(current ?? "") });
  if (failed("checkPassword", checkError)) return FAILED;
  if (!correct) return { error: "The current password is not correct." };
  const { error } = await me.db.auth.updateUser({ password: next });
  if (error?.code === "weak_password") return { error: "This password was found in a data leak. Choose another one." };
  if (error?.code === "same_password") return { error: "Choose a password that is different from the current one." };
  if (failed("changePassword", error)) return FAILED;
  await me.db.auth.signOut({ scope: "others" });
  return { error: null };
}

export async function listSessions(): Promise<DeviceSession[]> {
  const me = await session();
  return me ? rows<DeviceSession>("sessions", await me.db.rpc("my_sessions")) : [];
}

export async function endSession(id: string): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  if (!isId(id)) return FAILED;
  const { error } = await me.db.rpc("end_session", { sid: id });
  if (failed("endSession", error)) return FAILED;
  live.signOut([`s:${id}`]);
  return { error: null };
}

export async function deleteAccount(): Promise<Result> {
  const me = await session();
  if (!me) return EXPIRED;
  const groups = rows<{ id: string; members: string[] }>("conversations", await me.db.rpc("my_conversations"));
  const { error } = await me.db.rpc("delete_my_account");
  if (failed("deleteAccount", error)) return FAILED;
  live.signOut([`u:${me.user.id}`]);
  live.personGone(me.user.id);
  live.changed(Array.from(new Set(groups.flatMap((group) => group.members))).filter((id) => id !== me.user.id));
  await me.db.auth.signOut({ scope: "local" });
  return { error: null };
}

// -------------------------------------------------- two-factor sign-in (optional)

export async function startSecondFactor(): Promise<Result<{ id: string; qr: string; secret: string }>> {
  const me = await session();
  if (!me) return EXPIRED;
  if (me.factorId) return FAILED;
  // An abandoned attempt would block a new one.
  for (const factor of me.user.factors ?? []) await me.db.auth.mfa.unenroll({ factorId: factor.id });
  const { data, error } = await me.db.auth.mfa.enroll({ factorType: "totp", issuer: "Hertz", friendlyName: "Hertz" });
  if (error || !data) return failed("startSecondFactor", error) ? FAILED : FAILED;
  return { error: null, id: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

export async function confirmSecondFactor(factorId: string, code: string): Promise<Result> {
  const { user } = await getAccount();
  if (!user) return EXPIRED;
  if (!isAllowed([`code:${user.id}`, 8, 15])) return TOO_MANY;
  const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId, code: String(code ?? "").replace(/\s/g, "") });
  if (error) return { error: "This code is not correct. Wait for the next one and try again." };
  live.changed([user.id]);
  return { error: null };
}

export async function stopSecondFactor(): Promise<Result> {
  const me = await session();
  if (!me?.factorId) return FAILED;
  const { error } = await me.db.auth.mfa.unenroll({ factorId: me.factorId });
  if (failed("stopSecondFactor", error)) return FAILED;
  live.changed([me.user.id]);
  return { error: null };
}
