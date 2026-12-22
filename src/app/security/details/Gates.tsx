'use client';

import clsx from "clsx";
import { useState } from "react";
import { fill } from "../content";
import type { Details } from "./content";

const Gates: React.FC<{ c: Details["gates"] }> = ({ c }) => {
  const [chosen, setChosen] = useState(2);
  const { gate, text } = c.attacks[chosen];
  return (
    <div className="mt-6 overflow-hidden rounded-panel border border-line bg-surface">
      <ol className="gates" style={{ "--stop": gate } as React.CSSProperties}>
        {c.gates.map((name, index) => (
          <li key={name} className={clsx(index < gate && "is-passed", index === gate && "is-closed")}><span className="gate" aria-hidden="true" /><span>{index + 1}. {name}</span></li>
        ))}
        <span key={chosen} className="intruder" aria-hidden="true" />
      </ol>
      <div className="grid md:grid-cols-[18rem_1fr]">
        <div role="group" aria-label={c.title} className="flex flex-col gap-1 border-t border-line p-3 md:border-r">
          {c.attacks.map(({ name }, index) => (
            <button key={name} type="button" aria-pressed={chosen === index} onClick={() => setChosen(index)}
              className={clsx("btn !justify-start !py-2 text-left", chosen === index ? "bg-raised" : "btn-quiet text-muted")}>{name}</button>
          ))}
        </div>
        <div key={chosen} aria-live="polite" className="page-in border-t border-line p-5 sm:p-6">
          <p className="display text-xl">{fill(c.stopped, { n: gate + 1, name: c.gates[gate] })}</p>
          <p className="mt-3 max-w-prose">{text}</p>
        </div>
      </div>
    </div>
  );
};

export default Gates;
