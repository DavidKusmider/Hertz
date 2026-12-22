'use client';

import { useEffect, useMemo, useRef, useState } from "react";
import type { Text } from "@/i18n";
import { useT } from "@/i18n/client";
import { random, textSignal, useWave } from "./useWave";

const SAMPLE = "Same place at eight?";
const SAMPLE_CIPHER = "q7Zr0mWc9XfTg2LhV5sEoY1BdKu8NjPa3iRxQ+6vHwM4ytUG/kOe";
const THUMB = 44; // px, width of the invisible slider thumb

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => value * value * (3 - 2 * value);
/** 0 on the devices, 1 on the network between them. */
const noiseAt = (x: number) => smooth(clamp((x - 0.24) / 0.12)) * smooth(clamp((0.76 - x) / 0.12));

/** What a listener reads at this point: the text, the encrypted text, or a mix. */
function readAt(noise: number, text: string, cipher: string) {
  const length = Math.round(text.length + (cipher.length - text.length) * noise);
  return Array.from({ length }, (_, i) => (random(i + 1) < noise || i >= text.length ? cipher[i] : text[i])).join("");
}

async function encryptSample(text: string) {
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(text)));
  return btoa(String.fromCharCode(...Array.from(data)));
}

const places: { name: Text, from: number }[] = [
  { name: "Your device", from: 0 },
  { name: "The network and the database", from: 0.3 },
  { name: "Your friend’s device", from: 0.7 },
];

const Tuner = () => {
  const t = useT();
  const [text, setText] = useState(SAMPLE);
  const [cipher, setCipher] = useState(SAMPLE_CIPHER);
  const [position, setPosition] = useState(50);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const x = position / 100;
  const place = places.filter(({ from }) => x >= from).at(-1)!.name;
  const message = text.trim() || SAMPLE;

  // Real AES-256-GCM, in this browser. Nothing is sent.
  useEffect(() => {
    let stale = false;
    if (!window.crypto?.subtle) return; // plain HTTP on another machine
    encryptSample(message).then((result) => !stale && setCipher(result));
    return () => {
      stale = true;
    };
  }, [message]);

  useWave(canvasRef, useMemo(() => textSignal(message, noiseAt), [message]));

  return (
    <section aria-label={t("What each point of the line sees")}>
      <div className="relative h-36 md:h-56">
        <canvas ref={canvasRef} className="wave-canvas h-full w-full" aria-hidden="true" />
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(event) => setPosition(Number(event.target.value))}
          aria-label={t("Listen to the line")}
          aria-valuetext={t(place)}
          className="tuner-range peer absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-3 -top-3 w-1 -translate-x-1/2 rounded-full bg-needle outline-offset-4 outline-signal peer-focus-visible:outline"
          style={{ left: `calc(${THUMB / 2}px + (100% - ${THUMB}px) * ${x})` }}
        >
          <span className="absolute -bottom-1 left-1/2 h-5 w-5 -translate-x-1/2 rounded-full bg-needle" />
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl px-5 pt-8 md:px-10">
        <div className="grid items-start gap-x-10 gap-y-5 md:grid-cols-[1fr_18rem]">
          <div className="min-h-32">
            <p className="font-semibold">{t(place)}</p>
            <output className="display mt-2 block break-all text-2xl !leading-snug md:text-3xl">{readAt(noiseAt(x), message, cipher)}</output>
          </div>
          <div>
            <label htmlFor="tuner-text" className="mb-1.5 block text-sm font-semibold">{t("Try your own words")}</label>
            <input
              id="tuner-text"
              className="field !border-ink"
              maxLength={40}
              autoComplete="off"
              placeholder={SAMPLE}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <p className="mt-2 text-sm">{t("Then drag the needle along the line.")}</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Tuner;
