'use client';

import clsx from "clsx";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { HiMagnifyingGlass, HiPlus } from 'react-icons/hi2';
import NewGroupModal from "./NewGroupModal";
import SearchResults from "./SearchResults";
import { useHertz } from "@/app/components/shell/HertzProvider";
import ConversationAvatar from "@/app/components/signal/ConversationAvatar";
import TypingDots from "@/app/components/ui/TypingDots";
import { useLang, useT } from "@/i18n/client";
import type { Conversation, Person } from "@/types";
import { summary } from "@/utils/body";

const shortDate = (value: string, lang: string) => {
  const date = new Date(value);
  const isToday = date.toDateString() === new Date().toDateString();
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", isToday ? { timeStyle: "short" } : { day: "numeric", month: "short" }).format(date);
};

const ConversationList = () => {
  const t = useT();
  const { conversations } = useHertz();
  const conversationId = useParams()?.conversationId;
  const [isCreating, setIsCreating] = useState(false);
  const [search, setSearch] = useState('');
  const words = search.trim();

  return (
    <aside
      aria-label={t("Conversations")}
      className={clsx('w-full flex-col border-line bg-surface md:flex md:w-72 md:border-r lg:w-80', conversationId ? 'hidden' : 'flex')}
    >
      <NewGroupModal isOpen={isCreating} onClose={() => setIsCreating(false)} />
      <div className="flex items-center justify-between py-3 pl-5 pr-3">
        <h1 className="display text-2xl">{t("Chat")}</h1>
        <button type="button" aria-label={t("New conversation")} title={t("New conversation")} onClick={() => setIsCreating(true)} className="icon-btn moves !bg-signal !text-on-signal">
          <HiPlus size={24} aria-hidden="true" />
        </button>
      </div>
      <div className="relative mx-3 mb-2">
        <HiMagnifyingGlass size={20} aria-hidden="true" className="pointer-events-none absolute left-3 top-3 text-muted" />
        <input type="search" className="field !pl-10" autoComplete="off" value={search} maxLength={100}
          aria-label={t("Search your messages")} placeholder={t("Search your messages")} onChange={(event) => setSearch(event.target.value)} />
      </div>

      {words.length > 1 ? <SearchResults words={words} /> : (
        <ul className="flex-1 overflow-y-auto px-2 pb-4">
          {conversations.map((conversation) => (
            <ConversationRow key={conversation.id} conversation={conversation} isOpen={conversationId === conversation.id} />
          ))}
          {conversations.length === 0 && (
            <li className="px-3 py-6 text-muted">
              <p className="mb-3">{t("You have no conversations yet.")}</p>
              <button type="button" className="btn btn-main" onClick={() => setIsCreating(true)}>{t("Start one")}</button>
            </li>
          )}
        </ul>
      )}
    </aside>
  );
}

const ConversationRow: React.FC<{ conversation: Conversation, isOpen: boolean }> = ({ conversation, isOpen }) => {
  const t = useT();
  const lang = useLang();
  const { me, person, isOnline, titleOf, typing, read } = useHertz();
  const [preview, setPreview] = useState<string | null>(null);
  const others = conversation.members.filter((id) => id !== me.id).map(person).filter((one): one is Person => !!one);
  const isTyping = (typing[conversation.id] ?? []).length > 0;
  const { id, last_id, last_user, last_content, last_at } = conversation;

  useEffect(() => {
    let stale = false;
    if (!last_id || !last_user || !last_at) {
      setPreview(null);
      return;
    }
    read({ id: last_id, id_group: id, id_user: last_user, content: last_content, created_at: last_at, edited_at: null, expires_at: null, reaction: [] })
      .then(({ state, body }) => {
        if (stale) return;
        const text = state === "deleted" ? t("Message deleted") : state === "unreadable" ? t("Encrypted message") : summary(body, t);
        setPreview(last_user === me.id ? t("You: {text}", { text }) : text);
      });
    return () => {
      stale = true;
    };
  }, [id, last_id, last_user, last_content, last_at, read, me.id, t]);

  return (
    <li>
      <Link
        href={`/conversations/${conversation.id}`}
        aria-current={isOpen ? 'page' : undefined}
        className={clsx('lively flex items-center gap-3 rounded-control p-3 transition-colors', isOpen ? 'bg-raised' : 'hover:bg-page')}
      >
        <ConversationAvatar conversation={conversation} isOnline={conversation.is_direct && others.some((one) => isOnline(one.id))} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate font-semibold">{titleOf(conversation)}</span>
            {last_at && <span className="shrink-0 text-xs text-muted" suppressHydrationWarning>{shortDate(last_at, lang)}</span>}
          </span>
          <span className="flex items-center justify-between gap-2">
            <span className={clsx("truncate text-sm", isTyping ? "text-signal" : conversation.unread ? "font-medium text-ink" : "text-muted")}>
              {isTyping ? <><TypingDots className="mr-2" />{t("typing…")}</> : preview ?? t("No messages yet")}
            </span>
            {conversation.unread > 0 && <span key={conversation.unread} className="badge pop">{conversation.unread}<span className="sr-only"> {t("new")}</span></span>}
          </span>
        </span>
      </Link>
    </li>
  );
};

export default ConversationList;
