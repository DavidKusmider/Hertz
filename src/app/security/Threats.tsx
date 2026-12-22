'use client';

import clsx from "clsx";
import { useState } from "react";
import type { Content } from "./content";

const Threats: React.FC<{ c: Content["threats"] }> = ({ c }) => {
  const [chosen, setChosen] = useState(1);
  const one = c.cases[chosen];
  return (
    <div className="mt-6 grid overflow-hidden rounded-panel border border-line bg-surface md:grid-cols-[16rem_1fr]">
      <div role="group" aria-label={c.title} className="flex flex-col gap-1 border-b border-line p-3 md:border-b-0 md:border-r">
        {c.cases.map(({ name }, index) => (
          <button key={name} type="button" aria-pressed={chosen === index} onClick={() => setChosen(index)}
            className={clsx("btn !justify-start !py-2 text-left", chosen === index ? "bg-raised" : "btn-quiet text-muted")}>{name}</button>
        ))}
      </div>
      <dl key={chosen} aria-live="polite" className="page-in grid content-start gap-5 p-5 sm:p-6">
        {([[c.gets, one.gets], [c.not, one.not], [c.act, one.act]]).map(([name, text]) => (
          <div key={name}><dt className="mb-1 font-semibold">{name}</dt><dd className="max-w-prose">{text}</dd></div>
        ))}
      </dl>
    </div>
  );
};

export default Threats;
