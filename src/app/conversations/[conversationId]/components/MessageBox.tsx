'use client';

import clsx from "clsx";
import { UserMetadata } from "@/types/databases.types";
import Avatar from "@/app/components/Avatar";

interface MessageBoxProps {
  author?: UserMetadata;
  isOwn: boolean;
  text: string | null;
}

const MessageBox: React.FC<MessageBoxProps> = ({ author, isOwn, text }) => {
  const container = clsx('flex gap-3 p-4', isOwn && 'justify-end');
  const avatar = clsx('shrink-0', isOwn && 'order-2');
  const body = clsx('flex min-w-0 max-w-[80%] flex-col gap-2', isOwn && 'items-end');
  const message = clsx(
    'text-sm w-fit max-w-full overflow-hidden whitespace-pre-wrap break-words p-2',
    isOwn ? 'bg-sky-400 text-white rounded-l-lg' : 'bg-gray-100 rounded-r-lg',
    text === null && 'italic opacity-70'
  );

  return (
    <div className={container}>
      <div className={avatar}>
        <Avatar user={author} />
      </div>
      <div className={body}>
        <div className="text-sm text-gray-500">{author?.user_pseudo ?? 'Unknown user'}</div>
        <div className={message}>{text ?? 'This message cannot be decrypted on this device.'}</div>
      </div>
    </div>
  );
}

export default MessageBox;
