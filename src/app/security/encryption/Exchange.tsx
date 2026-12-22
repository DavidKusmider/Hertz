'use client';

import { useId, useState } from "react";
import { fill } from "../content";
import type { Encryption } from "./content";

const P = 97;
const G = 5;
const power = (base: number, exponent: number) => {
  let result = 1;
  for (let i = 0; i < exponent; i++) result = (result * base) % P;
  return result;
};

/** Diffie-Hellman with numbers that fit in the head. */
const Exchange: React.FC<{ c: Encryption["exchange"] }> = ({ c }) => {
  const id = useId();
  const [a, setA] = useState(13);
  const [b, setB] = useState(42);
  const [A, B] = [power(G, a), power(G, b)];
  const side = (name: string, label: string, mine: number, set: (value: number) => void, sent: number, received: number) => (
    <div className="min-w-0 rounded-panel bg-page p-4">
      <label htmlFor={`${id}${name}`} className="flex justify-between gap-2 font-semibold"><span>{label}</span><output className="tabular-nums">{mine}</output></label>
      <input id={`${id}${name}`} type="range" min={2} max={95} value={mine} onChange={(event) => set(Number(event.target.value))} className="my-3 w-full accent-signal" />
      <p className="tabular-nums">{G}<sup>{mine}</sup> mod {P}: <strong key={sent}>{fill(c.sends, { value: sent })}</strong></p>
      <p className="mt-1 tabular-nums">{received}<sup>{mine}</sup> mod {P}: <strong className="rounded-control bg-sky-bubble px-1.5">{fill(c.finds, { value: power(received, mine) })}</strong></p>
    </div>
  );
  return (
    <div className="mt-6 rounded-panel border border-line bg-surface p-5 sm:p-6" data-testid="exchange">
      <div className="grid items-center gap-3 md:grid-cols-[1fr_5rem_1fr]">
        {side("a", c.ada, a, setA, A, B)}
        <svg viewBox="0 0 80 60" aria-hidden="true" className="mx-auto w-20 rotate-90 md:rotate-0">
          <path className="wire wire-on" d="M4 20H76" /><path className="wire wire-on" d="M76 42H4" />
          <text x="40" y="14" textAnchor="middle" fontSize="12" fill="currentColor" fontWeight="700">{A}</text><text x="40" y="57" textAnchor="middle" fontSize="12" fill="currentColor" fontWeight="700">{B}</text>
        </svg>
        {side("b", c.bob, b, setB, B, A)}
      </div>
      <p className="mt-5 font-semibold">{c.same}</p>
      <p className="mt-2 max-w-prose text-sm text-muted">{fill(c.eve, { g: G, p: P, A, B })}</p>
    </div>
  );
};

export default Exchange;
