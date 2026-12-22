'use client';

import clsx from "clsx";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HiClock } from "react-icons/hi2";
import AlertsSwitch from "./AlertsSwitch";
import Row, { useSentence } from "./Row";
import { useAction, useHertz } from "@/app/components/shell/HertzProvider";
import { isInteraction } from "@/app/components/shell/notificationTexts";
import EmptyState from "@/app/components/ui/EmptyState";
import type { Text } from "@/i18n";
import { useLang, useT } from "@/i18n/client";
import { changeNotifications, getHistory } from "@/server/actions";
import type { MessageRow, Notification, ReadableMessage } from "@/types";
import { summary } from "@/utils/body";
import { plain } from "@/utils/text";

const filters: { label: Text, test: (one: Notification) => boolean }[] = [
  { label: "All", test: () => true },
  { label: "Unread", test: (one) => !one.read_at },
  { label: "Messages", test: isInteraction },
  { label: "Friends", test: (one) => one.kind.startsWith("friend") },
  { label: "Groups", test: (one) => !isInteraction(one) && !one.kind.startsWith("friend") },
];
/** The address asks for at most this many messages. */
const BATCH = 50;

const NotificationsView = () => {
  const t = useT();
  const locale = useLang() === "fr" ? "fr-FR" : "en-GB";
  const run = useAction();
  const sentence = useSentence();
  const { notifications, read } = useHertz();
  const [messages, setMessages] = useState<Map<number, ReadableMessage>>(new Map());
  const [isHistory, setIsHistory] = useState(false);
  const [old, setOld] = useState<{ rows: Notification[], hasMore: boolean } | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState(0);
  const [isAsking, setIsAsking] = useState(false);
  const known = useRef(new Set(notifications.map(({ id }) => id)));

  const loadOld = useCallback(async (before?: number) => {
    const page = await run(getHistory(before));
    if (page) setOld((current) => ({ rows: before ? [...(current?.rows ?? []), ...page.rows] : page.rows, hasMore: page.hasMore }));
    // run is new at each render, and does the same thing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const list = useMemo(() => (isHistory ? old?.rows ?? [] : notifications), [isHistory, old, notifications]);

  // The server only knows that something happened: the words are decrypted here.
  const ids = Array.from(new Set(list.flatMap((one) => one.id_message ?? []))).join();
  useEffect(() => {
    if (!ids) return;
    let stale = false;
    const all = ids.split(",");
    const batches = Array.from({ length: Math.ceil(all.length / BATCH) }, (_, i) => all.slice(i * BATCH, (i + 1) * BATCH));
    Promise.all(batches.map(async (batch) => {
      const answer = await fetch(`/api/messages?ids=${batch}`, { cache: "no-store" });
      return Promise.all(answer.ok ? ((await answer.json()) as MessageRow[]).map(read) : []);
    }))
      .then((found) => !stale && setMessages(new Map(found.flat().map((message) => [message.id, message]))))
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [ids, notifications, read]);

  const textOf = (one: Notification) => {
    const message = messages.get(one.id_message ?? 0);
    return `${sentence(one)} ${message?.state === "ok" ? summary(message.body, t) : ""}`;
  };
  const shown = list.filter(filters[filter].test).filter((one) => !isHistory || plain(textOf(one)).includes(plain(search.trim())));
  const day = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" });
  const nameOfDay = (value: string) => {
    const date = new Date(value).toDateString();
    if (date === new Date().toDateString()) return t("Today");
    if (date === new Date(Date.now() - 86_400_000).toDateString()) return t("Yesterday");
    return day.format(new Date(value));
  };
  const days = Array.from(new Set(shown.map((one) => nameOfDay(one.created_at))));
  const canArchive = notifications.some((one) => one.read_at && one.kind !== "friend_request");
  const show = (history: boolean) => {
    setIsHistory(history);
    setFilter(0);
    setSearch("");
    setIsAsking(false);
    if (history) {
      setOld(null);
      loadOld();
    }
  };

  return (
    <main className="flex flex-1 flex-col overflow-y-auto px-5 py-6 md:px-10">
      <div className="flex w-full max-w-3xl flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h1 className="display text-3xl">{t("Notifications")}</h1>
          <div role="group" aria-label={t("Show")} className="flex gap-1 rounded-control border border-line p-1">
            {([false, true] as const).map((history) => (
              <button key={String(history)} type="button" aria-pressed={isHistory === history} onClick={() => show(history)} className={clsx("btn !min-h-9", isHistory === history ? "btn-main" : "btn-quiet")}>
                {history && <HiClock size={18} aria-hidden="true" />}{t(history ? "History" : "Recent")}
              </button>
            ))}
          </div>
        </div>
        {isHistory ? (
          <label className="mt-4 text-sm font-semibold">{t("Search the history")}
            <input type="search" className="field mt-1.5" placeholder={t("Name, group or words")} value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
        ) : <AlertsSwitch />}
        <div className="mb-2 mt-3 flex flex-wrap items-center justify-between gap-x-4">
          <div role="group" aria-label={t("Show")} className="flex flex-wrap gap-1">
            {filters.map(({ label, test }, index) => (isHistory && label === "Unread" ? null : (
              <button key={label} type="button" aria-pressed={filter === index} onClick={() => setFilter(index)}
                className={clsx("btn", filter === index ? "bg-raised" : "btn-quiet text-muted")}>
                {t(label)} {!isHistory && <span className="tabular-nums">{list.filter(test).length}</span>}
              </button>
            )))}
          </div>
          <div className="flex flex-wrap">
            {!isHistory && notifications.some((one) => !one.read_at) && <button type="button" className="btn btn-quiet !text-signal" onClick={() => run(changeNotifications("read"))}>{t("Mark all as read")}</button>}
            {!isHistory && canArchive && <button type="button" className="btn btn-quiet" onClick={() => run(changeNotifications("archive"))}>{t("Move the read ones to the history")}</button>}
            {isHistory && !!old?.rows.length && !isAsking && <button type="button" className="btn btn-quiet !text-needle" onClick={() => setIsAsking(true)}>{t("Delete the history")}</button>}
          </div>
        </div>
        {isAsking && (
          <div role="alert" className="flex flex-wrap items-center gap-2 rounded-control bg-raised p-3">
            <p className="min-w-48 flex-1">{t("Delete every old notification? They cannot come back.")}</p>
            <button type="button" className="btn btn-main" onClick={async () => {
              if (await run(changeNotifications("erase"))) setOld({ rows: [], hasMore: false });
              setIsAsking(false);
            }}>{t("Delete for good")}</button>
            <button type="button" className="btn btn-quiet" onClick={() => setIsAsking(false)}>{t("Cancel")}</button>
          </div>
        )}
        {isHistory && !old && <p role="status" className="py-8 text-center text-muted">{t("Loading…")}</p>}
        {!shown.length && (!isHistory || old) && (
          <EmptyState title={t("All quiet")}>
            {t(isHistory && !old?.rows.length ? "Your history is empty. A notification comes here 7 days after you read it, or when you move it. It stays for one year."
              : filter === 0 && !isHistory ? "You have no notifications." : "Nothing in this list.")}
          </EmptyState>
        )}
        <div key={`${isHistory}${filter}`} className="page-in">
          {days.map((name) => (
            <section key={name} aria-label={name} className="mt-4">
              <h2 className="text-sm font-semibold text-muted" suppressHydrationWarning>{name}</h2>
              <ul className="divide-y divide-line">
                {shown.filter((one) => nameOfDay(one.created_at) === name).map((one) => (
                  <Row key={one.id} one={one} message={messages.get(one.id_message ?? 0)} locale={locale} isNew={!isHistory && !known.current.has(one.id)}
                    onGone={isHistory ? () => setOld((current) => current && { ...current, rows: current.rows.filter(({ id }) => id !== one.id) }) : undefined} />
                ))}
              </ul>
            </section>
          ))}
          {isHistory && old?.hasMore && <button type="button" className="btn btn-quiet mx-auto mt-4 !flex border border-line" onClick={() => loadOld(old.rows[old.rows.length - 1].id)}>{t("Show older ones")}</button>}
        </div>
      </div>
    </main>
  );
};

export default NotificationsView;
