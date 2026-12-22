'use client';

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useT } from "@/i18n/client";
import type { MessageRow } from "@/types";
import { useHertz } from "./HertzProvider";

const KEY = "hertz-alerts";
export const areAlertsOn = () => "Notification" in window && Notification.permission === "granted" && localStorage.getItem(KEY) === "on";
export const setAlerts = (on: boolean) => localStorage.setItem(KEY, on ? "on" : "off");

/** Shown by the system when the tab is hidden: who writes, never what. */
const Alerts = () => {
  const t = useT();
  const router = useRouter();
  const { me, socket, person, notifications } = useHertz();
  const newest = useRef(notifications[0]?.id ?? 0);

  useEffect(() => {
    const show = (text: string, path: string) => {
      if (!document.hidden || !areAlertsOn()) return;
      try {
        const alert = new Notification("Hertz", { body: text, icon: "/icon.svg", tag: path });
        alert.onclick = () => {
          window.focus();
          router.push(path);
          alert.close();
        };
      } catch {
        // Chrome on Android only allows them from a service worker.
      }
    };
    const onMessage = (row: MessageRow, isNew: boolean) => {
      if (isNew && row.id_user !== me.id) show(t("New message from {name}", { name: person(row.id_user)?.user_pseudo ?? t("Unknown person") }), `/conversations/${row.id_group}`);
    };
    const [latest] = notifications;
    if (latest && latest.id > newest.current) {
      newest.current = latest.id;
      const name = person(latest.id_actor)?.user_pseudo;
      if (!latest.read_at && name) show(t("News from {name}", { name }), "/notifications");
    }
    socket?.on("message", onMessage);
    return () => {
      socket?.off("message", onMessage);
    };
  }, [me.id, socket, person, notifications, router, t]);

  return null;
};

export default Alerts;
