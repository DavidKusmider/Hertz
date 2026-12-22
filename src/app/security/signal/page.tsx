import type { Metadata } from "next";
import { getLang } from "@/i18n/server";
import DocPage from "../DocPage";
import Facts from "../Facts";
import Flows from "../Flows";
import Table from "../Table";
import { signalPage } from "./content";
import Ratchet from "./Ratchet";
import "./signal.css";

export const generateMetadata = async (): Promise<Metadata> => ({ title: signalPage[await getLang()].title });

export default async function SignalPage() {
  const c = signalPage[await getLang()];
  const sections = [
    { id: "first-message", title: c.flows.title, body: <><p className="lead">{c.flows.intro}</p><Flows c={c.flows} /></> },
    { id: "ratchet", title: c.ratchet.title, body: <><p className="lead">{c.ratchet.intro}</p><Ratchet c={c.ratchet} /><p className="lead mt-4 text-sm text-muted">{c.ratchet.note}</p></> },
    { id: "compare", title: c.compare.title, body: <Table title={c.compare.title} head={c.compare.head} rows={c.compare.rows} /> },
    { id: "choice", title: c.choice.title, body: <Facts items={c.choice.items} /> },
    { id: "sources", title: c.sources.title, body: <><p className="lead">{c.sources.text}</p><ul className="limits mt-4">{c.sources.list.map(([name, href]) => <li key={href}><a className="font-semibold underline underline-offset-4" href={href} target="_blank" rel="noopener noreferrer">{name}</a></li>)}</ul></> },
  ];
  return <DocPage page="/security/signal" title={c.title} intro={c.intro} contents={c.contents} sections={sections} />;
}
