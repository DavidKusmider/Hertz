'use client';

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { HiArchiveBoxArrowDown, HiArrowUturnLeft, HiTrash } from "react-icons/hi2";
import { useAction, useHertz } from "@/app/components/shell/HertzProvider";
import { isInteraction, notificationTexts, placeOf } from "@/app/components/shell/notificationTexts";
import Avatar from "@/app/components/signal/Avatar";
import type { Text } from "@/i18n";
import { useT } from "@/i18n/client";
import { acceptFriend, changeNotifications, removeFriend } from "@/server/actions";
import type { Notification, ReadableMessage } from "@/types";
import { summary } from "@/utils/body";

export interface RowProps {
  one: Notification;
  message?: ReadableMessage;
  locale: string;
  isNew?: boolean;
  /** Old notifications can be put back or deleted. onGone: it leaves the list. */
  onGone?: () => void;
}

/** What the notification says, in the language of the person. */
export const useSentence = () => {
  const t = useT();
  const { person, conversations } = useHertz();
  return (one: Notification) => t(notificationTexts[one.kind], {
    name: person(one.id_actor)?.user_pseudo ?? t("Unknown person"),
    group: conversations.find(({ id }) => id === one.id_group)?.name ?? one.detail ?? t("a group you have left"),
  });
};

const Row: React.FC<RowProps> = ({ one, message, locale, isNew, onGone }) => {
  const t = useT();
  const router = useRouter();
  const run = useAction();
  const sentence = useSentence();
  const { person, conversations } = useHertz();
  const [isLoading, setIsLoading] = useState(false);
  const actor = person(one.id_actor);
  const name = actor?.user_pseudo ?? t("Unknown person");
  const group = conversations.find(({ id }) => id === one.id_group);
  const emoji = one.kind === "reaction" ? message?.reactions.find(({ id_user }) => id_user === one.id_actor)?.emoji : null;
  const time = new Intl.DateTimeFormat(locale, { timeStyle: "short" });

  const open = () => {
    if (!one.read_at) run(changeNotifications("read", one.id));
    if (!one.id_group || group) router.push(placeOf(one));
  };
  const answer = async (action: typeof acceptFriend) => {
    setIsLoading(true);
    await run(action(one.id_actor));
    setIsLoading(false);
  };
  const button = (label: Text, change: "archive" | "restore" | "erase", Icon: typeof HiTrash) => (
    <button type="button" aria-label={t(label)} title={t(label)} className="icon-btn text-muted"
      onClick={async () => (await run(changeNotifications(change, one.id))) && onGone?.()}>
      <Icon size={20} aria-hidden="true" />
    </button>
  );

  return (
    <li className={clsx("lively flex flex-wrap items-center gap-x-2 py-1", isNew && "arrive")}>
      <button type="button" onClick={open} className="flex min-w-0 flex-1 basis-60 items-center gap-4 rounded-control px-2 py-3 text-left hover:bg-raised">
        <span className="relative">
          <Avatar user={actor} />
          {emoji && <span className="pop absolute -bottom-1.5 -right-2 text-xl">{emoji}</span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className={clsx("block", !one.read_at && "font-semibold")}>{sentence(one)}</span>
          {message?.state === "ok" && <span className="block truncate text-sm">“{summary(message.body, t)}”</span>}
          <span className="block text-sm text-muted" suppressHydrationWarning>{time.format(new Date(one.created_at))}{isInteraction(one) && group && !group.is_direct && `, ${group.name}`}</span>
        </span>
        {!one.read_at && <span className="badge pop">{t("new")}</span>}
      </button>
      {onGone ? (
        <span className="ml-auto flex">
          {button("Put back in the recent ones", "restore", HiArrowUturnLeft)}
          {button("Delete for good", "erase", HiTrash)}
        </span>
      ) : one.kind === "friend_request" ? (
        <span className="ml-auto flex">
          <button type="button" disabled={isLoading} aria-label={t("Accept {name}", { name })} className="btn btn-main" onClick={() => answer(acceptFriend)}>{t("Accept")}</button>
          <button type="button" disabled={isLoading} aria-label={t("Refuse {name}", { name })} className="btn btn-quiet !text-needle" onClick={() => answer(removeFriend)}>{t("Refuse")}</button>
        </span>
      ) : button("Move to the history", "archive", HiArchiveBoxArrowDown)}
    </li>
  );
};

export default Row;
