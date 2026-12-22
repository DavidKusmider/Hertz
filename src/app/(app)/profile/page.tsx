import type { Metadata } from "next";
import ProfileView from "./ProfileView";
import { getT } from "@/i18n/server";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getT())("Profile") });

export default function ProfilePage() {
  return <ProfileView />;
}
