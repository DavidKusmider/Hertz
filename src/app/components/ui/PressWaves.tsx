'use client';

import { useEffect } from "react";

/** A pressed main button sends two waves from the finger. Drawn above the page, so that no button has to know about it. */
const PressWaves = () => {
  useEffect(() => {
    const draw = (target: EventTarget | null, x?: number, y?: number) => {
      const button = (target as Element | null)?.closest?.<HTMLElement>(".btn-main, .btn-home, .btn-danger, .moves, .is-lively :is(.btn, .tile, .photo)");
      if (!button || button.closest(".is-calm") || button.matches(":disabled") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const { left, top, width, height } = button.getBoundingClientRect();
      const wave = document.createElement("span");
      wave.className = "press-wave";
      wave.ariaHidden = "true";
      const [atX, atY] = [(x ?? left + width / 2) - left, (y ?? top + height / 2) - top];
      const styles = { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`, "border-radius": getComputedStyle(button).borderRadius,
        color: getComputedStyle(button).color, "--x": `${atX}px`, "--y": `${atY}px`, "--size": String(Math.max(width, height) / 11) };
      Object.entries(styles).forEach(([name, value]) => wave.style.setProperty(name, value));
      wave.append(document.createElement("i"), document.createElement("i"));
      document.body.append(wave);
      setTimeout(() => wave.remove(), 1100);
    };
    const onPointer = (event: PointerEvent) => event.button === 0 && draw(event.target, event.clientX, event.clientY);
    // Enter or space: a click without a pointer
    const onClick = (event: MouseEvent) => event.detail === 0 && event.isTrusted && draw(event.target);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("click", onClick);
    };
  }, []);
  return null;
};

export default PressWaves;
