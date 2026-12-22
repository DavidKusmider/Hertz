'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { textSignal, useWave } from "../home/useWave";

const EASE = 260; // ms

/**
 * The line behind the form. It carries what is typed, and turns into noise in
 * the password field. The password itself is never read.
 */
const AuthScene = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [message, setMessage] = useState("Hertz");
  const level = useRef({ now: 0, target: 0, at: 0 });

  useEffect(() => {
    const isSecret = (target: EventTarget | null) => target instanceof HTMLInputElement && target.type === "password";
    const onFocus = ({ target }: Event) => {
      level.current.target = isSecret(target) ? 1 : 0;
    };
    const onInput = ({ target }: Event) => {
      if (target instanceof HTMLInputElement && ["name", "email"].includes(target.name)) setMessage(target.value.trim() || "Hertz");
    };
    document.addEventListener("focusin", onFocus);
    document.addEventListener("input", onInput);
    return () => {
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("input", onInput);
    };
  }, []);

  const noiseAt = useCallback(() => {
    const state = level.current;
    const time = performance.now();
    if (time - state.at > 4) {
      state.now += (state.target - state.now) * Math.min(1, (time - state.at) / EASE);
      state.at = time;
    }
    return state.now * 0.85;
  }, []);
  useWave(ref, useMemo(() => textSignal(message, noiseAt), [message, noiseAt]));

  return <canvas ref={ref} aria-hidden="true" className="wave-canvas absolute inset-x-0 top-14 h-28 w-full lg:bottom-10 lg:top-auto lg:h-60" />;
};

export default AuthScene;
