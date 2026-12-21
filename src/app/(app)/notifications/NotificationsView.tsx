'use client';

import clsx from "clsx";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useHertz } from "@/app/components/shell/HertzProvider";
import Avatar from "@/app/components/signal/Avatar";
import EmptyState from "@/app/components/ui/EmptyState";
import type { Text } from "@/i18n";
import { useLang, useT } from "@/i18n/client";
import { readNotifications } from "@/server/actions";
import type { Notification } from "@/types";

const texts: Record<Notification["kind"], Text> = {
  friend_request: "{name} wants to be your friend.",
  friend_accepted: "{name} is now your friend.",
  group_added: "{name} added you to “{group}”.",
};

const NotificationsView = () => {
  const t = useT();
  const lang = useLang();
  const { notifications, person, conversations } = useHertz();
  // Read as soon as they are shown, but still marked as new until the next visit.
  const [fresh, setFresh] = useState<number[]>([]);
  useEffect(() => {
    const unread = notifications.filter((one) => !one.read_at).map((one) => one.id);
    if (!unread.length) return;
    setFresh((current) => Array.from(new Set([...current, ...unread])));
    readNotifications();
  }, [notifications]);
  const date = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { dateStyle: "medium", timeStyle: "short" });

  return (
    <main className="flex flex-1 flex-col overflow-y-auto px-5 py-6 md:px-10">
      <h1 className="display text-3xl">{t("Notifications")}</h1>
      {notifications.length === 0 && <EmptyState title={t("All quiet")}>{t("You have no notifications.")}</EmptyState>}
      <ul className="mt-3 max-w-3xl divide-y divide-line">
        {notifications.map((one) => {
          const actor = person(one.id_actor);
          const group = conversations.find(({ id }) => id === one.id_group);
          return (
            <li key={one.id}>
              <Link href={one.kind === "group_added" ? `/conversations/${one.id_group}` : "/friends"} className="flex items-center gap-4 rounded-control py-3 hover:bg-raised">
                <Avatar user={actor} />
                <span className="min-w-0 flex-1">
                  <span className={clsx("block", fresh.includes(one.id) && "font-semibold")}>{t(texts[one.kind], { name: actor?.user_pseudo ?? "?", group: group?.name ?? "?" })}</span>
                  <span className="block text-sm text-muted" suppressHydrationWarning>{date.format(new Date(one.created_at))}</span>
                </span>
                {fresh.includes(one.id) && <span className="badge">{t("new")}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
};

export default NotificationsView;
