import { useEffect, useState } from "react";
import { useHertz } from "@/app/components/shell/HertzProvider";
import type { MessageRow, ReadableMessage, SharedFile } from "@/types";
import { linksOf } from "@/utils/links";
import { isImage } from "./FileView";

export type Kind = "photos" | "voices" | "files" | "links";
export type Shared = { key: string, message: ReadableMessage, file?: SharedFile, href?: string };
export type SharedLists = Record<Kind, Shared[]>;
const PAGE = 100;
/** Enough for years of a normal group, and an end for the others. */
const MAX_PAGES = 50;

/** Everything sent in a conversation, by kind. The server cannot sort it: it only sees noise. */
export function useShared(groupId: string, isWanted: boolean, lastId: number | null): { lists: SharedLists | null, hasFailed: boolean } {
  const { read } = useHertz();
  const [lists, setLists] = useState<SharedLists | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (!isWanted) return;
    let stale = false;
    (async () => {
      const found: SharedLists = { photos: [], voices: [], files: [], links: [] };
      let before = "";
      for (let page = 0; page < MAX_PAGES && !stale; page++) {
        const answer = await fetch(`/api/messages?group=${groupId}${before}`, { cache: "no-store" });
        if (!answer.ok) throw new Error(`messages: ${answer.status}`);
        const rows: MessageRow[] = await answer.json();
        for (const message of await Promise.all(rows.map(read))) {
          if (message.state !== "ok" || (message.expires_at && Date.parse(message.expires_at) < Date.now())) continue;
          const { file, text } = message.body;
          if (file) found[file.voice ? "voices" : isImage(file) ? "photos" : "files"].push({ key: `${message.id}`, message, file });
          new Set(linksOf(text)).forEach((href) => found.links.push({ key: `${message.id}${href}`, message, href }));
        }
        if (rows.length < PAGE) break;
        before = `&before=${rows[rows.length - 1].id}`;
      }
      if (stale) return;
      setLists(found);
      setHasFailed(false);
    })().catch(() => !stale && setHasFailed(true));
    return () => {
      stale = true;
    };
  }, [groupId, isWanted, lastId, read]);

  return { lists, hasFailed };
}
