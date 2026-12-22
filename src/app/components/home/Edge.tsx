'use client';

import clsx from "clsx";
import { useRef } from "react";
import { useWave, type Signal } from "./useWave";

const TURN = Math.PI * 2;
const bump = (distance: number, width: number) => Math.exp(-((distance / width) ** 2));
const step = (at: number, from: number, to: number) => {
  const share = Math.min(1, Math.max(0, (at - from) / (to - from)));
  return share * share * (3 - 2 * share);
};
const none = () => 0;

/** The line between two parts of the page says what comes next. */
const signals = {
  /** Six stations, one for each feature, and a dial that goes past them. */
  stations: {
    height: (at, time, swings) => {
      const station = Math.min(5, Math.floor(at * 6));
      const place = at * 6 - station;
      const dial = (time * 0.09) % 1.3 - 0.15;
      const speed = [0.5, 1.3, 0.8, 1.7, 0.65, 1.1][station];
      return Math.sin((place - 0.5) * TURN * Math.round((swings / 6) * speed + 1) - time * 1.5) * Math.sin(place * Math.PI) ** 0.8 * (0.35 + 0.65 * bump(at - dial, 0.13));
    },
    noise: none,
  },
  /** Clear above "it knows", noise above "it never knows". */
  halves: {
    height: (at, time, swings) => Math.sin(at * swings * TURN - time * 3) * 0.55,
    noise: (at) => step(at, 0.46, 0.54),
  },
  /** A question leaves, and its answer comes back. */
  echo: {
    height: (at, time, swings) => {
      const round = (time / 7) % 1;
      const pulse = (place: number) => Math.sin((at - place) * swings * TURN * 0.9) * bump(at - place, 0.09);
      return pulse(0.28 + round * 2) * 0.65 + pulse(1.72 - round * 2) * 0.4 + Math.sin(at * swings * 2) * 0.04;
    },
    noise: none,
  },
  /** Noise becomes one clear frequency while you scroll. */
  tuned: {
    height: (at, time, swings) => Math.sin(at * swings * TURN * 0.7 - time * 2.4) * 0.8,
    noise: (at, seen) => 1 - step(seen * 1.5 - at * 0.5, 0.25, 0.85),
  },
} satisfies Record<string, Signal>;

/** className: the colour above (bg-…), and the one below (fill-…). */
const Edge: React.FC<{ signal: keyof typeof signals; className: string }> = ({ signal, className }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useWave(ref, signals[signal]);
  return <canvas ref={ref} data-edge={signal} aria-hidden="true" className={clsx("wave-canvas block h-20 w-full md:h-28", className)} />;
};

export default Edge;
