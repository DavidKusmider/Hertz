'use client';

import clsx from "clsx";
import { useEffect, useState } from "react";

export interface FlowTexts {
  title: string;
  play: string; pause: string; next: string; again: string;
  /** Who takes part, from left to right. */
  lanes: Record<string, string>;
  /** Each step: from, to, name, explanation. The same lane twice: work without the network. */
  list: { name: string, steps: [from: string, to: string, name: string, text: string][] }[];
}

/** Exchanges between the parts, drawn as arrows between vertical lines. */
const Flows: React.FC<{ c: FlowTexts, first?: number }> = ({ c, first = 0 }) => {
  const [flow, setFlow] = useState(first);
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const { steps } = c.list[flow];
  const lanes = Object.keys(c.lanes);
  const centre = (lane: string) => ((lanes.indexOf(lane) + 0.5) / lanes.length) * 100;
  const isLast = step === steps.length - 1;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => (isLast ? setIsPlaying(false) : setStep(step + 1)), 2600);
    return () => clearTimeout(timer);
  }, [isPlaying, isLast, step]);

  return (
    <div className="mt-6 overflow-hidden rounded-panel border border-line bg-surface">
      {c.list.length > 1 && <div role="group" aria-label={c.title} className="flex flex-wrap gap-1 border-b border-line p-3">
        {c.list.map(({ name }, index) => (
          <button key={name} type="button" aria-pressed={flow === index} className={clsx("btn", flow === index ? "bg-raised" : "btn-quiet text-muted")} onClick={() => {
            setFlow(index);
            setStep(0);
          }}>{name}</button>
        ))}
      </div>}
      <div className="lanes" style={{ "--gap": `${50 / lanes.length}%` } as React.CSSProperties}>
        <div className="flex py-3 text-center text-xs font-semibold sm:text-sm">{lanes.map((lane) => <span key={lane} className="min-w-0 flex-1">{c.lanes[lane]}</span>)}</div>
        <ol key={flow}>
          {steps.map(([from, to, name, text], index) => {
            const isSelf = from === to;
            const left = Math.min(centre(from), centre(to));
            return (
              <li key={name} className={clsx("exchange", index === step && "is-now", index > step && "is-later")} aria-current={index === step ? "step" : undefined}>
                <span aria-hidden="true" className={clsx("arrow", isSelf && "arrow-self", centre(to) < centre(from) && "arrow-back")}
                  style={isSelf ? { left: `${left}%` } : { left: `${left}%`, width: `${Math.abs(centre(to) - centre(from))}%` }}><i /></span>
                <button type="button" onClick={() => setStep(index)}>
                  <span className="font-semibold">{index + 1}. {name}</span>
                  <span className="sr-only"> ({c.lanes[from]}{!isSelf && `, ${c.lanes[to]}`})</span>
                  {index === step && <span className="unfold mt-1 block font-normal text-muted">{text}</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-line p-3">
        <button type="button" className="btn btn-main" onClick={() => {
          if (!isPlaying && isLast) setStep(0);
          setIsPlaying(!isPlaying);
        }}>{isPlaying ? c.pause : c.play}</button>
        <button type="button" className="btn btn-quiet" onClick={() => {
          setIsPlaying(false);
          setStep(isLast ? 0 : step + 1);
        }}>{isLast ? c.again : c.next}</button>
      </div>
    </div>
  );
};

export default Flows;
