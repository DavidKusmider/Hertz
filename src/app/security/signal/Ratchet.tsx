'use client';

import clsx from "clsx";
import { hkdf } from "@noble/hashes/hkdf.js";
import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import { useMemo, useState } from "react";
import { HiArrowPath, HiLockClosed, HiLockOpen } from "react-icons/hi2";
import { fill } from "../content";
import type { SignalPage } from "./content";

type Writer = "ada" | "bob";
type Message = { chain: number, writer: Writer, key: string, state: "closed" | "open" | "healed" };
const START: Writer[] = ["ada", "ada", "bob"];
const MAX = 24;

/**
 * The keys of a conversation, as the Double Ratchet makes them: a new chain at
 * each change of writer, a step of HMAC for each message.
 * stolenAt: how many messages there were when the keys of Bob were copied.
 */
function turn(writers: Writer[], stolenAt: number | null): Message[] {
  let root = sha256(utf8ToBytes("the secret of the first contact"));
  let link = root;
  let chain = 0;
  // Bob makes a new secret when an answer to his last one arrives. The thief is lost from there on.
  let adaAnswered = false;
  let isHealed = false;
  return writers.map((writer, index) => {
    const isNew = writer !== writers[index - 1];
    if (isNew) {
      chain++;
      const secret = sha256(utf8ToBytes(`a new Diffie-Hellman secret, number ${chain}`));
      const both = hkdf(sha256, secret, root, utf8ToBytes("ratchet"), 64);
      [root, link] = [both.slice(0, 32), both.slice(32)];
    }
    const key = hmac(sha256, link, Uint8Array.of(1));
    link = hmac(sha256, link, Uint8Array.of(2));
    const isAfter = stolenAt !== null && index >= stolenAt;
    if (isAfter && isNew && writer === "ada") adaAnswered = true;
    if (isAfter && isNew && writer === "bob" && adaAnswered) isHealed = true;
    return { chain, writer, key: bytesToHex(key).slice(0, 8), state: !isAfter ? "closed" : isHealed ? "healed" : "open" };
  });
}

const Ratchet: React.FC<{ c: SignalPage["ratchet"] }> = ({ c }) => {
  const [writers, setWriters] = useState(START);
  const [stolenAt, setStolenAt] = useState<number | null>(null);
  const messages = useMemo(() => turn(writers, stolenAt), [writers, stolenAt]);
  const chains = Array.from(new Set(messages.map(({ chain }) => chain)));
  const values = { count: messages.length, open: messages.filter(({ state }) => state === "open").length };
  const status = stolenAt === null ? c.status.calm : stolenAt === messages.length ? c.status.stolen : messages.at(-1)!.state === "healed" ? c.status.healed : c.status.leaking;
  const names = { ada: "Ada", bob: "Bob" };

  return (
    <div className="mt-6 overflow-hidden rounded-panel border border-line bg-surface" data-testid="ratchet">
      <div className="flex flex-wrap gap-2 border-b border-line p-3">
        {(["ada", "bob"] as const).map((writer) => <button key={writer} type="button" className="btn btn-main" disabled={writers.length >= MAX} onClick={() => setWriters([...writers, writer])}>{c[writer]}</button>)}
        <button type="button" className="btn btn-danger" disabled={stolenAt !== null} onClick={() => setStolenAt(writers.length)}>{c.steal}</button>
        <button type="button" className="btn btn-quiet" onClick={() => {
          setWriters(START);
          setStolenAt(null);
        }}>{c.again}</button>
      </div>
      <ol className="flex flex-col gap-3 p-4 sm:p-5">
        {chains.map((chain) => {
          const own = messages.map((message, index) => ({ ...message, index })).filter((message) => message.chain === chain);
          const { writer } = own[0];
          return (
            <li key={chain} className={clsx("ratchet-chain unfold", writer === "bob" && "is-bob")}>
              <p className="mb-2 flex flex-wrap items-center gap-x-2 text-sm"><HiArrowPath key={chain} size={18} aria-hidden="true" className="ratchet-wheel" /><strong>{fill(c.chain, { n: chain, name: names[writer] })}</strong><span className="text-muted">{c.fresh}</span></p>
              <ol className="flex flex-wrap items-center gap-2">
                {own.map(({ index, key, state }) => (
                  <li key={index} className="contents">
                    {stolenAt === index && <span className="ratchet-theft pop">{c.stolen}</span>}
                    <span className={clsx("ratchet-key pop", `is-${state}`)} title={c[state]}>
                      {state === "open" ? <HiLockOpen aria-hidden="true" /> : <HiLockClosed aria-hidden="true" />}<span className="sr-only">{c.key} </span>{key}<span className="sr-only">: {c[state]}</span>
                    </span>
                  </li>
                ))}
                {stolenAt === messages.length && own.at(-1)!.index === messages.length - 1 && <li className="ratchet-theft pop">{c.stolen}</li>}
              </ol>
            </li>
          );
        })}
      </ol>
      <p role="status" className="border-t border-line p-5 font-semibold">{fill(status, values)}</p>
    </div>
  );
};

export default Ratchet;
