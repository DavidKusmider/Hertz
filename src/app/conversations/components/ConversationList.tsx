'use client';

import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import { HiPlus } from 'react-icons/hi2';
import NewGroupModal from "./NewGroupModal";
import AvatarStack from "@/app/components/signal/AvatarStack";
import useConversation from "@/app/hooks/useConversation";
import { Group, UserMetadata } from "@/types/databases.types";

interface ConversationListProps {
  conversations: { group: Group, others: UserMetadata[] }[];
  people: UserMetadata[];
}

const ConversationList: React.FC<ConversationListProps> = ({ conversations, people }) => {
  const [isCreating, setIsCreating] = useState(false);
  const { conversationId, isOpen } = useConversation();

  return (
    <aside
      aria-label="Conversations"
      className={clsx('w-full flex-col border-line bg-surface md:flex md:w-72 md:border-r lg:w-80', isOpen ? 'hidden' : 'flex')}
    >
      <NewGroupModal isOpen={isCreating} onClose={() => setIsCreating(false)} people={people} />
      <div className="flex items-center justify-between py-3 pl-5 pr-3">
        <h1 className="display text-2xl">Chat</h1>
        <button type="button" aria-label="New group" title="New group" onClick={() => setIsCreating(true)} className="icon-btn !bg-signal !text-on-signal">
          <HiPlus size={24} aria-hidden="true" />
        </button>
      </div>

      <ul className="flex-1 overflow-y-auto px-2 pb-4">
        {conversations.map(({ group, others }) => (
          <li key={group.id}>
            <Link
              href={`/conversations/${group.id}`}
              aria-current={conversationId === group.id ? 'page' : undefined}
              className={clsx(
                'flex items-center gap-3 rounded-control p-3 transition-colors',
                conversationId === group.id ? 'bg-raised' : 'hover:bg-page'
              )}
            >
              <AvatarStack users={others} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{group.group_name}</span>
                <span className="block truncate text-sm text-muted">
                  {others.length ? others.map((person) => person.user_pseudo).join(', ') : 'Only you'}
                </span>
              </span>
            </Link>
          </li>
        ))}
        {conversations.length === 0 && (
          <li className="px-3 py-6 text-muted">
            <p className="mb-3">You have no conversations yet.</p>
            <button type="button" className="btn btn-main" onClick={() => setIsCreating(true)}>Start one</button>
          </li>
        )}
      </ul>
    </aside>
  );
}

export default ConversationList;
