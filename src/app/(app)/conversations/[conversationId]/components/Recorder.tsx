'use client';

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { HiPaperAirplane, HiStop, HiTrash } from "react-icons/hi2";
import VoicePlayer from "./VoicePlayer";
import { useT } from "@/i18n/client";
import { clock } from "@/utils/body";
import type { ClearFile } from "@/utils/files";

const LONGEST = 5 * 60;
const TICK = 80;
const BARS = 48;
/** AAC first: every browser can play it. Then what the others can record. */
const FORMATS = ["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", ""];

/** The loudest moment of each part, from 0 to 100. */
function toPeaks(levels: number[]) {
  const size = Math.max(1, levels.length / BARS);
  const peaks = Array.from({ length: Math.min(BARS, levels.length) }, (_, i) => Math.max(...levels.slice(Math.floor(i * size), Math.max(Math.floor(i * size) + 1, Math.floor((i + 1) * size)))));
  const top = Math.max(...peaks, 0.05);
  return peaks.map((peak) => Math.round((peak / top) * 100));
}

interface RecorderProps {
  onClose: () => void;
  /** Resolves to false when it was not sent: the recording is kept. */
  onSend: (file: ClearFile) => Promise<boolean>;
}

/** Records in the browser. Nothing leaves it before "Send", and then only encrypted. */
const Recorder: React.FC<RecorderProps> = ({ onClose, onSend }) => {
  const t = useT();
  const [levels, setLevels] = useState<number[]>([]);
  const [seconds, setSeconds] = useState(0);
  const [result, setResult] = useState<ClearFile | null>(null);
  const [isSending, setIsSending] = useState(false);
  const stop = useRef<() => Promise<ClearFile | null>>(async () => null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    let isGone = false;
    let release = () => {};
    (async () => {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (isGone) return stream.getTracks().forEach((track) => track.stop());
      const recorder = new MediaRecorder(stream, { mimeType: FORMATS.find((type) => MediaRecorder.isTypeSupported(type)), audioBitsPerSecond: 32_000 });
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      const all: number[] = [];
      const parts: Blob[] = [];
      const start = performance.now();
      const length = () => (performance.now() - start) / 1000;
      const timer = setInterval(() => {
        analyser.getByteTimeDomainData(samples);
        all.push(samples.reduce((top, value) => Math.max(top, Math.abs(value - 128)), 0) / 128);
        setLevels(all.slice(-BARS));
        setSeconds(length());
        if (length() >= LONGEST) finish();
      }, TICK);
      release = () => {
        clearInterval(timer);
        stream.getTracks().forEach((track) => track.stop()); // the red light of the browser goes off
        if (context.state !== "closed") context.close();
      };
      recorder.ondataavailable = ({ data }) => parts.push(data);
      let ending: Promise<ClearFile> | null = null;
      const finish = () => ending ??= new Promise((resolve) => {
        const voice = { seconds: Math.round(length() * 10) / 10, peaks: toPeaks(all.length ? all : [0]) };
        recorder.onstop = async () => {
          const type = recorder.mimeType || "audio/webm";
          const file = { name: `voice.${/mp4/.test(type) ? "m4a" : /ogg/.test(type) ? "ogg" : "webm"}`, type, bytes: await new Blob(parts).arrayBuffer(), voice };
          setResult(file);
          resolve(file);
        };
        recorder.stop();
        release();
      });
      stop.current = finish;
      recorder.start(1000);
    })().catch((error: Error) => {
      if (isGone) return;
      release();
      toast.error(t(error.name === "NotAllowedError" ? "Your browser blocks the microphone for this site. Allow it in its settings."
        : error.name === "NotFoundError" ? "No microphone was found." : "The recording did not start. Try again."));
      closeRef.current();
    });
    return () => {
      isGone = true;
      release();
    };
  }, [t]);

  const send = async () => {
    setIsSending(true);
    const file = result ?? await stop.current();
    if (file && await onSend(file)) onClose();
    else setIsSending(false);
  };
  const load = useCallback(async () => result && URL.createObjectURL(new Blob([result.bytes], { type: result.type })), [result]);

  return (
    <div className="unfold flex items-center gap-2" role="group" aria-label={t("Voice message")}>
      <button type="button" autoFocus aria-label={t("Delete the recording")} title={t("Delete the recording")} className="icon-btn !text-needle" disabled={isSending} onClick={onClose}><HiTrash size={22} aria-hidden="true" /></button>
      <div className="flex h-11 min-w-0 flex-1 items-center gap-3 overflow-hidden rounded-bubble bg-page px-4">
        {result?.voice ? <VoicePlayer voice={result.voice} load={load} /> : (
          <>
            <span className="rec-dot" aria-hidden="true" />
            <span role="timer" aria-label={t("Recording")} className="text-sm tabular-nums">{clock(seconds)}</span>
            <span aria-hidden="true" className="voice-bars is-live min-w-0 flex-1">
              {Array.from({ length: BARS }, (_, index) => <i key={index} className="on" style={{ "--h": Math.min(1, (levels[levels.length - BARS + index] ?? 0) * 1.6) } as React.CSSProperties} />)}
            </span>
          </>
        )}
      </div>
      {!result && <button type="button" aria-label={t("Stop and listen")} title={t("Stop and listen")} className="icon-btn" disabled={isSending || !levels.length} onClick={() => stop.current()}><HiStop size={24} aria-hidden="true" /></button>}
      <button type="button" aria-label={t("Send the voice message")} disabled={isSending || !levels.length} className={`btn btn-main send-btn !w-11 !rounded-full !p-0 ${isSending ? "is-sending" : ""}`} onClick={send}>
        <HiPaperAirplane size={20} aria-hidden="true" />
      </button>
    </div>
  );
};

export default Recorder;
