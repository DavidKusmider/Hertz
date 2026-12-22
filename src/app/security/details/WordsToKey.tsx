'use client';

import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import { mnemonicToEntropy } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";
import { useState } from "react";
import { isPhrase, newPhrase } from "@/crypto/identity";
import { fill } from "../content";
import type { Details } from "./content";

const ACCOUNT = "00000000-0000-4000-8000-000000000000";
/** The same call as backupKey() in src/crypto/identity.ts. */
const keyOf = (phrase: string) => hkdf(sha256, mnemonicToEntropy(phrase, wordlist), utf8ToBytes(ACCOUNT), utf8ToBytes("hertz key backup"), 32);
const bits = (byte: number) => byte.toString(2).replaceAll("0", "").length;

const WordsToKey: React.FC<{ c: Details["words"] }> = ({ c }) => {
  const [first, setFirst] = useState<string | null>(null);
  const [phrase, setPhrase] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const make = () => {
    const next = newPhrase();
    setFirst(next);
    setPhrase(next);
    setMessage(null);
  };
  /** Another last word. One in sixteen has the right checksum: both cases are worth seeing. */
  const swap = () => {
    if (!first) return;
    const words = first.split(" ");
    const other = [...words.slice(0, 11), wordlist[Math.floor(Math.random() * 2048)]].join(" ");
    const isGood = isPhrase(other);
    setMessage(isGood ? null : c.invalid);
    setPhrase(other);
    if (!isGood || other === first) return;
    const before = keyOf(first);
    setMessage(fill(c.changed, { count: keyOf(other).reduce((sum, byte, i) => sum + bits(byte ^ before[i]), 0) }));
  };
  const isGood = !!phrase && isPhrase(phrase);
  const entropy = isGood ? mnemonicToEntropy(phrase, wordlist) : null;

  return (
    <div className="mt-6 rounded-panel border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-main" onClick={make}>{c.make}</button>
        {first && <button type="button" className="btn border border-muted" onClick={swap}>{c.swap}</button>}
      </div>
      {phrase && (
        <ol key={phrase} className="pipeline mt-6" data-testid="pipeline">
          <li><p>{c.steps.entropy}</p><code>{entropy ? bytesToHex(entropy).match(/../g)!.join(" ") : "?"}</code></li>
          <li><p>{c.steps.words}</p><span className="flex flex-wrap gap-1.5">{phrase.split(" ").map((word, index) => <span key={index} className={`rounded-control px-2 py-0.5 text-sm font-semibold ${phrase !== first && index === 11 ? "bg-sky-bubble" : "bg-raised"}`}>{word}</span>)}</span></li>
          {isGood && <li><p>{c.steps.hkdf}</p><code>salt = {ACCOUNT}<br />info = hertz key backup</code></li>}
          {isGood && <li><p>{c.steps.key}</p><code>{bytesToHex(keyOf(phrase)).match(/../g)!.join(" ")}</code></li>}
        </ol>
      )}
      <p role="status" className="mt-4 font-semibold empty:hidden">{message}</p>
    </div>
  );
};

export default WordsToKey;
