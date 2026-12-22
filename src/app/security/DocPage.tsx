import SiteHeader from "@/app/components/ui/SiteHeader";
import Logo from "@/app/components/ui/Logo";
import "./security.css";

export const CODE = "https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e";
export interface DocSection { id: string; title: string; body: React.ReactNode }
interface DocPageProps { title: string; intro: string; contents: string; sections: DocSection[]; children: React.ReactNode }

/** A long page: title, sections, and a list of them that stays on screen. */
const DocPage: React.FC<DocPageProps> = ({ title, intro, contents, sections, children }) => (
  <main className="min-h-dvh">
    <div className="bg-sky pb-12">
      <SiteHeader />
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 pt-8 md:grid-cols-[1fr_auto] md:px-10 md:pt-12">
        <div>
          <h1 className="display max-w-2xl text-4xl md:text-6xl">{title}</h1>
          <p className="mt-5 max-w-prose text-lg">{intro}</p>
        </div>
        <Logo className="logo-stage hidden h-56 w-56 md:block" />
      </div>
    </div>
    <div className="mx-auto grid max-w-6xl gap-x-14 px-5 md:px-10 lg:grid-cols-[1fr_15rem]">
      <nav aria-label={contents} className="toc pt-8 lg:order-last lg:pt-14">
        <p className="mb-2 font-semibold">{contents}</p>
        <ul>{sections.map(({ id, title: name }) => <li key={id}><a href={`#${id}`}>{name}</a></li>)}</ul>
      </nav>
      <div className="min-w-0 pb-20">
        {sections.map(({ id, title: name, body }) => (
          <section key={id} id={id} aria-labelledby={`${id}-title`} className="scroll-mt-6 pt-14">
            <h2 id={`${id}-title`} className="display mb-4 text-3xl">{name}</h2>
            {body}
          </section>
        ))}
        <div className="mt-14 border-t border-line pt-6">{children}</div>
      </div>
    </div>
  </main>
);

export default DocPage;
