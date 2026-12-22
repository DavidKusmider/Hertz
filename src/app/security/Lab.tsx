'use client';

import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { HiCheck, HiXMark } from "react-icons/hi2";
import KeyWave from "@/app/components/signal/KeyWave";
import { messageContext, open, seal, signalOf, type Envelope, type Identity } from "@/crypto/envelope";
import { createIdentity, newPhrase } from "@/crypto/identity";
import { fill, type Content } from "./content";

type Name = "ada" | "bob" | "eve";
type Part = keyof Content["lab"]["parts"];
type Attempt = keyof Content["lab"]["attempts"];
const NAMES: Name[] = ["ada", "bob", "eve"];
const context = messageContext("picnic", "ada");

/** The functions of the app itself, with three people who live in this page. */
const Lab: React.FC<{ c: Content["lab"] }> = ({ c }) => {
  const [people, setPeople] = useState<Record<Name, Identity> | null>(null);
  const [state, setState] = useState<"idle" | "working" | "failed">("idle");
  const [text, setText] = useState(c.sample);
  const [sealed, setSealed] = useState<string | null>(null);
  const [part, setPart] = useState<Part | null>(null);
  const [result, setResult] = useState<{ attempt: Attempt, text: string | null, verified: boolean } | null>(null);
  const isChecking = useRef(false);

  const start = async () => {
    setState("working");
    try {
      const made = await Promise.all(NAMES.map((name) => createIdentity(name, newPhrase())));
      setPeople(Object.fromEntries(NAMES.map((name, index) => [name, made[index].identity])) as Record<Name, Identity>);
    } catch {
      setState("failed");
    }
  };

  useEffect(() => {
    if (!people) return;
    let stale = false;
    setResult(null);
    seal(text, (["ada", "bob"] as const).map((id) => ({ id, publicKey: people[id].publicKey })), people.ada, context)
      .then((content) => !stale && setSealed(content));
    return () => {
      stale = true;
    };
  }, [people, text]);

  if (!people) {
    return (
      <div className="mt-6 rounded-panel border border-line bg-surface p-6">
        <button type="button" className="btn btn-main" disabled={state !== "idle"} onClick={start}>{state === "working" ? c.working : c.start}</button>
        {state === "failed" && <p role="alert" className="mt-3 font-semibold text-needle">{c.failed}</p>}
      </div>
    );
  }

  const envelope: Envelope | null = sealed ? JSON.parse(sealed) : null;
  const values: Record<Part, string> | null = envelope && { data: envelope.data, iv: envelope.iv, ada: envelope.keys.ada, bob: envelope.keys.bob, sig: envelope.sig };

  const attempt = async (name: Attempt) => {
    if (!sealed || !envelope || isChecking.current) return;
    isChecking.current = true;
    const changed = { ...envelope, data: (envelope.data[0] === "A" ? "B" : "A") + envelope.data.slice(1) };
    const asBob = (content: string, where = context, author: Name = "ada") => open(content, "bob", people.bob, where, people[author].publicKey);
    const tries: Record<Attempt, () => ReturnType<typeof open>> = {
      bob: () => asBob(sealed),
      eve: () => open(sealed, "bob", people.eve, context, people.ada.publicKey),
      change: () => asBob(JSON.stringify(changed)),
      move: () => asBob(sealed, messageContext("work", "ada")),
      author: () => asBob(sealed, messageContext("picnic", "eve"), "eve"),
    };
    const opened = await tries[name]().catch(() => null);
    setResult({ attempt: name, text: opened?.text ?? null, verified: !!opened?.verified });
    isChecking.current = false;
  };

  return (
    <div className="mt-6 rounded-panel border border-line bg-surface p-5 sm:p-6">
      <ul className="mb-6 grid gap-4 sm:grid-cols-3">
        {NAMES.map((name) => (
          <li key={name} className="flex items-center gap-3">
            <strong className="w-9 capitalize">{name}</strong>
            <KeyWave signal={signalOf(people[name].publicKey)} className="h-9 min-w-0 flex-1 text-signal" />
          </li>
        ))}
      </ul>
      <label htmlFor="lab-text" className="mb-1.5 block text-sm font-semibold">{c.message}</label>
      <input id="lab-text" className="field" autoComplete="off" maxLength={80} value={text} onChange={(event) => setText(event.target.value)} />

      <h3 className="mb-2 mt-6 font-semibold">{c.envelope}</h3>
      {values && (
        <div className="flex flex-col gap-1" data-testid="envelope">
          {(Object.keys(c.parts) as Part[]).map((name) => (
            <button key={name} type="button" aria-expanded={part === name} onClick={() => setPart(part === name ? null : name)}
              className={clsx("min-w-0 rounded-control px-3 py-2 text-left transition-colors", part === name ? "bg-raised" : "bg-page hover:bg-raised")}>
              <span className="flex items-baseline justify-between gap-3">
                <span className="shrink-0 font-semibold">{c.parts[name].name}</span>
                <span className="shrink-0 text-sm tabular-nums text-muted">{fill(c.bytes, { count: values[name].length })}</span>
              </span>
              <span className="block truncate text-sm text-muted" translate="no">{values[name]}</span>
              {part === name && <span className="unfold mt-2 block">{c.parts[name].text}</span>}
            </button>
          ))}
          <p className="text-sm text-muted">{c.choose}</p>
        </div>
      )}

      <h3 className="mb-2 mt-6 font-semibold">{c.tries}</h3>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(c.attempts) as Attempt[]).map((name) => (
          <button key={name} type="button" aria-pressed={result?.attempt === name} onClick={() => attempt(name)}
            className={clsx("btn border", result?.attempt === name ? "border-ink bg-raised" : "border-muted")}>{c.attempts[name].name}</button>
        ))}
      </div>
      <div aria-live="polite" className="min-h-28 pt-4" data-testid="attempt">
        {result && (
          <div key={result.attempt} className="unfold flex gap-3 rounded-control bg-page p-4">
            {result.text !== null ? <HiCheck size={24} aria-hidden="true" className="shrink-0 text-signal" /> : <HiXMark size={24} aria-hidden="true" className="shrink-0 text-needle" />}
            <p>
              <strong className="block">{result.text !== null ? fill(c.opened, { text: result.text }) : c.refused}</strong>
              {result.text !== null && <>{result.verified ? c.verified : c.unverified}{" "}</>}
              {c.attempts[result.attempt].text}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Lab;
