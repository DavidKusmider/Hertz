'use client';

import clsx from "clsx";
import { useId, useState } from "react";
import { fill } from "../content";
import type { Encryption } from "./content";

const [N, E, D] = [3233, 17, 2753];
const power = (base: number, exponent: number) => {
  let result = 1;
  for (let i = 0; i < exponent; i++) result = (result * base) % N;
  return result;
};
/** Tries every number, as an attacker would. */
function factor() {
  let p = 2;
  while (N % p) p++;
  return { count: p - 1, p, q: N / p };
}

/** RSA with the smallest primes that hold a letter. */
const RsaLab: React.FC<{ c: Encryption["rsa"] }> = ({ c }) => {
  const id = useId();
  const [letter, setLetter] = useState("H");
  const [mode, setMode] = useState<"seal" | "sign">("seal");
  const [isCracked, setIsCracked] = useState(false);
  const m = letter.charCodeAt(0);
  const first = power(m, mode === "seal" ? E : D);
  const back = power(first, mode === "seal" ? D : E);
  const formula = (base: number, exponent: number, result: number) => <code>{base}<sup>{exponent}</sup> mod {N} = <strong>{result}</strong></code>;

  return (
    <div className="mt-6 rounded-panel border border-line bg-surface p-5 sm:p-6" data-testid="rsa">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{c.letter}</label>
          <input id={id} className="field display !w-20 text-center !text-2xl" value={letter} autoComplete="off" maxLength={2} onFocus={(event) => event.target.select()}
            onChange={({ target }) => {
              const next = target.value.replace(letter, "").slice(-1) || target.value.slice(-1);
              if (/^[!-~]$/.test(next)) setLetter(next);
            }} />
        </div>
        <div role="group" aria-label={c.title} className="flex flex-wrap gap-1 rounded-control bg-raised p-1">
          {(["seal", "sign"] as const).map((one) => <button key={one} type="button" aria-pressed={mode === one} onClick={() => setMode(one)} className={clsx("btn", mode === one ? "bg-surface" : "text-muted")}>{c.modes[one]}</button>)}
        </div>
      </div>
      <ol key={`${letter}${mode}`} className="pipeline mt-6">
        <li><p>{c.steps.number}</p><code>{letter} = <strong>{m}</strong></code></li>
        <li><p>{mode === "seal" ? c.steps.sealed : c.steps.signed}</p>{formula(m, mode === "seal" ? E : D, first)}</li>
        <li><p>{mode === "seal" ? c.steps.opened : c.steps.checked}</p>{formula(first, mode === "seal" ? D : E, back)}{mode === "seal" ? <strong className="mt-1 inline-block rounded-control bg-sky-bubble px-2">{String.fromCharCode(back)}</strong> : <span className="mt-1 block text-sm">{c.checkedNote}</span>}</li>
        {mode === "seal" && <li><p>{c.steps.wrong}</p>{formula(first, E, power(first, E))}<span className="mt-1 block text-sm">{c.wrongNote}</span></li>}
      </ol>
      <button type="button" className="btn border border-muted" onClick={() => setIsCracked(true)}>{c.crack}</button>
      <div role="status" className="max-w-prose">
        {isCracked && <div className="unfold mt-4"><p className="font-semibold">{fill(c.cracked, factor())}</p><p className="mt-2">{c.real}</p></div>}
      </div>
    </div>
  );
};

export default RsaLab;
