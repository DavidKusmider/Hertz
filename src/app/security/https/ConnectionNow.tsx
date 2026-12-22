'use client';

import { useEffect, useState } from "react";
import { fill } from "../content";
import type { Https } from "./content";

const VERSIONS: Record<string, string> = { h3: "HTTP/3 (QUIC)", h2: "HTTP/2", "http/1.1": "HTTP/1.1" };

/** What the browser tells about the tunnel of this very page. */
const ConnectionNow: React.FC<{ c: Https["now"] }> = ({ c }) => {
  const [rows, setRows] = useState<[string, string][] | null>(null);
  useEffect(() => {
    const [visit] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    const isSafe = location.protocol === "https:";
    const time = visit?.secureConnectionStart ? visit.connectEnd - visit.secureConnectionStart : 0;
    setRows([
      [c.names.address, location.origin],
      [c.names.tunnel, isSafe ? c.yes : c.no],
      [c.names.version, VERSIONS[visit?.nextHopProtocol] ?? (visit?.nextHopProtocol || "?")],
      [c.names.handshake, time > 0 ? fill(c.ms, { value: Math.max(1, Math.round(time)) }) : isSafe ? c.reused : "–"],
    ]);
  }, [c]);
  return (
    <dl className="mt-6 grid gap-px overflow-hidden rounded-panel border border-line bg-line sm:grid-cols-2" data-testid="connection">
      {(rows ?? Object.values(c.names).map((name) => [name, "…"])).map(([name, value]) => <div key={name} className="bg-surface p-4"><dt className="text-sm text-muted">{name}</dt><dd className="break-words font-semibold">{value}</dd></div>)}
    </dl>
  );
};

export default ConnectionNow;
