'use client';

import { useState } from "react";
import { useLang } from "@/i18n/client";
import { fill, type Content } from "./content";

// Sizes of the format written by seal() in src/crypto/envelope.ts, in characters.
const base64 = (bytes: number) => Math.ceil(bytes / 3) * 4;
const UUID = 36;
const TEXT = base64('{"text":""}'.length + 40 + 16); // 16: the proof of AES-GCM
const PER_MEMBER = base64(3072 / 8) + UUID + 6; // "id":"key",
const REST = base64(64) + base64(12) + '{"v":3,"iv":"","data":"","keys":{},"sig":""}'.length;

const Weight: React.FC<{ c: Content["weight"] }> = ({ c }) => {
  const [members, setMembers] = useState(5);
  const lang = useLang() === "fr" ? "fr-FR" : "en-GB";
  const sizes = [TEXT, PER_MEMBER * members - 1, REST];
  const size = (count: number) => new Intl.NumberFormat(lang, count < 1000
    ? { style: "unit", unit: "byte", unitDisplay: "long" }
    : { style: "unit", unit: "kilobyte", maximumFractionDigits: 1 }).format(count < 1000 ? count : count / 1000);

  return (
    <div className="mt-6 rounded-panel border border-line bg-surface p-5 sm:p-6">
      <label htmlFor="members" className="mb-2 block font-semibold tabular-nums">{fill(c.members, { count: members })}</label>
      <input id="members" type="range" min={2} max={50} value={members} onChange={(event) => setMembers(Number(event.target.value))} className="h-11 w-full accent-signal" />
      <ul className="mt-4 grid gap-4">
        {c.rows.map((name, index) => (
          <li key={name}>
            <p className="flex justify-between gap-4"><span className="font-semibold">{name}</span><span className="text-sm tabular-nums text-muted">{size(sizes[index])}</span></p>
            <div className="bar"><span style={{ width: `${(sizes[index] / (PER_MEMBER * 50)) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
      <p className="mt-5" aria-live="polite">{fill(c.total, { size: size(sizes.reduce((sum, one) => sum + one, 0)) })}</p>
    </div>
  );
};

export default Weight;
