'use client';

import { useId, useState } from "react";
import { toast } from "react-hot-toast";
import { useAction, useHertz } from "@/app/components/shell/HertzProvider";
import { useSend } from "@/app/components/shell/useSend";
import Avatar from "@/app/components/signal/Avatar";
import ConversationAvatar from "@/app/components/signal/ConversationAvatar";
import Modal from "@/app/components/ui/Modal";
import { useT } from "@/i18n/client";
import { openDirect } from "@/server/actions";
import type { ReadableMessage } from "@/types";
import { summary } from "@/utils/body";
import { download, type ClearFile } from "@/utils/files";
import { plain } from "@/utils/text";

const MOST = 5;

/** The message is encrypted again, with new keys, for each conversation. */
const ForwardModal: React.FC<{ message: ReadableMessage | null, onClose: () => void }> = ({ message, onClose }) => {
  const t = useT();
  const id = useId();
  const run = useAction();
  const send = useSend();
  const { me, conversations, people, relations, titleOf, reload } = useHertz();
  const [search, setSearch] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [isSending, setIsSending] = useState(false);

  // Conversations first, then the friends without one.
  const options = [
    ...conversations.map((conversation) => ({ key: conversation.id, name: titleOf(conversation), face: <ConversationAvatar conversation={conversation} />, open: async () => conversation as { id: string, members: string[] } | null })),
    ...people.filter((one) => relations.some((link) => link.state_relation === 1 && [link.id_user, link.id_other_user].includes(one.id))
      && !conversations.some((conversation) => conversation.is_direct && conversation.members.includes(one.id)))
      .map((one) => ({ key: one.id, name: one.user_pseudo, face: <Avatar user={one} />, open: async () => {
        const direct = await run(openDirect(one.id));
        return direct && { id: direct.id, members: [me.id, one.id] };
      } })),
  ];
  const shown = options.filter(({ name }) => plain(name).includes(plain(search.trim())));

  const close = () => {
    setChosen([]);
    setSearch("");
    onClose();
  };
  const forward = async () => {
    if (!message) return;
    setIsSending(true);
    try {
      const { text, file } = message.body;
      const clear: ClearFile | null = file ? { name: file.name, type: file.type, voice: file.voice, bytes: await download(file) } : null;
      let count = 0;
      for (const option of options.filter(({ key }) => chosen.includes(key))) {
        const to = await option.open();
        if (to && await send(to, { text, forwarded: true }, clear)) count++;
      }
      if (count === chosen.length) toast.success(t("Message forwarded."));
      if (count) {
        close();
        await reload();
      }
    } catch (error) {
      console.error("Forwarding failed:", error);
      toast.error(t("Your message was not sent. Try again."));
    }
    setIsSending(false);
  };

  return (
    <Modal isOpen={!!message} onClose={close} title={t("Forward to")}>
      {message && <p className="mb-4 line-clamp-2 border-l-4 border-signal pl-3 text-sm text-muted">{summary(message.body, t)}</p>}
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{t("Search conversations")}</label>
      <input id={id} type="search" autoComplete="off" className="field" value={search} onChange={(event) => setSearch(event.target.value)} />
      <ul className="mt-2 h-60 overflow-y-auto">
        {shown.map(({ key, name, face }) => (
          <li key={key}>
            <label className="flex cursor-pointer items-center gap-3 rounded-control p-2 hover:bg-raised">
              {face}
              <span className="min-w-0 flex-1 truncate">{name}</span>
              <input type="checkbox" className="h-5 w-5 accent-signal" checked={chosen.includes(key)} disabled={!chosen.includes(key) && chosen.length >= MOST}
                onChange={() => setChosen(chosen.includes(key) ? chosen.filter((other) => other !== key) : [...chosen, key])} />
            </label>
          </li>
        ))}
        {!shown.length && <li className="p-2 text-muted">{t("Nothing found for “{words}”.", { words: search })}</li>}
      </ul>
      <p className="mt-2 text-sm text-muted">{t("Up to {count} at a time. Your name is shown, not the name of the first author.", { count: MOST })}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn btn-quiet" disabled={isSending} onClick={close}>{t("Cancel")}</button>
        <button type="button" className="btn btn-main" disabled={isSending || !chosen.length} onClick={forward}>{t("Forward")}</button>
      </div>
    </Modal>
  );
};

export default ForwardModal;
