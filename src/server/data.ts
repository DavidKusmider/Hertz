import { createClient } from "@/utils/supabase/server";
import type { Conversation, MessageRow, Notification, Person, Relation, Snapshot } from "@/types";
import { getAccount } from "./account";
import { formToken } from "./formToken";
import { isOnline, live } from "./live";

type Answer = { data: any; error: { message: string } | null };
/** The rows of an answer. A failure is logged, never hidden. */
export function rows<T>(label: string, { data, error }: Answer): T[] {
  if (error) console.error(`${label}: ${error.message}`);
  return data ?? [];
}

export const MESSAGE_FIELDS = "id, id_group, id_user, content, created_at, edited_at, expires_at, reaction (id_user, content)";
export const PAGE = 100;

export async function getSnapshot(): Promise<Snapshot | null> {
  const { user, factorId, status } = await getAccount();
  if (!user || status !== "ok") return null;
  const db = createClient();
  const [people, relations, conversations, notifications, backup] = await Promise.all([
    db.from("users").select(PERSON_FIELDS).order("user_pseudo"),
    db.from("user_relation").select("id_user, id_other_user, state_relation").order("created_at"),
    db.rpc("my_conversations"),
    db.from("notification").select("id, id_actor, id_group, id_message, kind, detail, created_at, read_at").order("id", { ascending: false }).limit(50),
    db.from("user_backup").select("backup").maybeSingle(),
  ]);
  const everyone = rows<Person>("people", people);
  const me = everyone.find((person) => person.id === user.id);
  if (!me) return null;
  const links = rows<Relation>("relations", relations);
  const groups = rows<Conversation>("conversations", conversations);
  const close = new Set([
    ...groups.flatMap((group) => group.members),
    ...links.filter((link) => link.state_relation === 1).flatMap((link) => [link.id_user, link.id_other_user]),
  ]);
  return {
    me: {
      ...me, factorId, email: user.email ?? "",
      hasPassword: !!user.identities?.some((identity) => identity.provider === "email"),
      backup: backup.data?.backup ?? null,
    },
    people: everyone.filter((person) => person.id !== user.id),
    relations: links,
    conversations: groups,
    notifications: rows<Notification>("notifications", notifications),
    online: Array.from(close).filter(isOnline),
    formToken: formToken(),
  };
}

const PERSON_FIELDS = "id, user_pseudo, user_profile_picture, public_key, is_demo";

/** Shows the new name, picture or key of a person to everybody. */
export async function announce(id: string) {
  const [person] = rows<Person>("person", await createClient().from("users").select(PERSON_FIELDS).eq("id", id));
  if (person?.public_key) live.person(person);
}

export async function getMessage(id: number): Promise<MessageRow | null> {
  return rows<MessageRow>("message", await createClient().from("message").select(MESSAGE_FIELDS).eq("id", id))[0] ?? null;
}
