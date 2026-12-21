'use client';

import { useState } from "react";
import { MdOutlineGroupAdd } from 'react-icons/md';
import FriendModal from "@/app/components/modals/FriendModal";
import FriendBox from "./FriendBox";
import { User } from "@supabase/supabase-js";
import {User_Relation, UserMetadata} from "@/types/databases.types";

interface FriendListProps {
  relations: User_Relation[];
  usersMetadata: UserMetadata[],
  user: User;
}

const FriendList: React.FC<FriendListProps> = ({ relations, user, usersMetadata }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const friends = relations
    .map((relation) => (relation.id_user === user.id ? relation.id_other_user : relation.id_user))
    .map((id) => usersMetadata.find((person) => person.id === id))
    .filter((person): person is UserMetadata => !!person);
  const others = usersMetadata.filter((person) => person.id !== user.id && !friends.includes(person));

  return (
    <>
      <FriendModal
        people={others}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
      <aside className="fixed top-20 bottom-20 left-0 w-full lg:w-[25rem] border-r border-gray-200">
        <div className="px-5 h-full flex flex-col">
          <div className="flex justify-between mb-4 pt-4">
            <div className="text-2xl font-bold text-neutral-800">
              Friends
            </div>
            <button
              type="button"
              aria-label="Add a friend"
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
          <div className="
            overflow-y-auto
            flex-1
            "
          >
            {friends.map((friend) => <FriendBox key={friend.id} friend={friend} />)}
          </div>
        </div>
      </aside>
    </>
   );
}
 
export default FriendList;
