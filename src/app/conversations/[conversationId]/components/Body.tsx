'use client';

import { useEffect, useRef } from "react";
import MessageBox from "./MessageBox";
import { ChatMessage, UserMetadata } from "@/types/databases.types"

interface BodyProps {
  messages: ChatMessage[];
  usersMetadata: UserMetadata[];
  userId: string;
}

const Body: React.FC<BodyProps> = ({ messages, usersMetadata, userId }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView();
  }, [messages.length]);

  return (
    <div className="flex-1 overflow-y-auto">
      {messages.map((message) => (
        <MessageBox
          key={message.id}
          author={usersMetadata.find((person) => person.id === message.id_user)}
          isOwn={message.id_user === userId}
          text={message.text}
        />
      ))}
      <div className="pt-4" ref={bottomRef} />
    </div>
  );
}

export default Body;
