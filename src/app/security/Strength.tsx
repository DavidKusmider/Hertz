'use client';

import { useState } from "react";
import { useLang } from "@/i18n/client";
import { fill, type Content } from "./content";

/** Random choices, counted in bits: log2 of the number of possibilities. */
const BITS = [4 * Math.log2(10), 8 * Math.log2(26), 10 * Math.log2(94), 128];
const SPEEDS = [1e3, 1e12, 1e18];
const YEAR = 365.25 * 86400;
const RAISED = "⁰¹²³⁴⁵⁶⁷⁸⁹";

const Strength: React.FC<{ c: Content["words"] }> = ({ c }) => {
  const [speed, setSpeed] = useState(1);
  const number = new Intl.NumberFormat(useLang() === "fr" ? "fr-FR" : "en-GB", { maximumSignificantDigits: 2 });

  const timeFor = (bits: number) => {
    const seconds = 2 ** (bits - 1) / SPEEDS[speed]; // on average, half of the possibilities
    const { units } = c;
    if (seconds < 1) return units.instant;
    const years = seconds / YEAR;
    if (years >= 1e6) return fill(units.powers, { power: Array.from(String(Math.floor(Math.log10(years))), (digit) => RAISED[Number(digit)]).join("") });
    const [unit, size] = ([["years", YEAR], ["days", 86400], ["hours", 3600], ["minutes", 60], ["seconds", 1]] as const).find(([, one]) => seconds >= 2 * one) ?? ["seconds", 1] as const;
    return fill(units[unit], { n: number.format(seconds / size) });
  };

  return (
    <div className="mt-6 rounded-panel border border-line bg-surface p-5 sm:p-6">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{c.speed}</legend>
        <div className="flex flex-wrap gap-2">
          {c.speeds.map((label, index) => (
            <label key={label} className={`btn cursor-pointer border has-[:focus-visible]:outline ${speed === index ? "border-ink bg-raised" : "border-muted"}`}>
              <input type="radio" name="speed" className="sr-only" checked={speed === index} onChange={() => setSpeed(index)} />{label}
            </label>
          ))}
        </div>
      </fieldset>
      <ul className="mt-6 grid gap-5">
        {c.rows.map((name, index) => (
          <li key={name}>
            <p className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="font-semibold">{name}</span>
              <span className="text-sm text-muted">{fill(c.bits, { bits: Math.round(BITS[index]) })}</span>
            </p>
            <div className="bar"><span style={{ width: `${(BITS[index] / 128) * 100}%` }} /></div>
            <p key={speed} className="unfold text-sm">{timeFor(BITS[index])}</p>
          </li>
        ))}
      </ul>
      <p className="mt-6 max-w-prose text-sm text-muted">{c.note}</p>
    </div>
  );
};

export default Strength;
