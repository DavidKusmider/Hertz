'use client';

import { useState } from "react";
import { MdOutlineGroupAdd } from 'react-icons/md';
import clsx from "clsx";

import useConversation from "@/app/hooks/useConversation";
import GroupChatModal from "@/app/components/modals/GroupChatModal";
import ConversationBox from "./ConversationBox";
import { User } from "@supabase/supabase-js";
import { Group, User_Group, UserMetadata } from "@/types/databases.types";


interface ConversationListProps {
  items: Group[];
  currentUser: User;
  usersMetadata: UserMetadata[],
  userGroupsData: User_Group[],
}

const ConversationList: React.FC<ConversationListProps> = ({ items, currentUser, usersMetadata, userGroupsData }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { conversationId, isOpen } = useConversation();

  const closeModal = () => {
    setIsModalOpen(false)
  }
  return (
    <>
      <GroupChatModal
        isOpen={isModalOpen}
        onClose={closeModal}
        people={usersMetadata.filter((person) => person.id !== currentUser.id)}
      />
      <aside className={clsx(`
        fixed 
        top-20
        bottom-20
        lg:left-0
                lg:w-[25rem] 
        lg:block
        border-r 
        border-gray-200 
      `, isOpen ? 'hidden' : 'block w-full left-0')}>
        <div className="px-5 h-full flex flex-col">
          <div className="flex justify-between mb-4 pt-4">
            <div className="text-2xl font-bold text-neutral-800">
              Groups
            </div>
            <button
              type="button"
              aria-label="New group"
              onClick={() => setIsModalOpen(true)}
              className="
                rounded-full 
                p-2 
                bg-gray-100 
                text-gray-600 
                cursor-pointer 
                hover:opacity-75 
                transition
              "
            >
              <MdOutlineGroupAdd size={20} />
            </button>
          </div>
          <div className="overflow-y-auto flex-1">
            {items.map((item) => {
              const groupUsers = userGroupsData
                .filter((userGroup) => userGroup.id_group === item.id)
                .map((userGroup) => userGroup.id_user);

              const groupUsersMetadata: UserMetadata[] = usersMetadata.filter((userMetadata) =>
                groupUsers.includes(userMetadata.id)
              );

              return (
                <ConversationBox
                  key={item.id}
                  group={item}
                  members={groupUsersMetadata}
                  selected={conversationId === item.id}
                />
              );
            })}
          </div>
        </div>
      </aside>
    </>
  );
}

export default ConversationList;
