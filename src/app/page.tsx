import Link from "next/link";
import Tuner from "./components/home/Tuner";
import LangButton from "./components/ui/LangButton";
import LookPicker from "./components/ui/LookPicker";
import ThemeButton from "./components/ui/ThemeButton";
import Wordmark from "./components/ui/Wordmark";
import { getT } from "@/i18n/server";
import { getAccount } from "@/server/account";

export default async function Home() {
  const { status } = await getAccount();
  const t = getT();

  return (
    <div className="flex min-h-dvh flex-col bg-sky">
      <main className="flex-1 pb-10">
        <div className="mx-auto grid max-w-6xl items-end gap-x-10 gap-y-7 px-5 pb-8 pt-6 md:px-10 lg:grid-cols-[1fr_18rem] lg:pt-12">
          <h1><Wordmark className="-ml-[0.055em] text-[26vw] lg:text-[min(17.5vw,14rem)]" /></h1>
          <div className="flex flex-col items-start gap-5">
            <p className="text-lg leading-snug">{t("Encrypted messages, tuned to the people you choose. For everyone else, they are noise.")}</p>
            {status === "none" ? (
              <div className="flex flex-wrap gap-2">
                <Link href="/signup" className="btn btn-home">{t("Create an account")}</Link>
                <Link href="/login" className="btn btn-quiet">{t("Sign in")}</Link>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Link href="/conversations" className="btn btn-home">{t("Open your conversations")}</Link>
                <form action="/auth/logout" method="post"><button type="submit" className="btn btn-quiet">{t("Logout")}</button></form>
              </div>
            )}
          </div>
        </div>
        <Tuner />
      </main>
      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 pb-4 text-sm md:px-10">
        <p>{t("A project by CY Tech students.")} <a className="underline underline-offset-4" href="https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e">{t("Read the code")}</a></p>
        <div className="flex flex-wrap items-center gap-2">
          <LookPicker />
          <LangButton />
          <ThemeButton />
        </div>
      </footer>
    </div>
  );
}
