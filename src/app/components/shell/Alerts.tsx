'use client';

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "react-hot-toast";
import { HiBell } from "react-icons/hi2";
import { useT } from "@/i18n/client";
import type { MessageRow } from "@/types";
import { useHertz } from "./HertzProvider";
import { notificationTexts, placeOf } from "./notificationTexts";

const KEY = "hertz-alerts";
export const areAlertsOn = () => "Notification" in window && Notification.permission === "granted" && localStorage.getItem(KEY) === "on";
export const setAlerts = (on: boolean) => localStorage.setItem(KEY, on ? "on" : "off");

/** Tells what happens elsewhere: in the page, or by the system when the tab is hidden. Who, never what. */
const Alerts = () => {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const { me, socket, person, notifications, conversations } = useHertz();
  const newest = useRef(notifications[0]?.id ?? 0);

  useEffect(() => {
    const show = (text: string, path: string) => {
      if (!document.hidden || !areAlertsOn()) return;
      try {
        const alert = new Notification("Hertz", { body: text, icon: "/icon.svg", tag: path.split("?")[0] });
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
      const group = conversations.find(({ id }) => id === latest.id_group)?.name ?? latest.detail ?? "";
      const place = placeOf(latest);
      const text = t(notificationTexts[latest.kind], { name: name ?? t("Unknown person"), group });
      if (!latest.read_at) {
        show(text, place);
        const isInView = pathname === "/notifications" || pathname === place.split("?")[0];
        if (!document.hidden && !isInView) {
          toast((shown) => (
            <button type="button" className="text-left font-semibold" onClick={() => {
              toast.dismiss(shown.id);
              router.push(place);
            }}>{text}</button>
          ), { icon: <HiBell size={20} aria-hidden="true" />, duration: 6000 });
        }
      }
    }
    socket?.on("message", onMessage);
    return () => {
      socket?.off("message", onMessage);
    };
  }, [me.id, socket, person, notifications, conversations, pathname, router, t]);

  return null;
};

export default Alerts;
