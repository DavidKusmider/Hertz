'use client';

import clsx from "clsx";
import { useState } from "react";
import AvatarStack from "./AvatarStack";
import { useHertz } from "../shell/HertzProvider";
import type { Conversation, Person } from "@/types";

type Look = Pick<Conversation, "emoji" | "tint" | "picture">;

/** The face of a group: its picture, or its emoji on its colour. */
export const GroupFace: React.FC<{ look: Look, className?: string }> = ({ look: { emoji, tint, picture }, className = "h-10 w-10 text-xl" }) => {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <span className={clsx("avatar grid shrink-0 place-items-center overflow-hidden", className)} style={{ background: `var(${tint === null ? "--raised" : `--key-${tint}`})` }} aria-hidden="true">
      {picture && failed !== picture
        // eslint-disable-next-line @next/next/no-img-element -- already a small square
        ? <img src={picture} alt="" onError={() => setFailed(picture)} className="h-full w-full object-cover" />
        : emoji || (
          <svg viewBox="0 0 44 44" className="h-full w-full text-ink"><path d="M4 22q4.5-16 9 0t9 0 9 0 9 0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
        )}
    </span>
  );
};

const ConversationAvatar: React.FC<{ conversation: Conversation, isOnline?: boolean }> = ({ conversation, isOnline }) => {
  const { me, person } = useHertz();
  if (!conversation.is_direct && (conversation.picture || conversation.emoji || conversation.tint !== null)) return <GroupFace look={conversation} />;
  return <AvatarStack isOnline={isOnline} users={conversation.members.filter((id) => id !== me.id).map(person).filter((one): one is Person => !!one)} />;
};

export default ConversationAvatar;
