import clsx from "clsx";
import Avatar from "@/app/components/signal/Avatar";
import { ChatMessage, UserMetadata } from "@/types/databases.types";

interface MessageBoxProps {
  author?: UserMetadata;
  message: ChatMessage;
  time: string;
  isOwn: boolean;
  /** Same author, a moment later: the name is not repeated. */
  isFollowUp: boolean;
}

const MessageBox: React.FC<MessageBoxProps> = ({ author, message, time, isOwn, isFollowUp }) => (
  <div className={clsx('flex gap-2.5', isOwn && 'justify-end', isFollowUp ? 'mt-1' : 'mt-4')}>
    {!isOwn && (isFollowUp ? <span className="w-9 shrink-0" /> : <Avatar user={author} className="h-9 w-9" />)}
    <div className={clsx('flex min-w-0 max-w-[82%] flex-col lg:max-w-[65ch]', isOwn && 'items-end')}>
      {!isFollowUp && (
        <p className="mb-1 px-1 text-sm text-muted">
          <span className="font-semibold text-ink">{isOwn ? 'You' : author?.user_pseudo ?? 'Unknown user'}</span>
          <time dateTime={message.created_at} className="ml-2 tabular-nums">{time}</time>
        </p>
      )}
      {message.text === null ? (
        <p className="flex items-center gap-3 rounded-bubble border border-dashed border-muted px-4 py-2 text-muted">
          <svg viewBox="0 0 36 20" className="w-9 shrink-0" aria-hidden="true">
            <path d="M0 10l3-6 2 11 3-14 2 17 3-12 2 6 3-9 3 15 2-17 3 13 2-8 3 10 2-9 3 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
          This device does not have the key for this message.
        </p>
      ) : (
        <p className={clsx(
          'w-fit max-w-full whitespace-pre-wrap break-words rounded-bubble px-4 py-2 leading-relaxed',
          isOwn ? 'rounded-tr-md bg-sky-bubble' : 'rounded-tl-md bg-surface',
          message.live && 'tune-in'
        )}>{message.text}</p>
      )}
    </div>
  </div>
);

export default MessageBox;
