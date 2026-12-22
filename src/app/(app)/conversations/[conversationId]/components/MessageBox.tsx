'use client';

import clsx from "clsx";
import { HiArrowUturnLeft, HiArrowUturnRight, HiClock, HiEllipsisHorizontal, HiPencil, HiTrash } from "react-icons/hi2";
import FileView from "./FileView";
import { useHertz } from "@/app/components/shell/HertzProvider";
import Decrypted from "@/app/components/signal/Decrypted";
import Avatar from "@/app/components/signal/Avatar";
import { useT } from "@/i18n/client";
import type { ReadableMessage } from "@/types";
import { summary } from "@/utils/body";

export interface MessageActions {
  onReply: (message: ReadableMessage) => void;
  onForward: (message: ReadableMessage) => void;
  onEdit: (message: ReadableMessage) => void;
  onDelete: (message: ReadableMessage) => void;
  onReact: (message: ReadableMessage, emoji: string) => void;
}

interface MessageBoxProps extends MessageActions {
  message: ReadableMessage;
  /** The message it replies to. null: it is not there any more. */
  answered?: ReadableMessage | null;
  time: string;
  /** Same author, a moment later: the name is not repeated. */
  isFollowUp: boolean;
  isLive: boolean;
  isFocused: boolean;
  /** Its options are open. The list decides: only one message at a time. */
  isOpen: boolean;
  onToggle: (isOpen: boolean) => void;
}

const EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🎉"];

const MessageBox: React.FC<MessageBoxProps> = ({ message, answered, time, isFollowUp, isLive, isFocused, isOpen, onToggle, onReply, onForward, onEdit, onDelete, onReact }) => {
  const t = useT();
  const { me, person } = useHertz();
  const isOwn = message.id_user === me.id;
  const author = person(message.id_user);
  const nameOf = (id: string) => (id === me.id ? t("You") : person(id)?.user_pseudo ?? t("Unknown person"));
  const { state, body } = message;
  const counts = Array.from(new Set(message.reactions.map(({ emoji }) => emoji)));
  const close = (action: () => void) => () => {
    onToggle(false);
    action();
  };

  const notice = "rounded-bubble border border-dashed border-muted px-4 py-2 text-muted";

  return (
    <div data-open={isOpen || undefined} className={clsx('group flex gap-2.5', isOwn && 'justify-end', isFollowUp ? 'mt-1' : 'mt-4')}>
      {!isOwn && (isFollowUp ? <span className="w-9 shrink-0" /> : <Avatar user={author} className="h-9 w-9" />)}
      <div className={clsx('flex min-w-0 max-w-[88%] flex-col lg:max-w-[65ch]', isOwn && 'items-end')}>
        {!isFollowUp && (
          <p className="mb-1 px-1 text-sm text-muted">
            <span className="font-semibold text-ink">{nameOf(message.id_user)}</span>
            <time dateTime={message.created_at} className="ml-2 tabular-nums">{time}</time>
          </p>
        )}
        {state === "deleted" && <p className={notice}>{t("Message deleted")}</p>}
        {state === "unreadable" && (
          <p className={clsx(notice, "flex items-center gap-3")}>
            <svg viewBox="0 0 36 20" className="w-9 shrink-0" aria-hidden="true">
              <path d="M0 10l3-6 2 11 3-14 2 17 3-12 2 6 3-9 3 15 2-17 3 13 2-8 3 10 2-9 3 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
            {t("This message was not encrypted for the key of this device.")}
          </p>
        )}
        {state === "ok" && (
          <>
            <div className={clsx('flex max-w-full items-center gap-1', isOwn && 'flex-row-reverse')}>
              <div className={clsx(
                'bubble min-w-0 rounded-bubble px-4 py-2 leading-relaxed',
                isOwn ? 'bubble-own rounded-tr-md bg-sky-bubble' : 'rounded-tl-md bg-surface',
                isLive && 'tune-in', isFocused && 'ring-2 ring-signal'
              )}>
                {body.forwarded && <p className="mb-0.5 flex items-center gap-1 text-xs"><HiArrowUturnRight aria-hidden="true" />{t("Forwarded")}</p>}
                {answered !== undefined && (
                  <a href={answered ? `#m${answered.id}` : undefined} className="mb-1.5 block border-l-4 border-signal pl-2.5 text-sm">
                    <span className="block font-semibold">{answered ? nameOf(answered.id_user) : t("Earlier message")}</span>
                    <span className="line-clamp-2 break-words">{answered && (answered.state === "ok" ? summary(answered.body, t) : t("Message deleted"))}</span>
                  </a>
                )}
                {body.file && <FileView file={body.file} />}
                {body.text && <Decrypted text={body.text} isLive={isLive} />}
              </div>
              <button type="button" aria-label={t("Message options")} aria-expanded={isOpen} onClick={() => onToggle(!isOpen)}
                className={clsx("icon-btn message-more !h-8 !w-8", isOpen && "!opacity-100")}>
                <HiEllipsisHorizontal size={20} aria-hidden="true" />
              </button>
            </div>
            {(message.edited_at || message.expires_at || !message.verified) && (
              <p className="flex items-center gap-1.5 px-1 pt-0.5 text-xs text-muted">
                {message.expires_at && <><HiClock size={14} aria-hidden="true" />{t("Disappears")}</>}
                {message.edited_at && <span>{t("Edited")}</span>}
                {!message.verified && <span className="font-semibold text-needle">{t("Signature not verified")}</span>}
              </p>
            )}
            {counts.length > 0 && (
              <ul className="mt-1 flex flex-wrap gap-1">
                {counts.map((emoji) => {
                  const names = message.reactions.filter((one) => one.emoji === emoji).map((one) => nameOf(one.id_user));
                  const isMine = message.reactions.some((one) => one.emoji === emoji && one.id_user === me.id);
                  return (
                    <li key={emoji}>
                      <button type="button" aria-pressed={isMine} title={names.join(", ")} onClick={() => onReact(message, emoji)}
                        className={clsx("reaction flex items-center gap-1 rounded-full border bg-surface px-2.5 py-0.5 text-sm", isMine ? "border-signal" : "border-line")}>
                        {emoji} <span className="tabular-nums">{names.length}</span><span className="sr-only"> {names.join(", ")}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {isOpen && (
              <div className="unfold mt-1 flex flex-wrap items-center rounded-panel bg-raised p-1" role="group" aria-label={t("Message options")}>
                {EMOJIS.map((emoji) => (
                  <button key={emoji} type="button" aria-label={t("React with {emoji}", { emoji })} className="icon-btn emoji-btn !h-10 !w-9 text-lg hover:!bg-surface" onClick={close(() => onReact(message, emoji))}>{emoji}</button>
                ))}
                <button type="button" className="btn btn-quiet !min-h-10 !px-2.5" onClick={close(() => onReply(message))}><HiArrowUturnLeft aria-hidden="true" />{t("Reply")}</button>
                <button type="button" className="btn btn-quiet !min-h-10 !px-2.5" onClick={close(() => onForward(message))}><HiArrowUturnRight aria-hidden="true" />{t("Forward")}</button>
                {isOwn && !body.file?.voice && <button type="button" className="btn btn-quiet !min-h-10 !px-2.5" onClick={close(() => onEdit(message))}><HiPencil aria-hidden="true" />{t("Edit")}</button>}
                {isOwn && <button type="button" className="btn btn-quiet !min-h-10 !px-2.5 !text-needle" onClick={close(() => onDelete(message))}><HiTrash aria-hidden="true" />{t("Delete")}</button>}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default MessageBox;
