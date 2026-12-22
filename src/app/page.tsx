import Link from "next/link";
import Tuner from "./components/home/Tuner";
import Edge from "./components/home/Edge";
import ChatDemo from "./components/home/ChatDemo";
import { homeContent } from "./components/home/content";
import Logo from "./components/ui/Logo";
import LookPicker from "./components/ui/LookPicker";
import SiteHeader from "./components/ui/SiteHeader";
import Wordmark from "./components/ui/Wordmark";
import { getLang, getT } from "@/i18n/server";
import { getAccount } from "@/server/account";
import { formToken } from "@/server/formToken";

export default async function Home() {
  const { status } = await getAccount();
  const t = await getT();
  const token = await formToken();
  const c = homeContent[await getLang()];

  return (
    <div className="min-h-dvh">
      <main>
        <div className="bg-sky pb-10">
          <SiteHeader isHome />
        <div className="mx-auto grid max-w-6xl items-end gap-x-10 gap-y-7 px-5 pb-8 pt-6 md:px-10 lg:grid-cols-[1fr_18rem]">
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
                <form action="/auth/logout" method="post"><input type="hidden" name="token" value={token} /><button type="submit" className="btn btn-quiet">{t("Logout")}</button></form>
              </div>
            )}
          </div>
        </div>
        <Tuner />
        </div>

        <section aria-labelledby="chat-title" className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-8 px-5 py-16 md:px-10 lg:grid-cols-[1fr_30rem] lg:py-24">
          <div className="min-w-0">
            <h2 id="chat-title" className="display max-w-lg text-3xl sm:text-4xl">{c.chat.title}</h2>
            <p className="mt-5 max-w-md text-lg">{c.chat.text}</p>
          </div>
          <ChatDemo c={c.chat} />
        </section>

        <Edge signal="stations" className="bg-page fill-surface" />
        <section aria-labelledby="features-title" className="bg-surface">
          <div className="mx-auto max-w-6xl px-5 pb-14 pt-10 md:px-10">
            <h2 id="features-title" className="display mb-8 text-3xl">{c.features.title}</h2>
            <dl className="grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {c.features.items.map(({ name, text }) => <div key={name}><dt className="mb-1 text-lg font-semibold">{name}</dt><dd className="text-muted">{text}</dd></div>)}
            </dl>
          </div>
        </section>

        <Edge signal="halves" className="bg-surface fill-page" />
        <section aria-labelledby="knows-title">
          <div className="mx-auto max-w-6xl px-5 pb-14 pt-10 md:px-10">
            <h2 id="knows-title" className="display mb-8 text-3xl">{c.knows.title}</h2>
            <div className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
              {([[c.knows.yes, c.knows.yesItems], [c.knows.no, c.knows.noItems]] as const).map(([name, items]) => (
                <div key={name}>
                  <h3 className="mb-2 text-lg font-semibold">{name}</h3>
                  <ul className="divide-y divide-line border-y border-line">{items.map((text) => <li key={text} className="py-3">{text}</li>)}</ul>
                </div>
              ))}
            </div>
            <Link href="/security" className="btn btn-main mt-8">{c.knows.more}</Link>
          </div>
        </section>

        <Edge signal="echo" className="bg-page fill-surface" />
        <section aria-labelledby="questions-title" className="bg-surface">
          <div className="mx-auto max-w-6xl px-5 pb-14 pt-10 md:px-10">
            <h2 id="questions-title" className="display mb-6 text-3xl">{c.questions.title}</h2>
            <div className="max-w-3xl divide-y divide-line border-y border-line">
              {c.questions.items.map(({ name, text }) => (
                <details key={name} className="question">
                  <summary>{name}</summary>
                  <p className="max-w-prose pb-5 text-muted">{text}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <Edge signal="tuned" className="bg-surface fill-sky" />
        <section aria-labelledby="end-title" className="logo-stage bg-sky">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-10 gap-y-6 px-5 py-14 md:px-10">
            <Logo className="h-28 w-28" />
            <div className="min-w-0 flex-1 basis-72">
              <h2 id="end-title" className="display text-3xl sm:text-4xl">{c.end.title}</h2>
              <p className="mt-3">{c.end.text}</p>
            </div>
            <Link href={status === "none" ? "/signup" : "/conversations"} className="btn btn-home">{t(status === "none" ? "Create an account" : "Open your conversations")}</Link>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-6 text-sm md:px-10">
        <p>{t("A project by CY Tech students.")} <a className="underline underline-offset-4" href="https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e">{t("Read the code")}</a></p>
        <LookPicker />
      </footer>
    </div>
  );
}
