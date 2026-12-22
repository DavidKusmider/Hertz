'use client';

import { useState } from "react";
import type { Content } from "./content";

const KeysPicture: React.FC<{ c: Content["keys"] }> = ({ c }) => {
  const [isClosed, setIsClosed] = useState(false);
  return (
    <div className="grid items-center gap-8 md:grid-cols-[1fr_18rem]">
      <div>
        <p className="max-w-prose">{c.text}</p>
        <p className="mt-4 max-w-prose text-muted">{c.detail}</p>
      </div>
      <div className="flex flex-col items-center gap-4 rounded-panel bg-sky p-6">
        <svg viewBox="0 0 220 190" className={isClosed ? "padlock is-closed" : "padlock"} aria-hidden="true">
          <path className="shackle" d="M80 92V58a30 30 0 0 1 60 0V92" />
          <rect x="52" y="88" width="116" height="84" rx="14" className="lock-body" />
          <path className="lock-clear" d="M72 130c10-26 19-26 28 0s19 26 28 0 14-26 20 0" />
          <path className="lock-noise" d="M72 132l6-16 6 28 6-32 6 30 6-22 6 28 6-34 6 30 6-24 6 20 6-12 4 6" />
          <g className="lock-key"><circle cx="24" cy="130" r="13" /><path d="M37 130H76M64 130v11M74 130v9" /></g>
        </svg>
        <button type="button" className="btn btn-home" onClick={() => setIsClosed(!isClosed)}>{isClosed ? c.open : c.close}</button>
        <p className="text-center text-sm" aria-live="polite">{isClosed ? c.only : c.anyone}</p>
      </div>
    </div>
  );
};

export default KeysPicture;
