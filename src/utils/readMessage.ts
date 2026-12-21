import { constants, privateDecrypt } from "node:crypto";
import { decryptMessage } from "./cryptoUtils";
import { ChatMessage, Message } from "@/types/databases.types";

/** Messages of the first version: one RSA copy of the text per member. */
function readLegacy(entries: [string, { content: string }][], userId: string, privateKey: string) {
  const own = entries.find(([id]) => id === userId);
  if (!own) throw new Error("no copy for this user");
  return privateDecrypt(
    { key: privateKey, padding: constants.RSA_PKCS1_PADDING },
    Buffer.from(own[1].content, "base64")
  ).toString("utf8");
}

/** The text is null when this device does not have the right key. */
export async function readMessage(row: Message, userId: string, privateKey?: string): Promise<ChatMessage> {
  const base = { id: row.id, id_user: row.id_user, created_at: row.created_at };
  try {
    if (!privateKey) throw new Error("no private key");
    const payload = JSON.parse(row.content);
    const text = Array.isArray(payload)
      ? readLegacy(payload, userId, privateKey)
      : await decryptMessage(payload, userId, privateKey, { groupId: row.id_group, authorId: row.id_user });
    return { ...base, text };
  } catch {
    return { ...base, text: null };
  }
}
