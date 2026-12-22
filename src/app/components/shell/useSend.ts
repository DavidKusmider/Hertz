import { useAction, useHertz } from "./HertzProvider";
import { messageContext, seal } from "@/crypto/envelope";
import { sendMessage } from "@/server/actions";
import type { MessageBody } from "@/types";
import { upload, type ClearFile } from "@/utils/files";

/** Encrypts for the members of a conversation, and sends. Throws when the network fails, null when it is refused. */
export const useSend = () => {
  const run = useAction();
  const { identity, me, recipients } = useHertz();
  return async (to: { id: string, members: string[] }, body: MessageBody, file?: ClearFile | null, answers: string | null = null) => {
    if (!identity) return null;
    const full: MessageBody = file ? { ...body, file: await upload(to.id, file) } : body;
    const sealed = await seal(JSON.stringify(full), recipients(to.members), identity, messageContext(to.id, me.id));
    return (await run(sendMessage(to.id, sealed, full.file?.id ?? null, answers)))?.row ?? null;
  };
};
