'use client';

import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import type { HomeContent } from "./content";
import Decrypted from "../signal/Decrypted";
import TypingDots from "../ui/TypingDots";

const CIPHER = ["TfXp0kC2vR9mQe7LsWz1YhB4nJ8uD3aG6iKoM5cVxZq=", "b8HjWq3ZtN0yFr6PgS5dL2oXeU9vAaK1mCi7RxTn4kE=", "Lw5sGv8BfM2hJz0QpY7cOd4UeI9tNxR3aKq6VbXl1Tg="];
/** When each scene starts, in ms: typing, then a message, and at the end a reaction. */
const SCENES = [600, 2000, 3000, 4400, 5400, 6900, 8100];

/** Plays once when it comes on screen. It can show the side of the server. */
const ChatDemo: React.FC<{ c: HomeContent["chat"] }> = ({ c }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState(0);
  const [isServer, setIsServer] = useState(false);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setScene(SCENES.length);
    let timers: ReturnType<typeof setTimeout>[] = [];
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      timers = SCENES.map((time, index) => setTimeout(() => setScene(index + 1), time));
    }, { threshold: 0.5 });
    observer.observe(ref.current!);
    return () => {
      observer.disconnect();
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <div ref={ref}>
      <div role="group" aria-label={c.title} className="mb-3 flex flex-wrap gap-2">
        {[false, true].map((server) => (
          <button key={String(server)} type="button" aria-pressed={isServer === server} onClick={() => {
            setIsServer(server);
            setScene(SCENES.length);
          }} className={clsx("btn border", isServer === server ? "border-ink bg-raised" : "border-muted")}>{server ? c.server : c.you}</button>
        ))}
      </div>
      <div className="flex h-[23rem] flex-col justify-end gap-3 overflow-hidden rounded-panel border border-line bg-page p-4 sm:p-6">
        {c.lines.map((line, index) => {
          const isOwn = index === 1;
          const isWriting = scene === index * 2 + 1;
          if (scene < index * 2 + 1) return null;
          return (
            <div key={line} className={clsx("flex flex-col", isOwn && "items-end")}>
              <p className="mb-1 px-1 text-sm font-semibold">{isOwn ? c.me : c.friend}</p>
              <div key={`${isServer}${isWriting}`} className={clsx("bubble max-w-[85%] rounded-bubble px-4 py-2", isWriting ? "writing" : "tune-in", isOwn ? "rounded-tr-md bg-sky-bubble" : "rounded-tl-md bg-surface")}>
                {isWriting ? <TypingDots /> : isServer ? <p className="break-all" translate="no">{CIPHER[index]}</p> : <Decrypted text={line} isLive />}
              </div>
              {index === 2 && scene >= SCENES.length && !isServer && <span className="reaction mt-1 self-start rounded-full border border-signal bg-surface px-2.5 py-0.5 text-sm">🎉 1</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ChatDemo;
