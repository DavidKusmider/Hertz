'use client';

import Link from "next/link";
import { useEffect, useState } from "react";
import { useHertz } from "@/app/components/shell/HertzProvider";
import { useLang, useT } from "@/i18n/client";
import type { MessageRow, ReadableMessage } from "@/types";

/** Ignores case and accents. */
const plain = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** A few words around the match. */
function excerpt(text: string, words: string) {
  const at = Math.max(0, plain(text).indexOf(plain(words)) - 24);
  return `${at ? "…" : ""}${text.slice(at, at + 110)}${text.length > at + 110 ? "…" : ""}`;
}

/** The server cannot read messages: they are decrypted, then searched, here. */
const SearchResults: React.FC<{ words: string }> = ({ words }) => {
  const t = useT();
  const lang = useLang();
  const { conversations, person, titleOf, read, me } = useHertz();
  const [messages, setMessages] = useState<ReadableMessage[] | null>(null);

  useEffect(() => {
    let stale = false;
    fetch("/api/messages", { cache: "no-store" })
      .then((answer) => (answer.ok ? answer.json() : []))
      .then((rows: MessageRow[]) => Promise.all(rows.map(read)))
      .then((all) => !stale && setMessages(all.filter(({ state }) => state === "ok")))
      .catch(() => !stale && setMessages([]));
    return () => {
      stale = true;
    };
  }, [read]);

  const wanted = plain(words);
  const groups = conversations.filter((conversation) => plain(titleOf(conversation)).includes(wanted));
  const found = (messages ?? []).filter(({ body }) => plain(`${body.text} ${body.file?.name ?? ""}`).includes(wanted)).slice(0, 50);
  const date = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short" });

  return (
    <div className="flex-1 overflow-y-auto px-2 pb-4" aria-live="polite">
      <ul>
        {groups.map((conversation) => (
          <li key={conversation.id}>
            <Link href={`/conversations/${conversation.id}`} className="block truncate rounded-control p-3 font-semibold hover:bg-page">{titleOf(conversation)}</Link>
          </li>
        ))}
        {found.map((message) => {
          const conversation = conversations.find(({ id }) => id === message.id_group);
          if (!conversation) return null;
          return (
            <li key={message.id}>
              <Link href={`/conversations/${message.id_group}?m=${message.id}`} className="block rounded-control p-3 hover:bg-page">
                <span className="flex justify-between gap-2 text-sm text-muted">
                  <span className="truncate">{titleOf(conversation)}, {message.id_user === me.id ? t("You") : person(message.id_user)?.user_pseudo}</span>
                  <span className="shrink-0">{date.format(new Date(message.created_at))}</span>
                </span>
                <span className="block break-words">{excerpt(message.body.text || message.body.file?.name || "", words)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {messages === null && <p className="p-3 text-muted">{t("Decrypting your messages…")}</p>}
      {messages !== null && !found.length && !groups.length && <p className="p-3 text-muted">{t("Nothing found for “{words}”.", { words })}</p>}
      {messages !== null && messages.length >= 1000 && <p className="p-3 text-sm text-muted">{t("The search covers your 1000 latest messages.")}</p>}
    </div>
  );
};

export default SearchResults;
