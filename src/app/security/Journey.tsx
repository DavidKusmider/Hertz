'use client';

import { useCallback, useEffect, useRef, useState } from "react";
import { HiLockClosed, HiLockOpen } from "react-icons/hi2";
import type { Content, Place } from "./content";

type Spot = [number, number];
/** The same map twice: wide, and for a phone. */
const maps: { box: Spot; size: Spot; font: number; className: string; spots: Record<Place, Spot> }[] = [
  { box: [900, 420], size: [190, 64], font: 16, className: "hidden sm:block",
    spots: { you: [110, 60], proxy: [450, 60], friend: [790, 60], server: [450, 210], auth: [200, 360], database: [450, 360], files: [700, 360] } },
  { box: [350, 500], size: [114, 54], font: 11, className: "sm:hidden",
    spots: { you: [60, 40], friend: [290, 40], proxy: [175, 150], server: [175, 285], auth: [58, 440], database: [175, 440], files: [292, 440] } },
];
const wires: [Place, Place][] = [["you", "proxy"], ["proxy", "friend"], ["proxy", "server"], ["server", "auth"], ["server", "database"], ["server", "files"]];
/** Where the message goes at each step. */
const routes: Place[][] = [["you"], ["you", "proxy"], ["proxy", "server", "auth", "server"], ["server", "database"], ["database", "server", "proxy", "friend"], ["friend"]];
const CIPHER = "q7Zr0mWc9XfTg2LhV5sEoY1BdKu8NjPa3iRxQ+6v";
const STEP_LASTS = 5000;

const isUsed = (route: Place[], [a, b]: [Place, Place]) =>
  route.some((place, i) => (place === a && route[i + 1] === b) || (place === b && route[i + 1] === a));

const Journey: React.FC<{ c: Content["journey"] }> = ({ c }) => {
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const packets = useRef<(SVGGElement | null)[]>([]);
  const route = routes[step];
  const end = route.at(-1)!;
  const isClear = step === 0 || step === routes.length - 1;

  const travel = useCallback((path: Place[]) => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    maps.forEach(({ spots }, index) => {
      const at = (place: Place) => ({ transform: `translate(${spots[place][0]}px, ${spots[place][1]}px)` });
      packets.current[index]?.animate(path.length > 1 ? path.map(at) : [at(path[0]), at(path[0])],
        { duration: still ? 1 : Math.max(1, (path.length - 1) * 900), easing: "ease-in-out", fill: "forwards" });
    });
  }, []);
  useEffect(() => travel(route), [route, travel]);
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => {
      if (step === routes.length - 1) setIsPlaying(false);
      else setStep(step + 1);
    }, STEP_LASTS);
    return () => clearTimeout(timer);
  }, [isPlaying, step]);

  const go = (next: number) => {
    setIsPlaying(false);
    setStep(next);
  };

  return (
    <div className="mt-6 overflow-hidden rounded-panel border border-line bg-surface">
      {maps.map(({ box, size, font, className, spots }, index) => (
        <svg key={className} viewBox={`0 0 ${box[0]} ${box[1]}`} className={`w-full p-3 ${className}`} role="img" aria-label={`${c.places[end]}: ${c.steps[step].name}`}>
          {wires.map((wire) => {
            const [[x1, y1], [x2, y2]] = wire.map((place) => spots[place]);
            return <line key={wire.join()} x1={x1} y1={y1} x2={x2} y2={y2} className={isUsed(route, wire) ? "wire wire-on" : "wire"} />;
          })}
          {(Object.keys(spots) as Place[]).map((place) => (
            <g key={place} transform={`translate(${spots[place].join()})`} className={place === end ? "spot spot-on" : "spot"}>
              <rect x={-size[0] / 2} y={-size[1] / 2} width={size[0]} height={size[1]} rx="10" />
              <text textAnchor="middle" y={size[1] / 2 - font * 0.8} fontSize={font}>{c.places[place]}</text>
            </g>
          ))}
          <g ref={(element) => { packets.current[index] = element; }} style={{ transform: `translate(${spots.you.join("px, ")}px)` }}>
            <g transform={`translate(0 ${-size[1] / 2 + (index ? 17 : 21)}) scale(${index ? 0.8 : 1})`} className={isClear ? "packet packet-clear" : "packet"}>
              <rect x="-27" y="-14" width="54" height="28" rx="6" />
              <path d={isClear ? "M-19 0c5-12 9-12 13 0s8 12 13 0 8-12 12 0" : "M-19 2l3-8 3 12 3-15 3 14 3-9 3 13 3-16 3 14 3-11 3 9 3-5 4 3"} />
            </g>
          </g>
        </svg>
      ))}

      <div className="border-t border-line p-5" aria-live="polite">
        <div key={step} className="unfold">
          <h3 className="display text-xl"><span className="tabular-nums">{step + 1}/{routes.length}</span> {c.steps[step].name}</h3>
          <p className="mt-2 max-w-prose">{c.steps[step].text}</p>
        </div>
        <p className="mt-4 text-sm text-muted">{c.readable}</p>
        <p className="flex items-center gap-2 text-lg font-semibold">
          {isClear ? <HiLockOpen aria-hidden="true" className="shrink-0" /> : <HiLockClosed aria-hidden="true" className="shrink-0" />}
          <span className="break-all">{isClear ? c.sample : CIPHER}</span>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line p-3">
        <button type="button" className="btn btn-main" onClick={() => {
          if (!isPlaying && step === routes.length - 1) setStep(0);
          setIsPlaying(!isPlaying);
        }}>{isPlaying ? c.pause : c.play}</button>
        <button type="button" className="btn btn-quiet" disabled={step === 0} onClick={() => go(step - 1)}>{c.back}</button>
        <button type="button" className="btn btn-quiet" disabled={step === routes.length - 1} onClick={() => go(step + 1)}>{c.next}</button>
      </div>
    </div>
  );
};

export default Journey;
