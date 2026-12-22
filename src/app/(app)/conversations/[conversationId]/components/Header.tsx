'use client';

import Link from "next/link";
import { useState } from "react";
import { HiChevronLeft, HiClock, HiEllipsisHorizontal } from 'react-icons/hi2';
import GroupPanel from "./GroupPanel";
import { useHertz } from "@/app/components/shell/HertzProvider";
import Logo from "@/app/components/ui/Logo";
import ConversationAvatar from "@/app/components/signal/ConversationAvatar";
import { useT } from "@/i18n/client";
import type { Conversation, Person } from "@/types";

const Header: React.FC<{ conversation: Conversation }> = ({ conversation }) => {
  const t = useT();
  const { me, person, isOnline, titleOf } = useHertz();
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const others = conversation.members.filter((id) => id !== me.id).map(person).filter((one): one is Person => !!one);
  const online = others.filter(({ id }) => isOnline(id)).length;

  return (
    <header className="flex items-center gap-2 border-b border-line bg-surface py-2 pl-2 pr-2 md:pl-5" style={conversation.tint === null ? undefined : { boxShadow: `inset 0 4px var(--key-${conversation.tint})` }}>
      <GroupPanel conversation={conversation} isOpen={isPanelOpen} onClose={() => setIsPanelOpen(false)} />
      <Link href="/conversations" aria-label={t("Back to the conversations")} className="icon-btn md:hidden">
        <HiChevronLeft size={26} aria-hidden="true" />
      </Link>
      <h2 className="min-w-0 flex-1">
        <button type="button" title={t("Photos, files, members and settings")} className="lively conversation-name -my-1 flex max-w-full items-center gap-3 rounded-control p-1 text-left" onClick={() => setIsPanelOpen(true)}>
          <ConversationAvatar conversation={conversation} />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{titleOf(conversation)}</span>
            <span className="flex items-center gap-1.5 text-sm text-muted">
              {conversation.is_direct ? t(online ? "Online" : "Offline")
                : t("{count} members, {online} online", { count: conversation.members.length, online: online + 1 })}
              {conversation.ttl && <span role="img" aria-label={t("Messages disappear")} title={t("Messages disappear")}><HiClock size={16} aria-hidden="true" /></span>}
            </span>
          </span>
        </button>
      </h2>
      <Link href="/" aria-label={t("Home page")} className="icon-btn lively md:hidden"><Logo className="h-8 w-8" /></Link>
      <button type="button" aria-label={t("Conversation options")} className="icon-btn" onClick={() => setIsPanelOpen(true)}>
        <HiEllipsisHorizontal size={26} aria-hidden="true" />
      </button>
    </header>
  );
}

export default Header;
