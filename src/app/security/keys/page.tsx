import type { Metadata } from "next";
import { getLang } from "@/i18n/server";
import DocPage, { CODE } from "../DocPage";
import Table from "../Table";
import { keys } from "./content";
import KeyLab from "./KeyLab";
import Life from "./Life";
import "./keys.css";

export const generateMetadata = async (): Promise<Metadata> => ({ title: keys[await getLang()].title });

export default async function KeysPage() {
  const c = keys[await getLang()];
  const sections = [
    { id: "life", title: c.life.title, body: <><p className="lead">{c.life.intro}</p><Life c={c.life} /></> },
    { id: "steal", title: c.lab.title, body: <><p className="lead">{c.lab.intro}</p><KeyLab c={c.lab} /></> },
    {
      id: "not-extractable", title: c.meaning.title, body: (
        <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {c.meaning.items.map(([name, text]) => <div key={name}><dt className="mb-1 font-semibold">{name}</dt><dd>{text}</dd></div>)}
        </dl>
      ),
    },
    { id: "secrets", title: c.secrets.title, body: <><p className="lead">{c.secrets.intro}</p><Table title={c.secrets.title} head={c.secrets.head} rows={c.secrets.rows} /></> },
    { id: "trouble", title: c.trouble.title, body: <Table title={c.trouble.title} head={c.trouble.head} rows={c.trouble.rows} /> },
  ];
  return (
    <DocPage page="/security/keys" title={c.title} intro={c.intro} contents={c.contents} sections={sections}>
      <p>{c.end} <a className="font-semibold underline underline-offset-4" href={CODE}>{c.code}</a></p>
    </DocPage>
  );
}
