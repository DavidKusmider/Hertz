import { useEffect, type RefObject } from "react";

export const random = (seed: number) => {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return value - Math.floor(value);
};

type Curve = (px: number) => number;
interface Scene { context: CanvasRenderingContext2D; width: number; height: number; time: number; color: string; accent: string; y: Curve; noise: Curve }

function line({ context, width }: Scene, y: Curve, step = 2) {
  context.beginPath();
  for (let px = -2; px <= width + 2; px += step) context.lineTo(px, y(px));
  context.stroke();
}

/** One way of drawing the same signal for each look (--wave in theme.css). */
const styles: Record<string, (scene: Scene) => void> = {
  glow(scene) {
    const { context, color } = scene;
    context.strokeStyle = color;
    for (const [size, alpha] of [[16, 0.1], [9, 0.18], [3, 1]]) {
      context.lineWidth = size;
      context.globalAlpha = alpha;
      line(scene, scene.y);
    }
  },
  // A bright dot sweeps from left to right, and its trail fades.
  trace(scene) {
    const { context, width, time, color, accent, y } = scene;
    const head = time ? (time * 0.22 % 1) * width : width;
    context.lineWidth = 2.5;
    for (let px = 0; px < width; px += 4) {
      const age = ((head - px + width) % width) / width;
      context.globalAlpha = Math.max(0.16, 1 - age * 1.15);
      context.strokeStyle = color;
      context.beginPath();
      context.moveTo(px, y(px));
      context.lineTo(px + 2, y(px + 2));
      context.lineTo(px + 4.5, y(px + 4.5));
      context.stroke();
    }
    context.globalAlpha = 1;
    context.fillStyle = accent;
    context.shadowColor = accent;
    context.shadowBlur = 18;
    context.beginPath();
    context.arc(head, y(head), 5.5, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
  },
  // Thick bars in two inks, badly aligned on purpose.
  bars({ context, width, height, time, color, accent, y, noise }) {
    const pitch = 14;
    for (const [ink, shift] of [[accent, 4], [color, 0]] as const) {
      context.fillStyle = ink;
      for (let px = 0; px < width + pitch; px += pitch) {
        // On the network the bars break up, and the inks drift further apart.
        const level = noise(px);
        const jump = (random(px + Math.floor(time * 9) * 7.7) - 0.5) * level;
        const size = Math.max(3, Math.abs(y(px) - height / 2) * (1 - level * 0.6));
        context.fillRect(px + shift * (1 + level), height / 2 + jump * height * 0.75 - size + shift, pitch * 0.55, size * 2);
      }
    }
  },
  // The same wave many times, each one a little late.
  ribbons(scene) {
    const { context, height, color, accent, y } = scene;
    context.lineWidth = 2;
    for (let i = 11; i >= 0; i--) {
      const share = i / 11;
      context.strokeStyle = i ? accent : color;
      context.globalAlpha = i ? 0.75 - share * 0.55 : 1;
      if (!i) context.lineWidth = 3;
      line(scene, (px) => height / 2 + (y(px - i * 7) - height / 2) * (1 - share * 0.75) + Math.sin(px / 130 + i / 3) * i * 1.6, 3);
    }
  },
};

export interface Signal {
  /** Height of the line, from -1 to 1. "at" goes from 0 to 1, and "swings" is how many waves fit on the screen. */
  height: (at: number, time: number, swings: number) => number;
  /** 0 for a clear signal, 1 for noise. "seen" goes from 0 to 1 while the line climbs into the window. */
  noise: (at: number, seen: number) => number;
}

/** Each character of a text is one swing: its code gives the height. */
export const textSignal = (text: string, noise: Signal["noise"]): Signal => ({
  height: (at, time, swings) => {
    const swing = at * swings - time * 0.8;
    const index = ((Math.floor(swing) % text.length) + text.length) % text.length;
    return Math.sin(swing * Math.PI * 2) * (0.25 + ((text.charCodeAt(index) * 37) % 64) / 85);
  },
  noise,
});

/** Draws a signal in the way of the current look. With a CSS "fill", the line is also the edge of what comes below. */
export function useWave(ref: RefObject<HTMLCanvasElement | null>, signal: Signal) {
  useEffect(() => {
    const canvas = ref.current!;
    const context = canvas.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let visible = true;
    let style = { draw: styles.glow, color: "", accent: "", fill: "" };

    const readStyle = () => {
      const computed = getComputedStyle(canvas);
      style = { draw: styles[computed.getPropertyValue("--wave").trim()] ?? styles.glow, color: computed.color, accent: computed.outlineColor, fill: canvas.dataset.edge === undefined ? "" : computed.fill };
    };

    const draw = (now: number) => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const { clientWidth: width, clientHeight: height } = canvas;
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      context.lineJoin = "round";
      context.lineCap = "round";

      const time = still.matches ? 0 : now / 1000;
      const seen = still.matches ? 1 : Math.min(1, Math.max(0, (innerHeight - canvas.getBoundingClientRect().top) / (innerHeight * 0.55)));
      const noiseAt = (at: number) => signal.noise(at, seen);
      const y: Curve = (px) => {
        const at = px / width;
        const clean = signal.height(at, time, Math.max(12, width / 34));
        const grain = random(Math.round(px / 2) * 0.74 + Math.floor(time * 14) * 3.1) * 2 - 1;
        const noise = noiseAt(at);
        return height / 2 + (clean * (1 - noise) + grain * 0.8 * noise) * height * 0.44;
      };
      if (style.fill) {
        context.fillStyle = style.fill;
        context.beginPath();
        context.moveTo(0, height);
        const isFlat = style.draw === styles.bars; // the bars stand on both sides of a straight edge
        for (let px = 0; px <= width + 2; px += 2) context.lineTo(px, isFlat ? height / 2 : y(px));
        context.lineTo(width, height);
        context.fill();
      }
      context.save();
      style.draw({ context, width, height, time, color: style.color, accent: style.accent, y, noise: (px) => noiseAt(px / width) });
      context.restore();
      if (!still.matches && visible) frame = requestAnimationFrame(draw);
    };

    const restart = () => {
      readStyle();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) restart();
    });
    const resized = new ResizeObserver(restart);
    const theme = new MutationObserver(restart);
    const system = matchMedia("(prefers-color-scheme: dark)");
    onScreen.observe(canvas);
    resized.observe(canvas);
    theme.observe(document.documentElement, { attributeFilter: ["data-theme", "data-look"] });
    system.addEventListener("change", restart);
    return () => {
      cancelAnimationFrame(frame);
      onScreen.disconnect();
      resized.disconnect();
      theme.disconnect();
      system.removeEventListener("change", restart);
    };
  }, [ref, signal]);
}
