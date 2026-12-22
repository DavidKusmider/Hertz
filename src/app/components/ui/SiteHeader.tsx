import Link from "next/link";
import { getT } from "@/i18n/server";
import LangButton from "./LangButton";
import Logo from "./Logo";
import ThemeButton from "./ThemeButton";
import Wordmark from "./Wordmark";

/** Top of the pages that need no account. The home page writes the name itself, much larger. */
const SiteHeader: React.FC<{ isHome?: boolean, isDocs?: boolean }> = async ({ isHome, isDocs }) => {
  const t = await getT();
  return (
    <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 pt-3 md:px-10">
      <Link href="/" aria-label={`Hertz: ${t("Home page")}`} className="flex items-center gap-3 rounded-control p-1">
        <Logo className="h-12 w-12" />
        {!isHome && <span className="hidden sm:block"><Wordmark className="text-4xl" /></span>}
      </Link>
      <nav aria-label={t("Site")} className="flex items-center">
        {!isDocs && <Link href="/security" className="btn btn-quiet !px-3">{t("Security docs")}</Link>}
        <LangButton className="btn btn-quiet !px-3" />
        <ThemeButton />
      </nav>
    </header>
  );
};

export default SiteHeader;
