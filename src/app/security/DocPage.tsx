import Link from "next/link";
import { HiArrowLeft, HiArrowRight } from "react-icons/hi2";
import SiteHeader from "@/app/components/ui/SiteHeader";
import Logo from "@/app/components/ui/Logo";
import type { Text } from "@/i18n";
import { getT } from "@/i18n/server";
import { getAccount } from "@/server/account";
import DocTabs from "./DocTabs";
import "./security.css";

export const CODE = "https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e";
const PAGES: { href: string, name: Text }[] = [
  { href: "/security", name: "Overview" },
  { href: "/security/details", name: "In depth" },
  { href: "/security/keys", name: "Private keys" },
  { href: "/security/protocol", name: "Protocol and libraries" },
];

export interface DocSection { id: string; title: string; body: React.ReactNode }
interface DocPageProps {
  /** Its own address. */
  page: string;
  title: string;
  intro: string;
  contents: string;
  sections: DocSection[];
  /** Under the introduction. */
  start?: React.ReactNode;
  children: React.ReactNode;
}

/** A long page: title, sections, a list of them that stays on screen, and the way to the other pages. */
const DocPage: React.FC<DocPageProps> = async ({ page, title, intro, contents, sections, start, children }) => {
  const t = await getT();
  const { status } = await getAccount();
  const next = PAGES[PAGES.findIndex(({ href }) => href === page) + 1];
  return (
    <main className="min-h-dvh">
      <div className="bg-sky pb-12">
        <SiteHeader isDocs />
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 pt-8 md:grid-cols-[1fr_auto] md:px-10 md:pt-12">
          <div>
            <h1 className="display max-w-2xl text-4xl md:text-6xl">{title}</h1>
            <p className="mt-5 max-w-prose text-lg">{intro}</p>
            {start}
          </div>
          <Logo className="logo-stage hidden h-56 w-56 md:block" />
        </div>
      </div>
      <nav aria-label={t("Pages of the documentation")} className="doc-pages">
        <div className="mx-auto flex max-w-6xl items-stretch md:px-8">
          {status !== "none" && (
            <Link href="/conversations" className="flex min-h-12 shrink-0 items-center gap-2 border-r border-line px-4 text-sm font-semibold hover:bg-raised">
              <HiArrowLeft size={18} aria-hidden="true" /><span className="sr-only sm:not-sr-only">{t("Back to your messages")}</span><span className="sm:hidden" aria-hidden="true">{t("Chat")}</span>
            </Link>
          )}
          <DocTabs page={page} pages={PAGES.map(({ href, name }) => ({ href, name: t(name) }))} />
        </div>
      </nav>
      <div className="mx-auto grid max-w-6xl gap-x-14 px-5 md:px-10 lg:grid-cols-[1fr_15rem]">
        <nav aria-label={contents} className="toc pt-8 lg:order-last lg:pt-14">
          <p className="mb-2 font-semibold">{contents}</p>
          <ul>{sections.map(({ id, title: name }) => <li key={id}><a href={`#${id}`}>{name}</a></li>)}</ul>
        </nav>
        <div className="min-w-0 pb-20">
          {sections.map(({ id, title: name, body }) => (
            <section key={id} id={id} aria-labelledby={`${id}-title`} className="scroll-mt-14 pt-14">
              <h2 id={`${id}-title`} className="display mb-4 text-3xl">{name}</h2>
              {body}
            </section>
          ))}
          <div className="mt-14 border-t border-line pt-6">
            {children}
            {next && <Link href={next.href} className="btn btn-main mt-6">{t("Next page: {name}", { name: t(next.name) })}<HiArrowRight size={18} aria-hidden="true" /></Link>}
          </div>
        </div>
      </div>
    </main>
  );
};

export default DocPage;
