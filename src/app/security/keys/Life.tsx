'use client';

import clsx from "clsx";
import { useEffect, useState } from "react";
import { HiCircleStack, HiCpuChip, HiKey, HiLockClosed, HiServerStack } from "react-icons/hi2";
import { PLACES, type Keys, type Thing } from "./content";

const icons = { memory: HiCpuChip, disk: HiCircleStack, server: HiServerStack };
const HARMLESS: Thing[] = ["public", "backup"];

/** Six moments of a private key: what each place holds, and the call that changes it. */
const Life: React.FC<{ c: Keys["life"] }> = ({ c }) => {
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const stage = c.stages[step];
  const isLast = step === c.stages.length - 1;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => (isLast ? setIsPlaying(false) : setStep(step + 1)), 5000);
    return () => clearTimeout(timer);
  }, [isPlaying, isLast, step]);
  const go = (next: number) => {
    setIsPlaying(false);
    setStep(next);
  };

  return (
    <div className="mt-6 overflow-hidden rounded-panel border border-line bg-surface">
      <ol className="life-line" style={{ "--step": step, "--steps": c.stages.length } as React.CSSProperties}>
        {c.stages.map(({ name }, index) => (
          <li key={name} aria-current={index === step ? "step" : undefined}>
            <button type="button" onClick={() => go(index)} className={clsx(index <= step ? "is-past" : "text-muted")}><i aria-hidden="true" /><span>{name}</span></button>
          </li>
        ))}
        <HiKey aria-hidden="true" className="life-key" />
      </ol>
      <div className="grid gap-3 p-4 sm:grid-cols-3" data-testid="places">
        {PLACES.map((place) => {
          const Icon = icons[place];
          const things = stage.holds[place];
          return (
            <div key={place} className="rounded-control bg-raised p-4">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><Icon size={20} aria-hidden="true" className="shrink-0" />{c.places[place]}</p>
              <ul className="flex min-h-9 flex-wrap gap-1.5 text-sm sm:min-h-32 sm:flex-col sm:items-start">
                {!things.length && <li className="text-muted">{c.empty}</li>}
                {things.map((thing) => (
                  <li key={thing} className={clsx("pop flex items-center gap-1.5 rounded-control px-2 py-1 font-semibold", HARMLESS.includes(thing) ? "border border-dashed border-muted" : thing === "usable" ? "bg-sky-bubble" : "bg-signal text-on-signal")}>
                    {thing === "backup" || thing === "usable" ? <HiLockClosed aria-hidden="true" className="shrink-0" /> : null}{c.things[thing]}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <div className="border-t border-line p-5" aria-live="polite">
        <div key={step} className="unfold">
          <h3 className="display text-xl"><span className="tabular-nums">{step + 1}/{c.stages.length}</span> {stage.name}</h3>
          <p className="mt-2 max-w-prose">{stage.text}</p>
        </div>
      </div>
      <pre className="code !m-0 !rounded-none !border-x-0 !border-b-0" tabIndex={0} role="group" aria-label={stage.name}>{stage.code}</pre>
      <div className="flex flex-wrap gap-2 border-t border-line p-3">
        <button type="button" className="btn btn-main" onClick={() => {
          if (!isPlaying && isLast) setStep(0);
          setIsPlaying(!isPlaying);
        }}>{isPlaying ? c.pause : c.play}</button>
        <button type="button" className="btn btn-quiet" disabled={step === 0} onClick={() => go(step - 1)}>{c.back}</button>
        <button type="button" className="btn btn-quiet" disabled={isLast} onClick={() => go(step + 1)}>{c.next}</button>
      </div>
    </div>
  );
};

export default Life;
