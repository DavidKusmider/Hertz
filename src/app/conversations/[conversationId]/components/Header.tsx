'use client';

import { HiChevronLeft } from 'react-icons/hi'
import { HiEllipsisHorizontal } from 'react-icons/hi2';
import React, { useState } from "react";
import Link from "next/link";

import ProfileDrawer from "./ProfileDrawer";
import { Group } from "@/types/databases.types";

interface HeaderProps {
  group: Group,
  memberCount: number,
  isCreator: boolean,
}

const Header: React.FC<HeaderProps> = ({ group, memberCount, isCreator }) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const statusText = `${memberCount} ${memberCount === 1 ? 'member' : 'members'}`;

  return (
  <>
    <ProfileDrawer
      groupId={group.id}
      isCreator={isCreator}
      isOpen={drawerOpen}
      onClose={() => setDrawerOpen(false)}
    />
    <div 
      className="
        bg-white 
        w-full 
        flex 
        border-b-[1px] 
        sm:px-4 
        py-3 
        px-4 
        lg:px-6 
        justify-between 
        items-center 
        shadow-sm
      "
    >
      <div className="flex gap-3 items-center">
        <Link
          href="/conversations"
          aria-label="Back to the conversations"
          className="
            lg:hidden 
            block 
            text-sky-500 
            hover:text-sky-600 
            transition 
            cursor-pointer
          "
        >
          <HiChevronLeft size={32} />
        </Link>
        <div className="flex flex-col">
          <div>{group.group_name}</div>
          <div className="text-sm font-light text-neutral-500">
            {statusText}
          </div>
        </div>
      </div>
      <button
        type="button"
        aria-label="Conversation options"
        onClick={() => setDrawerOpen(true)}
        className="
          text-sky-500
          cursor-pointer
          hover:text-sky-600
          transition
        "
      >
        <HiEllipsisHorizontal size={32} />
      </button>
    </div>
    </>
  );
}
 
export default Header;
