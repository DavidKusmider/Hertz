'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { io, type Socket } from "socket.io-client";
import { messageContext, open, reactionContext, signalOf, type Identity, type Recipient } from "@/crypto/envelope";
import { loadIdentity } from "@/crypto/deviceStore";
import { useT } from "@/i18n/client";
import type { Conversation, MessageRow, Person, ReadableMessage, Snapshot } from "@/types";
import { toBody } from "@/utils/body";

type KeyState = "loading" | "missing" | "ready";

interface Hertz extends Snapshot {
  identity: Identity | null;
  keyState: KeyState;
  setIdentity: (identity: Identity) => void;
  socket: Socket | null;
  reload: () => Promise<void>;
  person: (id: string | null | undefined) => Person | undefined;
  isOnline: (id: string) => boolean;
  /** Who is writing, for each conversation. */
  typing: Record<string, string[]>;
  titleOf: (conversation: Conversation) => string;
  recipients: (memberIds: string[]) => Recipient[];
  read: (row: MessageRow) => Promise<ReadableMessage>;
}

const HertzContext = createContext<Hertz | null>(null);
export const useHertz = () => {
  const value = useContext(HertzContext);
  if (!value) throw new Error("useHertz is used outside of the app");
  return value;
};

const TYPING_LASTS = 4000;

