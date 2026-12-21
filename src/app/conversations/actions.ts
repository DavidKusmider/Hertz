"use server";

import { createHash, createPublicKey } from "node:crypto";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { ActionResult, Group, Message, User_Group, User_Relation, UserMetadata } from "@/types/databases.types";

const MAX_GROUP_NAME = 80;
const MAX_ENCRYPTED_LENGTH = 200_000;

const db = () => createClient(cookies());

/** Logs a database error and returns the rows, or an empty list. */
function rows<T>(label: string, { data, error }: { data: any; error: { message: string } | null }): T[] {
  if (error) console.error(`${label}: ${error.message}`);
  return data ?? [];
}

/** SHA-256 of the public key. It is drawn as a wave, and can be compared. */
function fingerprint(publicKey: string | null) {
  if (!publicKey) return null;
  try {
    return createHash("sha256").update(createPublicKey(publicKey).export({ type: "spki", format: "der" })).digest("hex");
  } catch {
    return null;
  }
}

export async function getAuthUser() {
  const { data } = await db().auth.getUser();
  return data;
}

// The row level security rules of the database limit what each query returns.

export async function getUsersMetadata() {
  const people = rows<Omit<UserMetadata, "signal">>("getUsersMetadata", await db().from("users").select().order("user_pseudo"));
  return people.map((person): UserMetadata => ({ ...person, signal: fingerprint(person.public_key) }));
}

export async function getAllGroups() {
  return rows<Group>("getAllGroups", await db().from("group").select().order("created_at", { ascending: false }));
}

export async function getAllUserGroup() {
  return rows<User_Group>("getAllUserGroup", await db().from("user_group").select());
}

export async function getAllUserRelation() {
  return rows<User_Relation>("getAllUserRelation", await db().from("user_relation").select().order("created_at"));
}

export async function getGroup(groupId: string) {
  return rows<Group>("getGroup", await db().from("group").select().eq("id", groupId))[0];
}

export async function getGroupMembers(groupId: string) {
  return rows<User_Group>("getGroupMembers", await db().from("user_group").select().eq("id_group", groupId));
}

export async function getAllMessages(groupId: string) {
  return rows<Message>("getAllMessages", await db().from("message").select().eq("id_group", groupId).order("id"));
}

/** Saves an encrypted message and returns the stored row, or null. */
export async function insertMessage(content: string, groupId: string): Promise<Message | null> {
  if (typeof content !== "string" || content.length > MAX_ENCRYPTED_LENGTH) return null;
  return rows<Message>("insertMessage", await db().from("message").insert({ content, id_group: groupId }).select())[0] ?? null;
}

export async function createGroup(name: string, memberIds: string[]): Promise<ActionResult> {
  const { user } = await getAuthUser();
  if (!user) return { error: "Your session has expired. Please sign in again." };

  const groupName = String(name ?? "").trim();
  if (!groupName) return { error: "Please enter a group name." };
  if (groupName.length > MAX_GROUP_NAME) return { error: `The name is limited to ${MAX_GROUP_NAME} characters.` };

  const supabase = db();
  const { data: group, error } = await supabase.from("group").insert({ group_name: groupName }).select().single();
  if (error) {
    console.error("createGroup:", error.message);
    return { error: "The group could not be created." };
  }

  // The creator is always a member.
  const members = Array.from(new Set([user.id, ...memberIds]));
  const { error: memberError } = await supabase
    .from("user_group")
    .insert(members.map((id_user) => ({ id_group: group.id, id_user })));
  if (memberError) {
    console.error("createGroup members:", memberError.message);
    await supabase.from("group").delete().eq("id", group.id);
    return { error: "The members could not be added." };
  }
  return { error: null };
}

/** The creator deletes the group for everyone. The other members leave it. */
export async function deleteConversation(groupId: string): Promise<ActionResult> {
  const { user } = await getAuthUser();
  const group = await getGroup(groupId);
  if (!user || !group) return { error: "This conversation no longer exists." };

  const { error } =
    group.id_user_creator === user.id
      ? await db().from("group").delete().eq("id", groupId)
      : await db().from("user_group").delete().eq("id_group", groupId).eq("id_user", user.id);
  if (error) {
    console.error("deleteConversation:", error.message);
    return { error: "The conversation could not be deleted." };
  }
  return { error: null };
}
