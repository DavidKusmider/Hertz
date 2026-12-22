import type { Conversation, MessageRow, Notification, Person, Relation, Snapshot } from "@/types";
import { getAccount } from "./account";
import { asPerson, type Db } from "./core/db.ts";
import { formToken } from "./formToken";
import { isOnline, live } from "./live";

/** Beginnings of queries. */
export const MESSAGE = `select m.id, m.id_group, m.id_user, m.content, m.created_at, m.edited_at, m.expires_at,
  coalesce((select json_agg(json_build_object('id_user', r.id_user, 'content', r.content)) from reaction r where r.id_message = m.id), '[]') as reaction
  from message m`;
export const NOTIFICATION = "select id, id_actor, id_group, id_message, kind, detail, created_at, read_at from notification";
const PERSON = "select id, user_pseudo, user_profile_picture, public_key, is_demo from users";
const PAGE = 100;

/** Without a session that is complete: null. */
export async function read<T>(work: (db: Db, id: string) => Promise<T>): Promise<T | null> {
  const { account, status } = await getAccount();
  return account && status === "ok" ? asPerson(account, (db) => work(db, account.id)) : null;
}

export async function getSnapshot(): Promise<Snapshot | null> {
  const { account } = await getAccount();
  const token = await formToken();
  return read(async (db, id) => {
    const conversations = await db.rows<Conversation>("select * from my_conversations()"); // first: it also tidies up
    const everyone = await db.rows<Person>(`${PERSON} order by user_pseudo`);
    const relations = await db.rows<Relation>("select id_user, id_other_user, state_relation from user_relation order by created_at");
    const notifications = await db.rows<Notification>(`${NOTIFICATION} where archived_at is null order by id desc limit 100`);
    const saved = await db.one<{ backup: string }>("select backup from user_backup");
    const me = everyone.find((person) => person.id === id);
    if (!me) return null;
    const close = new Set([
      ...conversations.flatMap((group) => group.members),
      ...relations.filter((link) => link.state_relation === 1).flatMap((link) => [link.id_user, link.id_other_user]),
    ]);
    return {
      me: { ...me, email: account!.email ?? "", hasPassword: account!.hasPassword, hasSecondFactor: account!.hasSecondFactor, backup: saved?.backup ?? null },
      people: everyone.filter((person) => person.id !== id),
      relations, conversations, notifications,
      online: Array.from(close).filter(isOnline),
      formToken: token,
    };
  });
}

/** Newest first. Without a group: every conversation, for the search. With ids: those only. */
export const getMessages = ({ group, ids, before }: { group: string | null, ids: number[] | null, before: number | null }) => read((db) => db.rows<MessageRow>(
  `${MESSAGE} where ($1::uuid is null or m.id_group = $1) and ($2::bigint[] is null or m.id = any($2)) and ($3::bigint is null or m.id < $3)
     and ($1::uuid is not null or m.content is not null)
   order by m.id desc limit $4`, [group, ids, before, group ? PAGE : 1000]));

/** Shows the new name, picture or key of a person to everybody. */
export async function announce(db: Db, id: string) {
  const person = await db.one<Person>(`${PERSON} where id = $1`, [id]);
  if (person?.public_key) db.after(() => live.person(person));
}
