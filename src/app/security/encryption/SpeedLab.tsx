'use client';

import { useState } from "react";
import { fill } from "../content";
import type { Encryption } from "./content";

const MB = 1024 * 1024;
/** What RSA-OAEP with 3072 bits and SHA-256 can hold: 384 - 2 * 32 - 2 bytes. */
const BLOCK = 318;
const BLOCKS = Math.ceil(MB / BLOCK);
const SAMPLE = 40;

/** Opens the same amount of data with both, on this device. */
async function measure() {
  const { subtle } = crypto;
  const pair = await subtle.generateKey({ name: "RSA-OAEP", hash: "SHA-256", modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]) }, false, ["encrypt", "decrypt"]);
  const block = await subtle.encrypt("RSA-OAEP", pair.publicKey, new Uint8Array(BLOCK));
  const key = await subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = await subtle.encrypt({ name: "AES-GCM", iv }, key, new Uint8Array(MB));
  const time = async (count: number, work: () => Promise<unknown>) => {
    await work(); // the first one also loads code
    const start = performance.now();
    for (let i = 0; i < count; i++) await work();
    return (performance.now() - start) / count;
  };
  const aes = await time(SAMPLE, () => subtle.decrypt({ name: "AES-GCM", iv }, key, sealed));
  const rsa = (await time(SAMPLE, () => subtle.decrypt("RSA-OAEP", pair.privateKey, block))) * BLOCKS;
  return { aes: Math.max(aes, 0.01), rsa };
}

const SpeedLab: React.FC<{ c: Encryption["speed"], locale: string }> = ({ c, locale }) => {
  const [result, setResult] = useState<Awaited<ReturnType<typeof measure>> | "failed" | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const show = (value: number) => new Intl.NumberFormat(locale, { maximumSignificantDigits: 2 }).format(value);
  const isDone = result && result !== "failed";
  return (
    <div className="mt-6 rounded-panel border border-line bg-surface p-5 sm:p-6" data-testid="speed">
      <button type="button" className="btn btn-main" disabled={isWorking} onClick={async () => {
        setIsWorking(true);
        setResult(await measure().catch(() => "failed" as const));
        setIsWorking(false);
      }}>{isWorking ? c.running : result ? c.again : c.run}</button>
      <div role="status">
        {result === "failed" && <p className="mt-4 font-semibold">{c.failed}</p>}
        {isDone && (
          <div className="unfold mt-5">
            {([["aes", c.aes], ["rsa", fill(c.rsa, { blocks: new Intl.NumberFormat(locale).format(BLOCKS) })]] as const).map(([name, label]) => (
              <div key={name} className="mb-4">
                <p className="flex flex-wrap justify-between gap-x-3"><span>{label}</span><strong className="tabular-nums">{fill(c.ms, { value: show(result[name]) })}</strong></p>
                <div className="bar" aria-hidden="true"><span style={{ width: `${(result[name] / result.rsa) * 100}%` }} /></div>
              </div>
            ))}
            <p className="max-w-prose">{fill(c.note, { count: SAMPLE, times: show(result.rsa / result.aes) })}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SpeedLab;
