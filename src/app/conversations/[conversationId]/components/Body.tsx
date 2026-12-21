'use client';

import { useEffect, useRef, useState } from "react";
import MessageBox from "./MessageBox";
import EmptyState from "@/app/components/ui/EmptyState";
import { ChatMessage, UserMetadata } from "@/types/databases.types"

interface BodyProps {
  messages: ChatMessage[];
  usersMetadata: UserMetadata[];
  userId: string;
}

const FIVE_MINUTES = 5 * 60 * 1000;

const Body: React.FC<BodyProps> = ({ messages, usersMetadata, userId }) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  // The server does not know the time zone of the reader: UTC until the page is ready.
  const [timeZone, setTimeZone] = useState<string | undefined>('UTC');

  useEffect(() => setTimeZone(undefined), []);
  useEffect(() => {
    bottomRef.current?.scrollIntoView();
  }, [messages.length]);

  const time = new Intl.DateTimeFormat('en-GB', { timeStyle: 'short', timeZone });
  const day = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone });

  if (messages.length === 0) {
    return <EmptyState title="The line is open">Write the first message. It is encrypted before it leaves your browser.</EmptyState>;
  }

  return (
    <div role="log" aria-label="Messages" className="flex flex-1 flex-col overflow-y-auto px-3 pt-4 md:px-6">
      {messages.map((message, index) => {
        const previous = messages[index - 1];
        const date = new Date(message.created_at);
        const newDay = !previous || day.format(new Date(previous.created_at)) !== day.format(date);
        const isFollowUp = !newDay && previous.id_user === message.id_user
          && date.getTime() - new Date(previous.created_at).getTime() < FIVE_MINUTES;

        return (
          <div key={message.id} className={index === 0 ? 'mt-auto' : undefined}>
            {newDay && <p className="py-4 text-center text-sm text-muted">{day.format(date)}</p>}
            <MessageBox
              author={usersMetadata.find((person) => person.id === message.id_user)}
              isOwn={message.id_user === userId}
              isFollowUp={isFollowUp}
              time={time.format(date)}
              message={message}
            />
          </div>
        );
      })}
      <div className="pt-4" ref={bottomRef} />
    </div>
  );
}

export default Body;
