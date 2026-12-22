'use client';

import { useState } from "react";
import { fill } from "../content";
import type { Keys } from "./content";

const RSA = { name: "RSA-OAEP", hash: "SHA-256" };
type Answer = { kind: "look" | "take" | "use" | "failed", text: string, detail?: string };

/** The same steps as createIdentity(): made exportable, then imported again as not extractable. */
async function makeKey(text: string) {
  const { subtle } = crypto;
  const pair = await subtle.generateKey({ ...RSA, modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]) }, true, ["encrypt", "decrypt"]);
  const envelope = await subtle.encrypt(RSA, pair.publicKey, new TextEncoder().encode(text));
  return { envelope, key: await subtle.importKey("pkcs8", await subtle.exportKey("pkcs8", pair.privateKey), RSA, false, ["decrypt"]) };
}

const KeyLab: React.FC<{ c: Keys["lab"] }> = ({ c }) => {
  const [made, setMade] = useState<Awaited<ReturnType<typeof makeKey>> | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [answer, setAnswer] = useState<Answer | null>(null);

  const make = async () => {
    setIsWorking(true);
    setAnswer(null);
    await makeKey(c.secret).then(setMade, () => setAnswer({ kind: "failed", text: c.failed }));
    setIsWorking(false);
  };
  const look = () => {
    const { type, extractable, algorithm, usages } = made!.key;
    const { name, modulusLength } = algorithm as RsaHashedKeyAlgorithm;
    setAnswer({ kind: "look", text: c.looked, detail: JSON.stringify({ type, extractable, algorithm: name, modulusLength, usages }, null, 2) });
  };
  const take = () => crypto.subtle.exportKey("pkcs8", made!.key).then(
    () => setAnswer({ kind: "failed", text: c.surprise }),
    (error: DOMException) => setAnswer({ kind: "take", text: c.taken, detail: `await crypto.subtle.exportKey("pkcs8", privateKey)\n${error.name}: ${error.message}` }),
  );
  const use = async () => {
    const text = new TextDecoder().decode(await crypto.subtle.decrypt(RSA, made!.key, made!.envelope));
    setAnswer({ kind: "use", text: fill(c.used, { text }) });
  };

  return (
    <div className="mt-6 rounded-panel border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={made ? "btn btn-quiet order-last" : "btn btn-main"} disabled={isWorking} onClick={make}>{isWorking ? c.working : made ? c.again : c.make}</button>
        {made && ([[c.look, look], [c.take, take], [c.use, use]] as const).map(([name, run]) => (
          <button key={name} type="button" className="btn border border-muted" disabled={isWorking} onClick={run}>{name}</button>
        ))}
      </div>
      <div role="status" data-testid="key-answer" className="empty:hidden">
        {answer && (
          <div key={answer.kind} className="unfold mt-5">
            <p className="max-w-prose font-semibold">{answer.text}</p>
            {answer.detail && <pre className="code !whitespace-pre-wrap break-words">{answer.detail}</pre>}
          </div>
        )}
      </div>
    </div>
  );
};

export default KeyLab;
