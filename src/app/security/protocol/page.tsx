import type { Metadata } from "next";
import { getLang } from "@/i18n/server";
import { dependencies } from "../../../../package.json";
import DocPage, { CODE } from "../DocPage";
import Table from "../Table";
import { protocol } from "./content";

export const generateMetadata = async (): Promise<Metadata> => ({ title: protocol[await getLang()].title });

const Facts: React.FC<{ items: [string, string][] }> = ({ items }) => (
  <dl className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2">
    {items.map(([name, text]) => <div key={name}><dt className="mb-1 font-semibold">{name}</dt><dd className="break-words">{text}</dd></div>)}
  </dl>
);
const Code: React.FC<{ name: string, children: string }> = ({ name, children }) => <pre className="code" tabIndex={0} role="group" aria-label={name}>{children}</pre>;

export default async function ProtocolPage() {
  const c = protocol[await getLang()];
  // The version comes from package.json, so that this page cannot be out of date.
  const versionOf = (id: string) => dependencies[id as keyof typeof dependencies]?.replace("^", "") ?? (id || c.libraries.native);
  const libraries = c.libraries.rows.map(([name, id, ...rest]) => [name, versionOf(id), ...rest]);
  const sections = [
    { id: "libraries", title: c.libraries.title, body: <><p className="lead">{c.libraries.intro}</p><Table title={c.libraries.title} head={c.libraries.head} rows={libraries} /></> },
    { id: "steps", title: c.steps.title, body: <><p className="lead">{c.steps.intro}</p><Code name={c.steps.title}>{c.steps.code}</Code></> },
    {
      id: "envelope", title: c.envelope.title, body: (
        <><p className="lead">{c.envelope.intro}</p><Table title={c.envelope.title} head={c.envelope.head} rows={c.envelope.rows} /><Facts items={c.envelope.more} /></>
      ),
    },
    { id: "server", title: c.server.title, body: <Facts items={c.server.items} /> },
    { id: "threats", title: c.threats.title, body: <><p className="lead">{c.threats.intro}</p><Table title={c.threats.title} head={c.threats.head} rows={c.threats.rows} /></> },
    { id: "weak-points", title: c.weak.title, body: <><p className="lead">{c.weak.intro}</p><Facts items={c.weak.items} /></> },
    {
      id: "check", title: c.check.title, body: (
        <><p className="lead">{c.check.intro}</p>{c.check.items.map(({ name, code }) => <div key={name} className="mt-6"><h3 className="font-semibold">{name}</h3><Code name={name}>{code}</Code></div>)}</>
      ),
    },
    { id: "source", title: c.source.title, body: <Table title={c.source.title} head={c.source.head} rows={c.source.rows} /> },
  ];
  return (
    <DocPage page="/security/protocol" title={c.title} intro={c.intro} contents={c.contents} sections={sections}>
      <p>{c.end} <a className="font-semibold underline underline-offset-4" href={CODE}>{c.code}</a></p>
    </DocPage>
  );
}
