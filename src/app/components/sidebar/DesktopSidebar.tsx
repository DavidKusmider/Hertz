'use client';

import clsx from "clsx";
import { useContext, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { User } from "@supabase/supabase-js"
import DesktopItem from "./DesktopItem";
import Avatar from "../Avatar";
import useRoutes from "@/app/hooks/useRoutes";
import useConversation from "@/app/hooks/useConversation";
import ConversationList from "@/app/conversations/components/ConversationList";
import FriendList from "@/app/friends/components/FriendList";
import { SocketContext } from "@/app/conversations/socketContext";
import { Group, User_Group, User_Relation, UserMetadata } from "@/types/databases.types"

interface DesktopSidebarProps {
  currentUser: User;
  groups: Group[];
  friends: User_Relation[],
  usersMetadata: UserMetadata[],
  userGroupsData: User_Group[],
}

const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  currentUser,
  groups,
  friends,
  usersMetadata,
  userGroupsData
}) => {
  const routes = useRoutes();
  const router = useRouter();
  const pathname = usePathname();
  const { isOpen: isConversationOpen } = useConversation();
  const socket = useContext(SocketContext);

  useEffect(() => {
    const reload = () => router.refresh();
    socket.on("groups_changed", reload);
    return () => {
      socket.off("groups_changed", reload);
    };
  }, [socket, router]);

  const conversations = groups.filter((group) =>
    userGroupsData.some((link) => link.id_group === group.id && link.id_user === currentUser.id)
  );

  return (
    <div className={clsx(`
      fixed
      inset-y-0
      left-0
      z-40
      w-full
      lg:w-[25rem]
      xl:px-6
      overflow-y-auto
      pb-4
      lg:flex
      flex-col
      justify-between
      bg-white
    `, isConversationOpen ? 'hidden' : 'flex')}>
      <nav className="mt-4 flex flex-row justify-between" aria-label="Main">
        <div className="flex flex-row items-center space-x-10 m-auto">
          {routes.map((item) => <DesktopItem key={item.label} {...item} />)}
        </div>
      </nav>

      {pathname === '/friends' ? (
        <FriendList relations={friends} usersMetadata={usersMetadata} user={currentUser} />
      ) : pathname === '/notifications' ? (
        <div className="absolute top-20 left-5 text-2xl font-bold text-neutral-800">
          Notifications
        </div>
      ) : (
        <ConversationList
          items={conversations}
          currentUser={currentUser}
          usersMetadata={usersMetadata}
          userGroupsData={userGroupsData}
        />
      )}

      <div className="mt-4 flex flex-col justify-between items-center">
        <Avatar user={usersMetadata.find((person) => person.id === currentUser.id)} />
      </div>
    </div>
  );
}

export default DesktopSidebar;
