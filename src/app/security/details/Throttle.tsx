'use client';

import { useId, useState } from "react";
import { useLang } from "@/i18n/client";
import { fill } from "../content";
import type { Details } from "./content";

// The same numbers as signIn() in src/server/authActions.ts.
const MAX = 8;
const WINDOW = 15;
const HEIGHT = 150;

/** One hour, minute by minute: what is checked, and what is refused. */
const Throttle: React.FC<{ c: Details["throttle"] }> = ({ c }) => {
  const id = useId();
  const number = new Intl.NumberFormat(useLang() === "fr" ? "fr-FR" : "en-GB");
  const [rate, setRate] = useState(10);
  const minutes = Array.from({ length: 60 }, (_, minute) => {
    const before = (minute % WINDOW) * rate;
    const checked = Math.max(0, Math.min(rate, MAX - before));
    return { checked, refused: rate - checked };
  });
  const checked = minutes.reduce((sum, one) => sum + one.checked, 0);
  const scale = (HEIGHT - 6) / 30;

  return (
    <div className="mt-6 rounded-panel border border-line bg-surface p-5 sm:p-6">
      <label htmlFor={id} className="block font-semibold">{fill(c.label, { n: rate })}</label>
      <input id={id} type="range" min={1} max={30} value={rate} onChange={(event) => setRate(Number(event.target.value))} className="my-3 w-full max-w-sm accent-signal" />
      <p className="mb-2 flex gap-5 text-sm"><span className="key-box bg-signal">{c.checked}</span><span className="key-box key-refused">{c.refused}</span></p>
      <svg viewBox={`0 0 600 ${HEIGHT + 22}`} className="w-full" role="img" aria-label={fill(c.total, { sent: rate * 60, checked, years: number.format(Math.round(1e6 / (checked * 24 * 365))) })}>
        {minutes.map((one, minute) => (
          <g key={minute}>
            <title>{`${fill(c.minute, { n: minute + 1 })}: ${c.checked} ${one.checked}, ${c.refused} ${one.refused}`}</title>
            <rect x={minute * 10} y="0" width="10" height={HEIGHT} fill="transparent" />
            {one.refused > 0 && <rect className="refused" x={minute * 10 + 1} width="8" rx="2" y={HEIGHT - rate * scale} height={Math.max(1, one.refused * scale - (one.checked ? 2 : 0))} />}
            {one.checked > 0 && <rect className="checked" x={minute * 10 + 1} width="8" rx="2" y={HEIGHT - one.checked * scale} height={one.checked * scale} />}
          </g>
        ))}
        <path d={`M0 ${HEIGHT + 1}H600`} stroke="var(--line)" strokeWidth="1.5" />
        {[0, 15, 30, 45, 60].map((at) => <text key={at} x={at * 10} y={HEIGHT + 17} fontSize="12" fill="var(--muted)" textAnchor={at === 0 ? "start" : at === 60 ? "end" : "middle"}>{at}</text>)}
      </svg>
      <p className="text-center text-sm text-muted">{c.axis}</p>
      <p className="mt-3 font-semibold" aria-live="polite">{fill(c.total, { sent: number.format(rate * 60), checked, years: number.format(Math.round(1e6 / (checked * 24 * 365))) })}</p>
    </div>
  );
};

export default Throttle;