/** The lists, the live connection and the key of the signed-in person. */
const HertzProvider: React.FC<{ initial: Snapshot, children: React.ReactNode }> = ({ initial, children }) => {
  const t = useT();
  const [snapshot, setSnapshot] = useState(initial);
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [keyState, setKeyState] = useState<KeyState>("loading");
  const [socket, setSocket] = useState<Socket | null>(null);
  const [typing, setTyping] = useState<Record<string, string[]>>({});
  const decrypted = useRef(new Map<string, Promise<{ text: string, verified: boolean } | null>>());
  const { me, people } = snapshot;

  const reload = useCallback(async () => {
    const answer = await fetch("/api/snapshot", { cache: "no-store" }).catch(() => null);
    if (answer?.status === 401) window.location.assign("/login");
    else if (answer?.ok) setSnapshot(await answer.json());
  }, []);

  // The key of this device counts only when it is still the current one.
  useEffect(() => {
    let stale = false;
    loadIdentity(me.id).catch(() => undefined).then((saved) => {
      if (stale) return;
      const matches = !!saved && saved.publicKey === me.public_key;
      setIdentity(matches ? saved : null);
      setKeyState(matches ? "ready" : "missing");
    });
    return () => {
      stale = true;
    };
  }, [me.id, me.public_key]);

  useEffect(() => {
    const connection = io();
    let reloadTimer: ReturnType<typeof setTimeout> | undefined;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const typingTimers = new Map<string, ReturnType<typeof setTimeout>>();
    const reloadSoon = () => {
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(reload, 150);
    };
    const stopTyping = (group: string, id: string) =>
      setTyping((current) => ({ ...current, [group]: (current[group] ?? []).filter((other) => other !== id) }));

    connection.on("connect", reloadSoon);
    connection.on("changed", reloadSoon);
    connection.on("person", (person: Person) => setSnapshot((current) => person.id === current.me.id ? current : {
      ...current,
      people: [...current.people.filter(({ id }) => id !== person.id), person]
        .sort((a, b) => a.user_pseudo.localeCompare(b.user_pseudo)),
    }));
    connection.on("person_gone", (gone: string) => setSnapshot((current) => ({
      ...current,
      people: current.people.filter(({ id }) => id !== gone),
      relations: current.relations.filter((link) => link.id_user !== gone && link.id_other_user !== gone),
    })));
    // A tab that slept may have missed something.
    const onShow = () => {
      if (!document.hidden) reloadSoon();
    };
    document.addEventListener("visibilitychange", onShow);
    connection.on("message", (row: MessageRow) => {
      stopTyping(row.id_group, row.id_user);
      reloadSoon();
    });
    connection.on("presence", (id: string, isOnline: boolean) => setSnapshot((current) => ({
      ...current, online: isOnline ? Array.from(new Set([...current.online, id])) : current.online.filter((other) => other !== id),
    })));
    connection.on("typing", (group: string, id: string) => {
      if (id === me.id) return;
      setTyping((current) => ({ ...current, [group]: Array.from(new Set([...(current[group] ?? []), id])) }));
      clearTimeout(typingTimers.get(group + id));
      typingTimers.set(group + id, setTimeout(() => stopTyping(group, id), TYPING_LASTS));
    });
    connection.on("signed_out", () => window.location.assign("/login"));
    // The page that logs out is already leaving: "signed_out" would start a second way to the same place.
    const onSubmit = ({ target }: Event) => {
      if ((target as HTMLFormElement).action.endsWith("/auth/logout")) connection.disconnect();
    };
    document.addEventListener("submit", onSubmit);
    // Refused: reload() renews an old session, or leads to the sign-in page.
    connection.on("connect_error", async () => {
      if (connection.active) return; // the network is down, it tries again alone
      await reload();
      retryTimer = setTimeout(() => connection.connect(), 2000);
    });
    setSocket(connection);
    return () => {
      clearTimeout(reloadTimer);
      clearTimeout(retryTimer);
      typingTimers.forEach((timer) => clearTimeout(timer));
      document.removeEventListener("visibilitychange", onShow);
      document.removeEventListener("submit", onSubmit);
      connection.disconnect();
    };
  }, [me.id, reload]);

  const byId = useMemo(() => new Map<string, Person>([...people, me].map((person) => [person.id, person])), [people, me]);

  const read = useCallback(async (row: MessageRow): Promise<ReadableMessage> => {
    const unlock = (id: string, content: string, author: string, context: string) => {
      const authorKey = byId.get(author)?.public_key;
      const key = `${identity?.publicKey}|${authorKey}|${id}|${content}`;
      if (!decrypted.current.has(key)) {
        decrypted.current.set(key, identity ? open(content, me.id, identity, context, authorKey).catch(() => null) : Promise.resolve(null));
      }
      return decrypted.current.get(key)!;
    };
    const { content, reaction, ...rest } = row;
    const base = { ...rest, body: { text: "" }, verified: true, reactions: [] };
    if (content === null) return { ...base, state: "deleted" };
    const [clear, ...reactions] = await Promise.all([
      unlock(`m${row.id}`, content, row.id_user, messageContext(row.id_group, row.id_user)),
      ...reaction.map((one) => unlock(`r${row.id}`, one.content, one.id_user, reactionContext(row.id, one.id_user))),
    ]);
    const body = clear && toBody(clear.text);
    if (!clear || !body) return { ...base, state: "unreadable" };
    return {
      ...base, state: "ok", body, verified: clear.verified,
      reactions: reaction.flatMap((one, index) => reactions[index]?.verified && reactions[index]!.text.length <= 12 ? [{ id_user: one.id_user, emoji: reactions[index]!.text }] : []),
    };
  }, [byId, identity, me.id]);

  const value = useMemo<Hertz>(() => {
    const person = (id: string | null | undefined) => (id ? byId.get(id) : undefined);
    return {
      ...snapshot, identity, keyState, socket, reload, typing, read, person,
      setIdentity: (next) => {
        setIdentity(next);
        setKeyState("ready");
        setSnapshot((current) => ({ ...current, me: { ...current.me, public_key: next.publicKey } }));
      },
      isOnline: (id) => snapshot.online.includes(id),
      titleOf: (conversation) => conversation.is_direct
        ? person(conversation.members.find((id) => id !== me.id))?.user_pseudo ?? t("Unknown person")
        : conversation.name,
      recipients: (memberIds) => memberIds.flatMap((id) => {
        const publicKey = byId.get(id)?.public_key;
        return publicKey ? [{ id, publicKey }] : [];
      }),
    };
  }, [snapshot, identity, keyState, socket, reload, typing, read, byId, me.id, t]);

  return <HertzContext.Provider value={value}>{children}</HertzContext.Provider>;
};

/** Runs a server action and shows its error. Returns null when it failed. */
export const useAction = () => {
  const t = useT();
  return async <R extends { error: null } | { error: Parameters<typeof t>[0] }>(action: Promise<R>): Promise<Extract<R, { error: null }> | null> => {
    const result = await action.catch(() => ({ error: "Something went wrong. Try again." as const }));
    if (result.error === null) return result as Extract<R, { error: null }>;
    toast.error(t(result.error));
    return null;
  };
};

export const useSignal = (person?: Pick<Person, "public_key">) => useMemo(() => signalOf(person?.public_key), [person?.public_key]);

export default HertzProvider;
