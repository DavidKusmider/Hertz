'use client';

import Link from "next/link";
import { useState } from "react";
import { HiChevronLeft, HiEllipsisHorizontal } from 'react-icons/hi2';
import GroupPanel from "./GroupPanel";
import AvatarStack from "@/app/components/signal/AvatarStack";
import { Group, UserMetadata } from "@/types/databases.types";

interface HeaderProps {
  group: Group,
  members: UserMetadata[],
  isCreator: boolean,
}

const Header: React.FC<HeaderProps> = ({ group, members, isCreator }) => {
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  return (
    <header className="flex items-center gap-2 border-b border-line bg-surface py-2 pl-2 pr-2 md:pl-5">
      <GroupPanel group={group} members={members} isCreator={isCreator} isOpen={isPanelOpen} onClose={() => setIsPanelOpen(false)} />
      <Link href="/conversations" aria-label="Back to the conversations" className="icon-btn md:hidden">
        <HiChevronLeft size={26} aria-hidden="true" />
      </Link>
      <AvatarStack users={members} />
      <div className="ml-1 min-w-0 flex-1">
        <h2 className="truncate font-semibold">{group.group_name}</h2>
        <p className="text-sm text-muted">{members.length} {members.length === 1 ? 'member' : 'members'}</p>
      </div>
      <button type="button" aria-label="Conversation options" className="icon-btn" onClick={() => setIsPanelOpen(true)}>
        <HiEllipsisHorizontal size={26} aria-hidden="true" />
      </button>
    </header>
  );
}

export default Header;
