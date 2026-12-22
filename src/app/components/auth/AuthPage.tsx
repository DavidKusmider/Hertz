import Link from "next/link";
import type { Text } from "@/i18n";
import { getT } from "@/i18n/server";
import Logo from "../ui/Logo";
import SiteHeader from "../ui/SiteHeader";
import AuthScene from "./AuthScene";

interface AuthPageProps {
  title: string;
  intro?: string;
  /** What is said next to the form, on wide screens. */
  story?: "signup";
  children: React.ReactNode;
}

const STEPS: [Text, Text][] = [
  ["Confirm your address", "We send you one email. The link opens your account."],
  ["Write down 12 words", "Your browser makes your key. The words bring it back on another device."],
  ["Add a friend", "Once they accept, the line between you is open."],
];

/** Frame of the pages before the app: the line, a few words and the form. */
const AuthPage: React.FC<AuthPageProps> = async ({ title, intro, story, children }) => {
  const t = await getT();
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-sky">
      <AuthScene />
      <SiteHeader />
      <main className="relative mx-auto grid w-full max-w-6xl flex-1 items-start gap-10 px-4 pb-10 pt-28 md:px-10 lg:grid-cols-[1fr_27rem] lg:gap-16 lg:pt-8">
        <div className="logo-stage hidden pt-4 lg:block">
          <Logo className="h-40 w-40" />
          {story === "signup" ? (
            <ol className="mt-8 flex max-w-md flex-col gap-4">
              {STEPS.map(([name, text], index) => (
                <li key={name} className="flex gap-4">
                  <span className="display w-6 shrink-0 text-2xl tabular-nums" aria-hidden="true">{index + 1}</span>
                  <span><strong className="block">{t(name)}</strong>{t(text)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <>
              <p className="display mt-8 max-w-md text-4xl">{t("Two people, one frequency.")}</p>
              <p className="mt-4 max-w-md">
                {t("Your password opens your account. Your 12 words open your messages, and only you have them.")}{" "}
                <Link href="/security" className="font-semibold underline underline-offset-4">{t("See how it works")}</Link>
              </p>
            </>
          )}
        </div>
        <div className="mx-auto w-full max-w-md rounded-panel bg-surface p-6 shadow-float sm:p-8 lg:max-w-none">
          <h1 className="display text-3xl">{title}</h1>
          {intro && <p className="mt-2 text-muted">{intro}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  );
};

export default AuthPage;
