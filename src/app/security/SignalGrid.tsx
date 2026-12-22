'use client';

import { useState } from "react";
import KeyWave from "@/app/components/signal/KeyWave";
import { signalOf } from "@/crypto/envelope";
import { keyCode } from "@/utils/wave";
import { fill, type Content } from "./content";

const bitsOf = (signal: string) => Array.from(signal).flatMap((digit) => Array.from(parseInt(digit, 16).toString(2).padStart(4, "0")));

/** One letter changes, and half of the fingerprint with it. */
const SignalGrid: React.FC<{ c: Content["signal"] }> = ({ c }) => {
  const [{ text, before }, setText] = useState<{ text: string, before: string | null }>({ text: c.sample, before: null });
  const signal = signalOf(text || " ")!;
  const bits = bitsOf(signal);
  const old = before === null ? bits : bitsOf(signalOf(before || " ")!);
  const count = bits.filter((bit, index) => bit !== old[index]).length;

  return (
    <div className="mt-6 grid gap-6 rounded-panel border border-line bg-surface p-5 sm:grid-cols-[1fr_15rem] sm:p-6">
      <div>
        <label htmlFor="signal-text" className="mb-1.5 block text-sm font-semibold">{c.label}</label>
        <input id="signal-text" className="field" autoComplete="off" maxLength={60} value={text}
          onChange={(event) => setText({ text: event.target.value, before: text })} />
        <KeyWave signal={signal} className="mt-6 h-16 w-full text-signal" />
        <p className="display mt-4 text-xl tabular-nums" translate="no">{keyCode(signal)}</p>
        <p className="mt-4 text-sm" aria-live="polite">{before === null ? c.start : fill(c.changed, { count })}</p>
      </div>
      <figure>
        <svg viewBox="0 0 160 160" aria-hidden="true" className="bit-grid w-full max-w-60">
          {bits.map((bit, index) => (
            <rect key={`${index}-${bit}`} x={(index % 16) * 10 + 0.75} y={Math.floor(index / 16) * 10 + 0.75} width="8.5" height="8.5" rx="1.5"
              className={`${bit === "1" ? "bit-on" : "bit-off"} ${bit !== old[index] ? "bit-new" : ""}`} />
          ))}
        </svg>
        <figcaption className="mt-2 text-sm text-muted">{c.grid}</figcaption>
      </figure>
    </div>
  );
};

export default SignalGrid;
