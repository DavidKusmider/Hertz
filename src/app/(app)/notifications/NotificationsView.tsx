'use client';

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { HiXMark } from "react-icons/hi2";
import AlertsSwitch from "./AlertsSwitch";
import { useAction, useHertz } from "@/app/components/shell/HertzProvider";
import { isInteraction, notificationTexts, placeOf } from "@/app/components/shell/notificationTexts";
import Avatar from "@/app/components/signal/Avatar";
import EmptyState from "@/app/components/ui/EmptyState";
import type { Text } from "@/i18n";
import { useLang, useT } from "@/i18n/client";
import { acceptFriend, clearNotifications, readNotifications, removeFriend } from "@/server/actions";
import type { MessageRow, Notification, ReadableMessage } from "@/types";
import { summary } from "@/utils/body";

const filters: { label: Text, test: (one: Notification) => boolean }[] = [
  { label: "All", test: () => true },
  { label: "Unread", test: (one) => !one.read_at },
  { label: "Messages", test: isInteraction },
  { label: "Friends", test: (one) => one.kind.startsWith("friend") },
  { label: "Groups", test: (one) => !isInteraction(one) && !one.kind.startsWith("friend") },
];

const NotificationsView = () => {
  const t = useT();
  const locale = useLang() === "fr" ? "fr-FR" : "en-GB";
  const run = useAction();
  const { notifications, read } = useHertz();
  const [messages, setMessages] = useState<Map<number, ReadableMessage>>(new Map());
  const [filter, setFilter] = useState(0);
  const known = useRef(new Set(notifications.map(({ id }) => id)));

  // The server only knows that something happened: the words are decrypted here.
  const ids = Array.from(new Set(notifications.flatMap((one) => one.id_message ?? []))).join();
  useEffect(() => {
    if (!ids) return;
    let stale = false;
    fetch(`/api/messages?ids=${ids}`, { cache: "no-store" })
      .then((answer) => (answer.ok ? answer.json() : []))
      .then((rows: MessageRow[]) => Promise.all(rows.map(read)))
      .then((all) => !stale && setMessages(new Map(all.map((message) => [message.id, message]))))
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [ids, notifications, read]);

  const shown = notifications.filter(filters[filter].test);
  const day = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" });
  const nameOfDay = (value: string) => {
    const date = new Date(value).toDateString();
    if (date === new Date().toDateString()) return t("Today");
    if (date === new Date(Date.now() - 86_400_000).toDateString()) return t("Yesterday");
    return day.format(new Date(value));
  };
  const days = Array.from(new Set(shown.map((one) => nameOfDay(one.created_at))));
  const canClear = notifications.some((one) => one.read_at && one.kind !== "friend_request");

  return (
    <main className="flex flex-1 flex-col overflow-y-auto px-5 py-6 md:px-10">
      <div className="flex w-full max-w-3xl flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h1 className="display text-3xl">{t("Notifications")}</h1>
          <div className="flex">
            {notifications.some((one) => !one.read_at) && <button type="button" className="btn btn-quiet !text-signal" onClick={() => run(readNotifications())}>{t("Mark all as read")}</button>}
            {canClear && <button type="button" className="btn btn-quiet" onClick={() => run(clearNotifications())}>{t("Clear the read ones")}</button>}
          </div>
        </div>
        <AlertsSwitch />
        <div role="group" aria-label={t("Show")} className="mb-2 flex flex-wrap gap-1">
          {filters.map(({ label, test }, index) => {
            const count = notifications.filter(test).length;
            return (
              <button key={label} type="button" aria-pressed={filter === index} onClick={() => setFilter(index)}
                className={clsx("btn", filter === index ? "bg-raised" : "btn-quiet text-muted")}>
                {t(label)} <span className="tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>
        {!shown.length && <EmptyState title={t("All quiet")}>{t(filter === 0 ? "You have no notifications." : "Nothing in this list.")}</EmptyState>}
        <div key={filter} className="page-in">
          {days.map((name) => (
            <section key={name} aria-label={name} className="mt-4">
              <h2 className="text-sm font-semibold text-muted" suppressHydrationWarning>{name}</h2>
              <ul className="divide-y divide-line">
                {shown.filter((one) => nameOfDay(one.created_at) === name).map((one) => (
                  <Row key={one.id} one={one} message={messages.get(one.id_message ?? 0)} locale={locale} isNew={!known.current.has(one.id)} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
};

const Row: React.FC<{ one: Notification, message?: ReadableMessage, locale: string, isNew: boolean }> = ({ one, message, locale, isNew }) => {
  const t = useT();
  const router = useRouter();
  const run = useAction();
  const { person, conversations } = useHertz();
  const [isLoading, setIsLoading] = useState(false);
  const actor = person(one.id_actor);
  const name = actor?.user_pseudo ?? t("Unknown person");
  const group = conversations.find(({ id }) => id === one.id_group);
  const emoji = one.kind === "reaction" ? message?.reactions.find(({ id_user }) => id_user === one.id_actor)?.emoji : null;
  const time = new Intl.DateTimeFormat(locale, { timeStyle: "short" });

  const open = () => {
    if (!one.read_at) run(readNotifications(one.id));
    if (!one.id_group || group) router.push(placeOf(one));
  };
  const answer = async (action: typeof acceptFriend) => {
    setIsLoading(true);
    await run(action(one.id_actor));
    setIsLoading(false);
  };

  return (
    <li className={clsx("lively flex flex-wrap items-center gap-x-2 py-1", isNew && "arrive")}>
      <button type="button" onClick={open} className="flex min-w-0 flex-1 basis-60 items-center gap-4 rounded-control px-2 py-3 text-left hover:bg-raised">
        <span className="relative">
          <Avatar user={actor} />
          {emoji && <span className="pop absolute -bottom-1.5 -right-2 text-xl">{emoji}</span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className={clsx("block", !one.read_at && "font-semibold")}>{t(notificationTexts[one.kind], { name, group: group?.name ?? one.detail ?? t("a group you have left") })}</span>
          {message?.state === "ok" && <span className="block truncate text-sm">“{summary(message.body, t)}”</span>}
          <span className="block text-sm text-muted" suppressHydrationWarning>{time.format(new Date(one.created_at))}{isInteraction(one) && group && !group.is_direct && `, ${group.name}`}</span>
        </span>
        {!one.read_at && <span className="badge pop">{t("new")}</span>}
      </button>
      {one.kind === "friend_request" ? (
        <span className="ml-auto flex">
          <button type="button" disabled={isLoading} aria-label={t("Accept {name}", { name })} className="btn btn-main" onClick={() => answer(acceptFriend)}>{t("Accept")}</button>
          <button type="button" disabled={isLoading} aria-label={t("Refuse {name}", { name })} className="btn btn-quiet !text-needle" onClick={() => answer(removeFriend)}>{t("Refuse")}</button>
        </span>
      ) : (
        <button type="button" aria-label={t("Remove this notification")} title={t("Remove this notification")} className="icon-btn text-muted" onClick={() => run(clearNotifications(one.id))}>
          <HiXMark size={20} aria-hidden="true" />
        </button>
      )}
    </li>
  );
};

export default NotificationsView;
