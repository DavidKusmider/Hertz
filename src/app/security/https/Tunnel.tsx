'use client';

import clsx from "clsx";
import { useState } from "react";
import { HiCircleStack, HiComputerDesktop, HiLockClosed, HiLockOpen, HiServerStack, HiUser, HiWifi } from "react-icons/hi2";
import type { Https } from "./content";

type Mode = keyof Https["tunnel"]["modes"];
type Place = keyof Https["tunnel"]["places"];
const icons = { you: HiComputerDesktop, network: HiWifi, server: HiServerStack, database: HiCircleStack, friend: HiUser };
const READERS: Record<Mode, Place[]> = { http: ["you", "network", "server", "database", "friend"], https: ["you", "server", "database", "friend"], both: ["you", "friend"] };
const NOISE = "q7Zr0mWc9XfTg2LhV5sE";

/** The same message on its way: who can read it, with each kind of protection. */
const Tunnel: React.FC<{ c: Https["tunnel"] }> = ({ c }) => {
  const [mode, setMode] = useState<Mode>("https");
  return (
    <div className="mt-6 overflow-hidden rounded-panel border border-line bg-surface" data-testid="tunnel">
      <div role="group" aria-label={c.intro} className="flex flex-wrap gap-1 border-b border-line p-3">
        {(Object.keys(c.modes) as Mode[]).map((one) => <button key={one} type="button" aria-pressed={mode === one} onClick={() => setMode(one)} className={clsx("btn", mode === one ? "bg-raised" : "btn-quiet text-muted")}>{c.modes[one]}</button>)}
      </div>
      <ol className="tunnel" data-mode={mode}>
        {(Object.keys(c.places) as Place[]).map((place, index) => {
          const Icon = icons[place];
          const canRead = READERS[mode].includes(place);
          return (
            <li key={place} className={clsx("tunnel-place", canRead && "can-read", place === "network" && mode !== "http" && "is-tube")} style={{ "--i": index } as React.CSSProperties}>
              <span className="tunnel-icon"><Icon size={26} aria-hidden="true" /></span>
              <span className="text-sm font-semibold leading-tight">{c.places[place]}</span>
              <span key={`${mode}${canRead}`} className="tunnel-text">
                {canRead ? <HiLockOpen aria-hidden="true" className="shrink-0" /> : <HiLockClosed aria-hidden="true" className="shrink-0" />}
                <span className="min-w-0 [overflow-wrap:anywhere]">{canRead ? c.text : NOISE}</span><span className="sr-only"> ({canRead ? c.readable : c.hidden})</span>
              </span>
            </li>
          );
        })}
      </ol>
      <div className="border-t border-line p-5"><p key={mode} className="unfold max-w-prose" aria-live="polite">{c.notes[mode]}</p></div>
    </div>
  );
};

export default Tunnel;
