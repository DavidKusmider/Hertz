import type { Metadata } from "next";
import FriendsView from "./components/FriendsView";
import { getT } from "@/i18n/server";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getT())("Friends") });

export default function FriendsPage() {
  return <FriendsView />;
}
