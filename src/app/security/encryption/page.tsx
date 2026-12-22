import type { Metadata } from "next";
import { getLang } from "@/i18n/server";
import DocPage from "../DocPage";
import Facts from "../Facts";
import Flows from "../Flows";
import Table from "../Table";
import { encryption } from "./content";
import Exchange from "./Exchange";
import RsaLab from "./RsaLab";
import SpeedLab from "./SpeedLab";

export const generateMetadata = async (): Promise<Metadata> => ({ title: encryption[await getLang()].title });

export default async function EncryptionPage() {
  const lang = await getLang();
  const c = encryption[lang];
  const sections = [
    { id: "ways", title: c.flows.title, body: <><p className="lead">{c.flows.intro}</p><Flows c={c.flows} /></> },
    { id: "rsa", title: c.rsa.title, body: <><p className="lead">{c.rsa.intro}</p><RsaLab c={c.rsa} /></> },
    { id: "speed", title: c.speed.title, body: <><p className="lead">{c.speed.intro}</p><SpeedLab c={c.speed} locale={lang === "fr" ? "fr-FR" : "en-GB"} /></> },
    { id: "diffie-hellman", title: c.exchange.title, body: <><p className="lead">{c.exchange.intro}</p><Exchange c={c.exchange} /></> },
    { id: "family", title: c.family.title, body: <><p className="lead">{c.family.intro}</p><Table title={c.family.title} head={c.family.head} rows={c.family.rows} /><p className="lead mt-5">{c.family.note}</p></> },
    { id: "trust", title: c.trust.title, body: <><p className="lead">{c.trust.text}</p><Facts items={c.trust.items} /></> },
  ];
  return <DocPage page="/security/encryption" title={c.title} intro={c.intro} contents={c.contents} sections={sections} />;
}
