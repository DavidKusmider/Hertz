'use client';

import Link from "next/link";
import { useState } from "react";
import { cleanPhrase, createIdentity, isPhrase, newPhrase, restoreIdentity } from "@/crypto/identity";
import { saveIdentity } from "@/crypto/deviceStore";
import { useT } from "@/i18n/client";
import { saveIdentityKey } from "@/server/actions";
import WaveLoader from "../ui/WaveLoader";
import { useAction, useHertz } from "./HertzProvider";

/** Nothing opens before this device has the key of the person. */
const KeyGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { keyState, me } = useHertz();
  const [isNew, setIsNew] = useState(false);
  if (keyState === "loading") return <WaveLoader />;
  if (keyState === "ready") return <>{children}</>;
  return (
    <main className="flex flex-1 flex-col overflow-y-auto bg-sky">
      <div className="m-auto w-full max-w-lg p-5 md:p-10">
        {me.backup && !isNew ? <RestoreKey onNew={() => setIsNew(true)} /> : <NewKey replaces={!!me.backup} onBack={() => setIsNew(false)} />}
      </div>
    </main>
  );
};

const NewKey: React.FC<{ replaces: boolean, onBack: () => void }> = ({ replaces, onBack }) => {
  const t = useT();
  const run = useAction();
  const { me, setIdentity } = useHertz();
  const [phrase] = useState(() => newPhrase());
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isWorking, setIsWorking] = useState(false);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsWorking(true);
    const { identity, backup } = await createIdentity(me.id, phrase);
    if (await run(saveIdentityKey(identity.publicKey, backup))) {
      await saveIdentity(me.id, identity);
      setIdentity(identity);
    }
    setIsWorking(false);
  };

  return (
    <form onSubmit={create} className="flex flex-col gap-5">
      <h1 className="display text-3xl">{t("Write down these 12 words")}</h1>
      <p>{t("Your messages are encrypted with a key that only exists in this browser. These words are the only way to read them on another device. Nobody can send them to you again.")}{" "}
        <Link href="/security#words" target="_blank" className="font-semibold underline underline-offset-4">{t("See how it works")}</Link></p>
      <ol className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-panel bg-surface p-5 sm:grid-cols-3" data-testid="phrase" translate="no">
        {phrase.split(" ").map((word, index) => (
          <li key={index} className="flex gap-2"><span className="w-6 text-right tabular-nums text-muted">{index + 1}</span><strong>{word}</strong></li>
        ))}
      </ol>
      <button type="button" className="btn btn-quiet self-start" onClick={async () => {
        await navigator.clipboard?.writeText(phrase).then(() => setCopied(true), () => undefined);
      }}>{t(copied ? "Copied" : "Copy the words")}</button>
      {replaces && <p className="font-semibold">{t("Your earlier messages stay unreadable, and your friends will see that your signal has changed.")}</p>}
      <label className="flex cursor-pointer items-center gap-3">
        <input type="checkbox" checked={saved} onChange={(event) => setSaved(event.target.checked)} className="h-5 w-5 accent-signal" />
        {t("I have written them down")}
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-home" disabled={!saved || isWorking}>{t(isWorking ? "Creating your key…" : "Create my key")}</button>
        {replaces && <button type="button" className="btn btn-quiet" onClick={onBack}>{t("Back")}</button>}
      </div>
    </form>
  );
};

const RestoreKey: React.FC<{ onNew: () => void }> = ({ onNew }) => {
  const t = useT();
  const { me, setIdentity } = useHertz();
  const [phrase, setPhrase] = useState("");
  const [error, setError] = useState<string | null>(null);

  const restore = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isPhrase(phrase)) return setError(t("These are not 12 valid words. Check the spelling and the order."));
    try {
      const identity = await restoreIdentity(me.id, cleanPhrase(phrase), me.backup!);
      await saveIdentity(me.id, identity);
      setIdentity(identity);
    } catch {
      setError(t("These words belong to another key."));
    }
  };

  return (
    <form onSubmit={restore} className="flex flex-col gap-5">
      <h1 className="display text-3xl">{t("Tune this device")}</h1>
      <p>{t("This browser does not have your key yet. Enter your 12 words to read your messages here. They are checked in this browser and never sent.")}</p>
      <div>
        <label htmlFor="phrase" className="mb-1.5 block text-sm font-semibold">{t("Your 12 words")}</label>
        <textarea id="phrase" rows={3} required autoComplete="off" autoCapitalize="none" spellCheck={false} className="field"
          aria-describedby={error ? "phrase-error" : undefined} aria-invalid={!!error}
          value={phrase} onChange={(event) => { setPhrase(event.target.value); setError(null); }} />
        {error && <p id="phrase-error" role="alert" className="mt-2 font-semibold text-needle">{error}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-home">{t("Read my messages")}</button>
        <button type="button" className="btn btn-quiet" onClick={onNew}>{t("I lost my words")}</button>
      </div>
    </form>
  );
};

export default KeyGate;
