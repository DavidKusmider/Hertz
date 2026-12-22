import type { Metadata } from "next";
import NotificationsView from "./NotificationsView";
import { getT } from "@/i18n/server";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getT())("Notifications") });

export default function NotificationsPage() {
  return <NotificationsView />;
}
