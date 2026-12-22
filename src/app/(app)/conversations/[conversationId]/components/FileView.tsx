'use client';

import { useCallback, useEffect, useState } from "react";
import { HiArrowDownTray } from "react-icons/hi2";
import { useT } from "@/i18n/client";
import type { SharedFile } from "@/types";
import { download as decrypt } from "@/utils/files";
import VoicePlayer from "./VoicePlayer";

/** Shown in the page. Any other type, SVG included, is only offered as a download. */
const IMAGES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export const sizeOf = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

const AUDIO = /^audio\/(mp4|webm|ogg)/;

const FileView: React.FC<{ file: SharedFile }> = ({ file }) => {
  const t = useT();
  const [url, setUrl] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "failed">("idle");
  const isImage = IMAGES.includes(file.type);
  const { type, voice } = file;

  const load = useCallback(async () => {
    setState("loading");
    try {
      const address = URL.createObjectURL(new Blob([await decrypt(file)], { type: isImage || (voice && AUDIO.test(type)) ? type : "application/octet-stream" }));
      setState("idle");
      return address;
    } catch {
      setState("failed");
      return null;
    }
    // The same file keeps the same identifier: a new object is not a new file.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file.id, type, isImage]);

  useEffect(() => {
    if (!isImage) return;
    let address: string | null = null;
    let stale = false;
    load().then((result) => {
      address = result;
      if (stale && result) URL.revokeObjectURL(result);
      else setUrl(result);
    });
    return () => {
      stale = true;
      if (address) URL.revokeObjectURL(address);
    };
  }, [isImage, load]);

  const download = async () => {
    const address = url ?? (await load());
    if (!address) return;
    const link = document.createElement("a");
    link.href = address;
    link.download = file.name;
    link.click();
    if (!url) setTimeout(() => URL.revokeObjectURL(address), 10_000);
  };

  if (voice) return <VoicePlayer voice={voice} load={load} />;
  return (
    <div className="my-1 max-w-full">
      {/* eslint-disable-next-line @next/next/no-img-element -- decrypted here, no server can resize it */}
      {url && <img src={url} alt={file.name} className="mb-1 max-h-80 max-w-full rounded-control" />}
      <button type="button" onClick={download} disabled={state === "loading"} className="flex max-w-full items-center gap-2 py-1 text-left text-sm font-semibold underline underline-offset-4">
        <HiArrowDownTray size={18} aria-hidden="true" className="shrink-0" />
        <span className="truncate">{file.name}</span>
        <span className="shrink-0 font-normal">{sizeOf(file.size)}</span>
      </button>
      {state === "failed" && <p role="alert" className="text-sm text-needle">{t("The file could not be opened.")}</p>}
    </div>
  );
};

export default FileView;
