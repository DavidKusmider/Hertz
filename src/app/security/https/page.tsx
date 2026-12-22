import type { Metadata } from "next";
import { getLang } from "@/i18n/server";
import { fill } from "../content";
import DocPage from "../DocPage";
import Flows from "../Flows";
import Table from "../Table";
import ConnectionNow from "./ConnectionNow";
import { https } from "./content";
import Tunnel from "./Tunnel";
import "./https.css";

export const generateMetadata = async (): Promise<Metadata> => ({ title: https[await getLang()].title });

export default async function HttpsPage() {
  const c = https[await getLang()];
  const sections = [
    { id: "tunnel", title: fill(c.tunnel.title, { text: c.tunnel.text }), body: <><p className="lead">{c.tunnel.intro}</p><Tunnel c={c.tunnel} /></> },
    { id: "handshake", title: c.flows.title, body: <><p className="lead">{c.flows.intro}</p><Flows c={c.flows} /></> },
    { id: "now", title: c.now.title, body: <><p className="lead">{c.now.intro}</p><ConnectionNow c={c.now} /><p className="mt-4 text-sm text-muted">{c.now.note}</p></> },
    {
      id: "chain", title: c.chain.title, body: (
        <>
          <p className="lead">{c.chain.intro}</p>
          <ol className="pipeline mt-6 rounded-panel border border-line bg-surface p-5 sm:p-6">{c.chain.items.map(([name, text]) => <li key={name}><p>{name}</p>{text}</li>)}</ol>
          <p className="lead mt-5">{c.chain.local}</p>
        </>
      ),
    },
    { id: "versions", title: c.versions.title, body: <Table title={c.versions.title} head={c.versions.head} rows={c.versions.rows} /> },
    { id: "compare", title: c.compare.title, body: <><Table title={c.compare.title} head={c.compare.head} rows={c.compare.rows} /><p className="lead mt-5">{c.compare.note}</p></> },
  ];
  return <DocPage page="/security/https" title={c.title} intro={c.intro} contents={c.contents} sections={sections} />;
}
