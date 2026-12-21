import type { Metadata } from "next";
import NotificationsView from "./NotificationsView";
import { getT } from "@/i18n/server";

export const generateMetadata = (): Metadata => ({ title: getT()("Notifications") });

export default function NotificationsPage() {
  return <NotificationsView />;
}
