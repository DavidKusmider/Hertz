'use client';

import clsx from "clsx";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HiArrowLeft, HiArrowTopRightOnSquare, HiChatBubbleOvalLeft, HiChevronLeft, HiChevronRight, HiDocument, HiLink, HiMicrophone, HiPhoto } from "react-icons/hi2";
import FileView, { useDecrypted } from "./FileView";
import type { Kind, Shared, SharedLists } from "./useShared";
import { useHertz } from "@/app/components/shell/HertzProvider";
import Modal from "@/app/components/ui/Modal";
import type { Text } from "@/i18n";
import { useLang, useT } from "@/i18n/client";
import type { SharedFile } from "@/types";

export const KINDS: { kind: Kind, label: Text, icon: typeof HiPhoto, empty: Text }[] = [
  { kind: "photos", label: "Photos", icon: HiPhoto, empty: "No photo has been sent here yet." },
  { kind: "voices", label: "Voice messages", icon: HiMicrophone, empty: "No voice message has been sent here yet." },
  { kind: "files", label: "Files", icon: HiDocument, empty: "No file has been sent here yet." },
  { kind: "links", label: "Links", icon: HiLink, empty: "No link has been sent here yet." },
];

/** Decrypted only once it comes near the screen. */
export const Photo: React.FC<{ file: SharedFile, className?: string }> = ({ file, className }) => {
  const box = useRef<HTMLSpanElement>(null);
  const [isNear, setIsNear] = useState(false);
  const { url, state } = useDecrypted(file, isNear);
  useEffect(() => {
    const watcher = new IntersectionObserver(([{ isIntersecting }]) => isIntersecting && setIsNear(true), { rootMargin: "200px" });
    watcher.observe(box.current!);
    return () => watcher.disconnect();
  }, []);
  return (
    <span ref={box} className={clsx("grid place-items-center overflow-hidden bg-raised", className, !url && state !== "failed" && "is-loading")}>
      {/* eslint-disable-next-line @next/next/no-img-element -- decrypted here, no server can resize it */}
      {url ? <img src={url} alt="" className="page-in h-full w-full object-cover" /> : <HiPhoto size={22} aria-hidden="true" className="text-muted" />}
    </span>
  );
};

/** One kind of shared content, month by month. */
const SharedView: React.FC<{ lists: SharedLists, kind: Kind, onKind: (kind: Kind | null) => void, onLeave: () => void }> = ({ lists, kind, onKind, onLeave }) => {
  const t = useT();
  const locale = useLang() === "fr" ? "fr-FR" : "en-GB";
  const { me, person } = useHertz();
  const [photo, setPhoto] = useState<number | null>(null);
  const list = lists[kind];
  const month = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" });
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const months = Array.from(new Set(list.map(({ message }) => month.format(new Date(message.created_at)))));
  const about = ({ message }: Shared) => `${message.id_user === me.id ? t("You") : person(message.id_user)?.user_pseudo ?? t("Unknown person")}, ${day.format(new Date(message.created_at))}`;
  const jump = ({ message }: Shared, showsText = false) => (
    <Link href={`/conversations/${message.id_group}?m=${message.id}`} onClick={onLeave} aria-label={t("Show in the conversation")} title={t("Show in the conversation")}
      className={showsText ? "btn border border-muted" : "icon-btn text-muted"}>
      <HiChatBubbleOvalLeft size={20} aria-hidden="true" />{showsText && t("Show in the conversation")}
    </Link>
  );
  const shown = photo === null ? undefined : list[photo];

  return (
    <div className="page-in">
      <button type="button" className="btn btn-quiet -ml-3 mb-2 !px-3" onClick={() => onKind(null)}><HiArrowLeft size={18} aria-hidden="true" />{t("Back")}</button>
      <div role="group" aria-label={t("Shared here")} className="mb-4 grid grid-cols-4 gap-1 rounded-control bg-raised p-1">
        {KINDS.map(({ kind: other, label, icon: Icon }) => (
          <button key={other} type="button" aria-pressed={other === kind} aria-label={`${t(label)} ${lists[other].length}`} title={t(label)} onClick={() => onKind(other)}
            className={clsx("btn !gap-1.5 !px-1", other === kind ? "bg-surface" : "text-muted")}>
            <Icon size={19} aria-hidden="true" /><span className="tabular-nums">{lists[other].length}</span>
          </button>
        ))}
      </div>
      <h3 className="display text-lg">{t(KINDS.find((one) => one.kind === kind)!.label)}</h3>
      {!list.length && <p className="py-6 text-muted">{t(KINDS.find((one) => one.kind === kind)!.empty)}</p>}
      {months.map((name) => {
        const items = list.filter(({ message }) => month.format(new Date(message.created_at)) === name);
        return (
          <section key={name} aria-label={name} className="mt-3">
            <h4 className="mb-2 text-sm font-semibold text-muted">{name}</h4>
            {kind === "photos" ? (
              <ul className="grid grid-cols-3 gap-1.5">
                {items.map((item) => (
                  <li key={item.key}>
                    <button type="button" className="photo block w-full overflow-hidden rounded-control" aria-label={`${item.file!.name}, ${about(item)}`} onClick={() => setPhoto(list.indexOf(item))}>
                      <Photo file={item.file!} className="aspect-square w-full" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="divide-y divide-line">
                {items.map((item) => (
                  <li key={item.key} className="flex items-center gap-1 py-2.5">
                    <div className="min-w-0 flex-1">
                      {item.href ? (
                        <a href={item.href} target="_blank" rel="noopener noreferrer nofollow" className="group/link block">
                          {/* The real name of the site first: this is what tells an honest link from a trap. */}
                          <span className="flex items-center gap-1.5 font-semibold underline-offset-4 group-hover/link:underline"><span className="truncate">{new URL(item.href).host}</span><HiArrowTopRightOnSquare size={15} aria-hidden="true" className="shrink-0" /></span>
                          <span className="block truncate text-sm">{item.href}</span>
                        </a>
                      ) : <FileView file={item.file!} />}
                      <p className="text-xs text-muted">{about(item)}</p>
                    </div>
                    {jump(item)}
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}

      {/* Gone at once when it closes: two windows that fade out together can block each other. */}
      {shown && (
        <Modal isOpen onClose={() => setPhoto(null)} title={shown.file!.name} wide>
          <div key={shown.key} className="photo-large page-in"><FileView file={shown.file!} /></div>
          <p className="mb-4 mt-1 text-sm text-muted">{about(shown)}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="icon-btn border border-line" aria-label={t("Newer photo")} disabled={photo === 0} onClick={() => setPhoto(photo! - 1)}><HiChevronLeft size={22} aria-hidden="true" /></button>
            <button type="button" className="icon-btn border border-line" aria-label={t("Older photo")} disabled={photo === list.length - 1} onClick={() => setPhoto(photo! + 1)}><HiChevronRight size={22} aria-hidden="true" /></button>
            <span className="mr-auto px-2 text-sm tabular-nums text-muted">{photo! + 1} / {list.length}</span>
            {jump(shown, true)}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default SharedView;
