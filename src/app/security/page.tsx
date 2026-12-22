import type { Metadata } from "next";
import { getLang } from "@/i18n/server";
import { content } from "./content";
import DocPage, { CODE } from "./DocPage";
import Journey from "./Journey";
import KeysPicture from "./KeysPicture";
import Lab from "./Lab";
import Library from "./Library";
import SignalGrid from "./SignalGrid";
import Strength from "./Strength";
import Threats from "./Threats";
import Weight from "./Weight";

export const generateMetadata = async (): Promise<Metadata> => ({ title: content[await getLang()].title });

export default async function SecurityPage() {
  const c = content[await getLang()];
  const sections = [
    { id: "pages", title: c.library.title, body: <><p className="lead">{c.library.intro}</p><Library /></> },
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
    <DocPage page="/security" title={c.title} intro={c.intro} contents={c.contents} sections={sections}
      start={<a href="#pages" className="btn btn-home mt-6">{c.deeper.link}</a>}>
      <p className="mb-5 max-w-prose">{c.deeper.text}</p>
      <p>{c.end} <a className="font-semibold underline underline-offset-4" href={CODE}>{c.code}</a></p>
    </DocPage>
  );
}
