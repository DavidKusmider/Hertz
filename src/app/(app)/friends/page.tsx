import type { Metadata } from "next";
import FriendsView from "./components/FriendsView";
import { getT } from "@/i18n/server";

export const generateMetadata = (): Metadata => ({ title: getT()("Friends") });

export default function FriendsPage() {
  return <FriendsView />;
}
