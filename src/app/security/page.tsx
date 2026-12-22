import type { Metadata } from "next";
import SiteHeader from "@/app/components/ui/SiteHeader";
import Logo from "@/app/components/ui/Logo";
import { getLang } from "@/i18n/server";
import { content } from "./content";
import Journey from "./Journey";
import KeysPicture from "./KeysPicture";
import Lab from "./Lab";
import SignalGrid from "./SignalGrid";
import Strength from "./Strength";
import Threats from "./Threats";
import Weight from "./Weight";
import "./security.css";

export const generateMetadata = (): Metadata => ({ title: content[getLang()].title });

export default function SecurityPage() {
  const c = content[getLang()];
  const sections = [
    { id: "journey", title: c.journey.title, body: <><p className="lead">{c.journey.intro}</p><Journey c={c.journey} /></> },
    { id: "keys", title: c.keys.title, body: <KeysPicture c={c.keys} /> },
    { id: "envelope", title: c.lab.title, body: <><p className="lead">{c.lab.intro}</p><Lab c={c.lab} /></> },
    { id: "signal", title: c.signal.title, body: <><p className="lead">{c.signal.text}</p><SignalGrid c={c.signal} /></> },
    { id: "words", title: c.words.title, body: <><p className="lead">{c.words.text}</p><Strength c={c.words} /></> },
    { id: "groups", title: c.weight.title, body: <><p className="lead">{c.weight.text}</p><Weight c={c.weight} /></> },
    { id: "what-if", title: c.threats.title, body: <><p className="lead">{c.threats.intro}</p><Threats c={c.threats} /></> },
    {
      id: "around", title: c.around.title, body: (
        <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {c.around.items.map(({ name, text }) => <div key={name}><dt className="mb-1 font-semibold">{name}</dt><dd>{text}</dd></div>)}
        </dl>
      ),
    },
    { id: "limits", title: c.limits.title, body: <ul className="limits max-w-prose">{c.limits.items.map((text) => <li key={text}>{text}</li>)}</ul> },
  ];

  return (
    <main className="min-h-dvh">
      <div className="bg-sky pb-12">
        <SiteHeader />
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 pt-8 md:grid-cols-[1fr_auto] md:px-10 md:pt-12">
          <div>
            <h1 className="display max-w-2xl text-4xl md:text-6xl">{c.title}</h1>
            <p className="mt-5 max-w-prose text-lg">{c.intro}</p>
          </div>
          <Logo className="logo-stage hidden h-56 w-56 md:block" />
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl gap-x-14 px-5 md:px-10 lg:grid-cols-[1fr_15rem]">
        <nav aria-label={c.contents} className="toc pt-8 lg:order-last lg:pt-14">
          <p className="mb-2 font-semibold">{c.contents}</p>
          <ul>{sections.map(({ id, title }) => <li key={id}><a href={`#${id}`}>{title}</a></li>)}</ul>
        </nav>
        <div className="min-w-0 pb-20">
          {sections.map(({ id, title, body }) => (
            <section key={id} id={id} aria-labelledby={`${id}-title`} className="scroll-mt-6 pt-14">
              <h2 id={`${id}-title`} className="display mb-4 text-3xl">{title}</h2>
              {body}
            </section>
          ))}
          <p className="mt-14 border-t border-line pt-6">{c.end} <a className="font-semibold underline underline-offset-4" href="https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e">{c.code}</a></p>
        </div>
      </div>
    </main>
  );
}
