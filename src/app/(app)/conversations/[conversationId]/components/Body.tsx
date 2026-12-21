'use client';

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import MessageBox, { type MessageActions } from "./MessageBox";
import EmptyState from "@/app/components/ui/EmptyState";
import { useLang, useT } from "@/i18n/client";
import type { ReadableMessage } from "@/types";

interface BodyProps extends MessageActions {
  messages: ReadableMessage[];
  /** Received while the page was open. */
  live: Set<number>;
  focusId?: number;
  onEarlier?: () => Promise<void>;
}

const FIVE_MINUTES = 5 * 60 * 1000;

const Body: React.FC<BodyProps> = ({ messages, live, focusId, onEarlier, ...actions }) => {
  const t = useT();
  const lang = useLang() === "fr" ? "fr-FR" : "en-GB";
  const log = useRef<HTMLDivElement>(null);
  const wasAtBottom = useRef(true);
  const heightBefore = useRef<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const lastId = messages.at(-1)?.id;
  const firstId = messages[0]?.id;

  useEffect(() => {
    if (focusId) document.getElementById(`m${focusId}`)?.scrollIntoView({ block: "center" });
  }, [focusId]);
  // Follow the conversation, unless the person is reading older messages.
  useLayoutEffect(() => {
    const element = log.current;
    if (element && wasAtBottom.current && !focusId) element.scrollTop = element.scrollHeight;
  }, [lastId, focusId, messages]);
  // Older messages appear above without moving the text on screen.
  useLayoutEffect(() => {
    if (log.current && heightBefore.current !== null) log.current.scrollTop += log.current.scrollHeight - heightBefore.current;
    heightBefore.current = null;
  }, [firstId]);

  if (messages.length === 0) {
    return <EmptyState title={t("The line is open")}>{t("Write the first message. It is encrypted before it leaves your browser.")}</EmptyState>;
  }

  const time = new Intl.DateTimeFormat(lang, { timeStyle: 'short' });
  const day = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div
      ref={log} role="log" aria-label={t("Messages")} tabIndex={0}
      className="flex flex-1 flex-col overflow-y-auto px-3 pt-4 -outline-offset-4 md:px-6"
      onScroll={({ currentTarget: box }) => {
        wasAtBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
      }}
    >
      {onEarlier && (
        <button type="button" className="btn btn-quiet self-center" disabled={isLoading} onClick={async () => {
          setIsLoading(true);
          heightBefore.current = log.current!.scrollHeight;
          await onEarlier();
          setIsLoading(false);
        }}>{t("Show earlier messages")}</button>
      )}
      {messages.map((message, index) => {
        const previous = messages[index - 1];
        const date = new Date(message.created_at);
        const newDay = !previous || new Date(previous.created_at).toDateString() !== date.toDateString();
        const isFollowUp = !newDay && previous.id_user === message.id_user
          && date.getTime() - new Date(previous.created_at).getTime() < FIVE_MINUTES;

        return (
          <div key={message.id} id={`m${message.id}`} className={index === 0 ? 'mt-auto' : undefined}>
            {newDay && <p className="py-4 text-center text-sm text-muted">{day.format(date)}</p>}
            <MessageBox
              {...actions}
              message={message}
              answered={message.body.reply ? messages.find(({ id }) => id === message.body.reply) ?? null : undefined}
              isFollowUp={isFollowUp}
              isLive={live.has(message.id)}
              isFocused={message.id === focusId}
              time={time.format(date)}
            />
          </div>
        );
      })}
      <div className="pt-4" />
    </div>
  );
}

export default Body;
