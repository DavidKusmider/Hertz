'use client';

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import Body from "./Body";
import Form, { type Draft } from "./Form";
import Header from "./Header";
import KeyChanges from "./KeyChanges";
import { useAction, useHertz } from "@/app/components/shell/HertzProvider";
import WaveLoader from "@/app/components/ui/WaveLoader";
import { messageContext, reactionContext, seal, sealFile } from "@/crypto/envelope";
import { useT } from "@/i18n/client";
import { changeMessage, markRead, react, sendMessage } from "@/server/actions";
import type { MessageBody, MessageRow, ReadableMessage } from "@/types";

const PAGE = 100;
const fetchPage = async (group: string, before?: number): Promise<MessageRow[]> => {
  const answer = await fetch(`/api/messages?group=${group}${before ? `&before=${before}` : ""}`, { cache: "no-store" });
  if (!answer.ok) throw new Error(`messages: ${answer.status}`);
  return answer.json();
};

const ChatRoom: React.FC<{ groupId: string, focusId?: number }> = ({ groupId, focusId }) => {
  const t = useT();
  const router = useRouter();
  const run = useAction();
  const { conversations, identity, me, read, recipients, socket, typing } = useHertz();
  const conversation = conversations.find(({ id }) => id === groupId);
  const [rows, setRows] = useState<Map<number, MessageRow> | null>(null);
  const [messages, setMessages] = useState<ReadableMessage[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [draft, setDraft] = useState<Draft>({ mode: "new" });
  const [now, setNow] = useState(() => Date.now());
  const live = useRef(new Set<number>());

  const merge = useCallback((page: MessageRow[]) =>
    setRows((current) => new Map([...Array.from(current ?? []), ...page.map((row) => [row.id, row] as const)])), []);

  // The latest page: when the conversation opens, and after a lost connection.
  useEffect(() => {
    let stale = false;
    const load = () => fetchPage(groupId).then(async (page) => {
      // A result of the search can be older: go back until it is there.
      let oldest = page.at(-1)?.id;
      let last = page;
      while (focusId && oldest && focusId < oldest && last.length === PAGE) {
        last = await fetchPage(groupId, oldest);
        page.push(...last);
        oldest = last.at(-1)?.id;
      }
      if (stale) return;
      merge(page);
      setHasMore(last.length === PAGE);
    }).catch(() => !stale && toast.error(t("The messages could not be loaded. Check your connection.")));
    const onMessage = (row: MessageRow, isNew: boolean) => {
      if (row.id_group !== groupId) return;
      if (isNew) live.current.add(row.id);
      merge([row]);
    };
    load();
    socket?.io.on("reconnect", load);
    socket?.on("message", onMessage);
    return () => {
      stale = true;
      socket?.io.off("reconnect", load);
      socket?.off("message", onMessage);
    };
  }, [groupId, focusId, socket, merge, t]);

  useEffect(() => {
    let stale = false;
    if (!rows) return;
    Promise.all(Array.from(rows.values()).sort((a, b) => a.id - b.id).map(read)).then((all) => !stale && setMessages(all));
    return () => {
      stale = true;
    };
  }, [rows, read]);

  // Disappearing messages leave the screen on time.
  const nextEnd = useMemo(() => Math.min(...(messages ?? []).flatMap(({ expires_at }) => {
    const end = expires_at ? Date.parse(expires_at) : Infinity;
    return end > now ? [end] : [];
  })), [messages, now]);
  useEffect(() => {
    if (nextEnd === Infinity) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(Math.max(nextEnd - Date.now(), 0) + 50, 2 ** 31 - 1));
    return () => clearTimeout(timer);
  }, [nextEnd, now]);
  const visible = useMemo(() => messages?.filter(({ expires_at }) => !expires_at || Date.parse(expires_at) > now) ?? null, [messages, now]);

  // Read when it is on screen, not when it arrives in a hidden tab.
  const lastId = visible?.at(-1)?.id;
  const unread = conversation?.unread ?? 0;
  useEffect(() => {
    if (!lastId || !unread) return;
    const mark = () => {
      if (!document.hidden) markRead(groupId, lastId);
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [groupId, lastId, unread]);

  const isGone = !conversation;
  useEffect(() => {
    if (isGone) router.replace("/conversations");
  }, [isGone, router]);
  if (!conversation || !identity) return <WaveLoader />;

  const sealBody = (body: MessageBody) =>
    seal(JSON.stringify(body), recipients(conversation.members), identity, messageContext(groupId, me.id));

  const send = async (text: string, file: File | null): Promise<boolean> => {
    try {
      if (draft.mode === "edit") {
        const done = await run(changeMessage(draft.message.id, await sealBody({ ...draft.message.body, text })));
        if (done) setDraft({ mode: "new" });
        return !!done;
      }
      const body: MessageBody = { text, ...(draft.mode === "reply" && { reply: draft.message.id }) };
      if (file) {
        const { data, key, iv } = await sealFile(await file.arrayBuffer());
        const answer = await fetch(`/api/files?group=${groupId}`, { method: "POST", body: data });
        if (!answer.ok) throw new Error(`upload: ${answer.status}`);
        body.file = { id: (await answer.json()).id, name: file.name.slice(0, 200), type: file.type, size: file.size, key, iv };
      }
      const sent = await run(sendMessage(groupId, await sealBody(body), body.file?.id ?? null));
      if (!sent) return false;
      merge([sent.row]);
      setDraft({ mode: "new" });
      return true;
    } catch (error) {
      console.error("Sending failed:", error);
      toast.error(t("Your message was not sent. Try again."));
      return false;
    }
  };

  const toggleReaction = async (message: ReadableMessage, emoji: string) => {
    const isMine = message.reactions.some((one) => one.id_user === me.id && one.emoji === emoji);
    await run(react(message.id, isMine ? null
      : await seal(emoji, recipients(conversation.members), identity, reactionContext(message.id, me.id))));
  };

  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <Header conversation={conversation} />
      <KeyChanges conversation={conversation} />
      {visible ? (
        <Body
          messages={visible}
          live={live.current}
          focusId={focusId}
          writers={typing[groupId] ?? []}
          onEarlier={hasMore ? async () => {
            const page = await fetchPage(groupId, visible[0]?.id).catch(() => []);
            merge(page);
            setHasMore(page.length === PAGE);
          } : undefined}
          onReply={(message) => setDraft({ mode: "reply", message })}
          onEdit={(message) => setDraft({ mode: "edit", message })}
          onDelete={(message) => run(changeMessage(message.id, null))}
          onReact={toggleReaction}
        />
      ) : <WaveLoader />}
      <Form draft={draft} onCancelDraft={() => setDraft({ mode: "new" })} onSend={send} onTyping={() => socket?.emit("typing", groupId)} typing={conversation.id} />
    </main>
  );
};

export default ChatRoom;
