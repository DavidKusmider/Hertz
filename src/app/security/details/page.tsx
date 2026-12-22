import type { Metadata } from "next";
import Link from "next/link";
import { HiEye, HiLockClosed, HiMinus } from "react-icons/hi2";
import { getLang } from "@/i18n/server";
import DocPage, { CODE } from "../DocPage";
import { details } from "./content";
import Exchange from "./Exchange";
import Flows from "./Flows";
import Gates from "./Gates";
import Throttle from "./Throttle";
import Totp from "./Totp";
import WordsToKey from "./WordsToKey";
import "./details.css";

export const generateMetadata = (): Metadata => ({ title: details[getLang()].title });

const icons = { clear: HiEye, locked: HiLockClosed, none: HiMinus };

const Table: React.FC<{ title: string, head: string[], rows: React.ReactNode[][] }> = ({ title, head, rows }) => (
  <div className="mt-6 overflow-x-auto rounded-panel border border-line bg-surface" tabIndex={0} role="group" aria-label={title}>
    <table className="facts">
      <thead><tr>{head.map((name, index) => (name ? <th key={index} scope="col">{name}</th> : <td key={index} />))}</tr></thead>
      <tbody>
        {rows.map(([name, ...cells], index) => (
          <tr key={index}><th scope="row">{name}</th>{cells.map((cell, at) => <td key={at}>{cell}</td>)}</tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default function SecurityDetailsPage() {
  const c = details[getLang()];
  const sections = [
    { id: "exchanges", title: c.flows.title, body: <><p className="lead">{c.flows.intro}</p><Flows c={c.flows} /></> },
    { id: "algorithms", title: c.algorithms.title, body: <Table title={c.algorithms.title} head={c.algorithms.head} rows={c.algorithms.rows} /> },
    { id: "words", title: c.words.title, body: <><p className="lead">{c.words.intro}</p><WordsToKey c={c.words} /></> },
    {
      id: "diffie-hellman", title: c.exchange.title, body: (
        <>
          <p className="lead">{c.exchange.intro}</p>
          <Exchange c={c.exchange} />
          <Table title={c.exchange.title} head={c.exchange.table.head} rows={c.exchange.table.rows} />
          <p className="lead mt-5">{c.exchange.choice}</p>
        </>
      ),
    },
    {
      id: "who-sees", title: c.sight.title, body: (
        <Table title={c.sight.title} head={c.sight.head} rows={c.sight.rows.map(([name, ...cells]) => [name, ...cells.map((cell) => {
          const Icon = icons[cell];
          return <span key={name} className={`sight sight-${cell}`}><Icon aria-hidden="true" />{c.sight.values[cell]}</span>;
        })])} />
      ),
    },
    {
      id: "database", title: c.tables.title, body: (
        <>
          <p className="lead">{c.tables.intro}</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {c.tables.list.map(([name, about, open, locked]) => (
              <li key={name} className="rounded-panel border border-line bg-surface p-4">
                <h3 className="font-semibold">{name}</h3>
                <p className="mb-3 text-sm text-muted">{about}</p>
                <ul className="flex flex-wrap gap-1.5 text-sm">
                  {open.map((field) => <li key={field} className="rounded-control border border-line px-2 py-0.5">{field}</li>)}
                  {locked.map((field) => <li key={field} className="flex items-center gap-1 rounded-control bg-sky-bubble px-2 py-0.5 font-semibold"><HiLockClosed aria-hidden="true" />{field}<span className="sr-only"> ({c.tables.locked})</span></li>)}
                </ul>
              </li>
            ))}
          </ul>
        </>
      ),
    },
    { id: "gates", title: c.gates.title, body: <><p className="lead">{c.gates.intro}</p><Gates c={c.gates} /></> },
    { id: "limits", title: c.throttle.title, body: <><p className="lead">{c.throttle.intro}</p><Throttle c={c.throttle} /></> },
    { id: "codes", title: c.totp.title, body: <><p className="lead">{c.totp.intro}</p><Totp c={c.totp} /></> },
    {
      id: "page-rules", title: c.page.title, body: (
        <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {c.page.items.map(([name, text]) => <div key={name}><dt className="mb-1 break-words font-semibold">{name}</dt><dd>{text}</dd></div>)}
        </dl>
      ),
    },
  ];
  return (
    <DocPage title={c.title} intro={c.intro} contents={c.contents} sections={sections}>
      <p>{c.end} <a className="font-semibold underline underline-offset-4" href={CODE}>{c.code}</a></p>
      <Link href="/security" className="btn btn-quiet mt-4 !px-0 underline underline-offset-4">{c.back}</Link>
    </DocPage>
  );
}
