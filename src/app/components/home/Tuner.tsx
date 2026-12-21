'use client';

import { useEffect, useRef, useState } from "react";

const SAMPLE = "Same place at eight?";
const SAMPLE_CIPHER = "q7Zr0mWc9XfTg2LhV5sEoY1BdKu8NjPa3iRxQ+6vHwM4ytUG/kOe";
const THUMB = 44; // px, width of the invisible slider thumb

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => value * value * (3 - 2 * value);
/** 0 on the devices, 1 on the network between them. */
const noiseAt = (x: number) => smooth(clamp((x - 0.24) / 0.12)) * smooth(clamp((0.76 - x) / 0.12));
const random = (seed: number) => {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return value - Math.floor(value);
};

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

const places = [
  { name: "Your device", from: 0 },
  { name: "The network and the database", from: 0.3 },
  { name: "Your friend’s device", from: 0.7 },
];

const Tuner = () => {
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

  useEffect(() => {
    const canvas = canvasRef.current!;
    const context = canvas.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let visible = true;

    const draw = (now: number) => {
      const ratio = window.devicePixelRatio || 1;
      const { clientWidth: width, clientHeight: height } = canvas;
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      context.strokeStyle = getComputedStyle(canvas).color;
      context.lineWidth = 3;
      context.lineJoin = "round";
      context.beginPath();

      const time = still.matches ? 0 : now / 1000;
      for (let px = -2; px <= width + 2; px += 2) {
        const at = px / width;
        // Each character is one swing: its code gives the height.
        const swing = at * Math.max(12, width / 34) - time * 0.8;
        const index = ((Math.floor(swing) % message.length) + message.length) % message.length;
        const loudness = 0.25 + ((message.charCodeAt(index) * 37) % 64) / 85;
        const clean = Math.sin(swing * Math.PI * 2) * loudness;
        const grain = random(px * 0.37 + Math.floor(time * 14) * 3.1) * 2 - 1;
        const noise = noiseAt(at);
        const y = height / 2 + (clean * (1 - noise) + grain * 0.8 * noise) * height * 0.44;
        if (px < 0) context.moveTo(px, y);
        else context.lineTo(px, y);
      }
      context.stroke();
      if (!still.matches && visible) frame = requestAnimationFrame(draw);
    };

    const restart = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) restart();
    });
    const resized = new ResizeObserver(restart);
    const theme = new MutationObserver(restart);
    onScreen.observe(canvas);
    resized.observe(canvas);
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    return () => {
      cancelAnimationFrame(frame);
      onScreen.disconnect();
      resized.disconnect();
      theme.disconnect();
    };
  }, [message]);

  return (
    <section aria-label="What each point of the line sees">
      <div className="relative h-36 md:h-56">
        <canvas ref={canvasRef} className="h-full w-full" aria-hidden="true" />
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(event) => setPosition(Number(event.target.value))}
          aria-label="Listen to the line"
          aria-valuetext={place}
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
            <p className="font-semibold">{place}</p>
            <output className="display mt-2 block break-all text-2xl !leading-snug md:text-3xl">{readAt(noiseAt(x), message, cipher)}</output>
          </div>
          <div>
            <label htmlFor="tuner-text" className="mb-1.5 block text-sm font-semibold">Try your own words</label>
            <input
              id="tuner-text"
              className="field !border-ink"
              maxLength={40}
              autoComplete="off"
              placeholder={SAMPLE}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <p className="mt-2 text-sm">Then drag the red needle along the line.</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Tuner;
