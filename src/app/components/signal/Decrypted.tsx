'use client';

import { useEffect, useMemo, useRef } from "react";
import { splitLinks } from "@/utils/links";

const SIGNS = "q7Zr0mWc9XfTg2LhV5sEoY1BdKu8NjPa3iRxQ+6vHwM4ytUG/kOe";
const LASTS = 650; // ms

/**
 * A message that has just arrived: noise that becomes text. The real text is
 * there from the start and holds the space; the noise is only painted on it.
 */
const Decrypted: React.FC<{ text: string, isLive: boolean }> = ({ text, isLive }) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const first = useRef(isLive && text.length < 300);

  const pieces = useMemo(() => splitLinks(text), [text]);

  useEffect(() => {
    const element = ref.current;
    if (!element || !first.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      const done = (now - start) / LASTS;
      if (done >= 1) {
        first.current = false;
        return delete element.dataset.noise;
      }
      const clear = Math.floor(done * text.length);
      element.dataset.noise = text.slice(0, clear)
        + Array.from(text.slice(clear), (sign) => (/\s/.test(sign) ? sign : SIGNS[Math.floor(Math.random() * SIGNS.length)])).join("");
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      delete element.dataset.noise;
    };
  }, [text]);

  return <p ref={ref} className="decrypted whitespace-pre-wrap break-words">{pieces.map((piece, index) => (piece.href
    ? <a key={index} href={piece.href} target="_blank" rel="noopener noreferrer nofollow" className="font-medium underline underline-offset-4">{piece.text}</a>
    : piece.text))}</p>;
};

export default Decrypted;
