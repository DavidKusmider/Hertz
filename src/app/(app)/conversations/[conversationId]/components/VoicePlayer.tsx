'use client';

import { useEffect, useRef, useState } from "react";
import { HiPause, HiPlay } from "react-icons/hi2";
import { useT } from "@/i18n/client";
import type { Voice } from "@/types";
import { clock } from "@/utils/body";
import { silence, toPlayable } from "@/utils/sound";

const SPEEDS = [1, 1.5, 2];
/** One recording at a time. */
let current: HTMLAudioElement | null = null;

/** A recording drawn as its own wave. load() decrypts it at the first play. */
const VoicePlayer: React.FC<{ voice: Voice, load: () => Promise<ArrayBuffer | null> }> = ({ voice, load }) => {
  const t = useT();
  const audio = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing" | "failed">("idle");
  const [at, setAt] = useState(0);
  const [speed, setSpeed] = useState(0);
  const { peaks } = voice;
  const [seconds, setSeconds] = useState(Math.max(voice.seconds, 0.1));

  useEffect(() => () => {
    audio.current?.pause();
    if (audio.current?.src) URL.revokeObjectURL(audio.current.src);
  }, []);
  useEffect(() => {
    if (state !== "playing") return;
    let frame = requestAnimationFrame(function step() {
      setAt(audio.current?.currentTime ?? 0);
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [state]);

  async function open() {
    if (audio.current) return audio.current;
    setState("loading");
    const player = new Audio(silence());
    // Inside the click, or Safari refuses to play later.
    player.play().catch(() => {});
    const bytes = await load();
    if (!bytes) return null;
    const sound = await toPlayable(bytes);
    URL.revokeObjectURL(player.src);
    player.src = sound.address;
    player.onpause = () => setState("idle");
    player.onplay = () => setState("playing");
    player.onended = () => {
      setState("idle");
      setAt(0);
    };
    player.onerror = () => setState("failed");
    player.defaultPlaybackRate = player.playbackRate = SPEEDS[speed];
    setSeconds(Math.max(sound.seconds, 0.1));
    audio.current = player;
    return player;
  }
  const toggle = async () => {
    if (state === "playing") return audio.current?.pause();
    try {
      const player = await open();
      if (!player) return setState("failed");
      if (current !== player) current?.pause();
      current = player;
      if (player.ended || Math.abs(player.currentTime - at) > 0.1) player.currentTime = player.ended ? 0 : at;
      await player.play();
    } catch (error) {
      // A strict browser wants a click for the sound itself: it is ready now, so the next one plays it.
      if ((error as Error).name === "NotAllowedError") return setState("idle");
      console.error("A recording could not be played:", error);
      setState("failed");
    }
  };
  const seek = (value: number) => {
    setAt(value);
    if (audio.current) audio.current.currentTime = value;
  };

  return (
    <div className="voice" data-state={state}>
      <button type="button" className="voice-play" aria-label={t(state === "playing" ? "Pause" : "Play the voice message")} disabled={state === "loading"} onClick={toggle}>
        {state === "playing" ? <HiPause size={20} aria-hidden="true" /> : <HiPlay size={20} aria-hidden="true" />}
      </button>
      <div className="voice-wave">
        <span aria-hidden="true" className="voice-bars">
          {peaks.map((peak, index) => <i key={index} className={index / peaks.length < at / seconds ? "on" : ""} style={{ "--h": peak / 100, "--i": index } as React.CSSProperties} />)}
        </span>
        <input type="range" min={0} max={seconds} step={0.1} value={Math.min(at, seconds)} aria-label={t("Position in the recording")}
          aria-valuetext={`${clock(at)} / ${clock(seconds)}`} onChange={(event) => seek(Number(event.target.value))} />
      </div>
      <span className="w-9 text-right text-xs tabular-nums">{clock(at || seconds)}</span>
      <button type="button" className="voice-speed" aria-label={t("Speed: {speed}×", { speed: SPEEDS[speed] })} onClick={() => {
        const next = (speed + 1) % SPEEDS.length;
        setSpeed(next);
        if (audio.current) audio.current.playbackRate = SPEEDS[next];
      }}>{SPEEDS[speed]}×</button>
      {state === "failed" && <p role="alert" className="w-full text-sm">{t("This recording could not be played.")}</p>}
    </div>
  );
};

export default VoicePlayer;
