'use client';

import Link from "next/link";
import { useParams } from "next/navigation";
import { useT } from "@/i18n/client";
import Logo from "../ui/Logo";
import ThemeButton from "../ui/ThemeButton";
import Wordmark from "../ui/Wordmark";

/** The name of the app on a phone. An open conversation needs the room, so its header shows the logo alone. */
const PhoneBar = () => {
  const t = useT();
  if (useParams()?.conversationId) return null;
  return (
    <div className="flex shrink-0 items-center justify-between border-b border-line bg-surface py-1.5 pl-3 pr-2 md:hidden">
      <Link href="/" aria-label={t("Home page")} className="flex items-center gap-2 rounded-control p-1"><Logo className="h-9 w-9" /><Wordmark className="text-2xl" /></Link>
      <ThemeButton className="icon-btn" />
    </div>
  );
};

export default PhoneBar;
