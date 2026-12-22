'use client';

import { hmac } from "@noble/hashes/hmac.js";
import { sha1 } from "@noble/hashes/legacy.js";
import { useEffect, useState } from "react";
import { fill } from "../content";
import type { Details } from "./content";

const SECRET = "HERTZ2EXAMPLE2SECRET2222";
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** RFC 6238, as in every authenticator app. */
function codeAt(counter: number) {
  const bits = Array.from(SECRET, (char) => LETTERS.indexOf(char).toString(2).padStart(5, "0")).join("");
  const key = new Uint8Array(bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2)));
  const time = new Uint8Array(8);
  new DataView(time.buffer).setBigUint64(0, BigInt(counter));
  const mac = hmac(sha1, key, time);
  const at = mac[19] & 15;
  return String((new DataView(mac.buffer, mac.byteOffset).getUint32(at) & 0x7fffffff) % 1e6).padStart(6, "0");
}

const Totp: React.FC<{ c: Details["totp"] }> = ({ c }) => {
  const [now, setNow] = useState<number | null>(null); // not on the server: its clock is another one
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const counter = Math.floor((now ?? 0) / 30000);
  const left = 30 - Math.floor((now ?? 0) / 1000) % 30;
  return (
    <div className="mt-6 flex min-h-48 flex-wrap items-center gap-8 rounded-panel border border-line bg-surface p-5 sm:p-6">
      {now !== null && (
        <>
          <div className="relative grid h-36 w-36 place-items-center">
            <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 -rotate-90">
              <circle cx="50" cy="50" r="45" fill="none" stroke="var(--raised)" strokeWidth="7" />
              <circle cx="50" cy="50" r="45" fill="none" stroke="var(--signal)" strokeWidth="7" pathLength={30} strokeDasharray={`${left} 30`} style={{ transition: "stroke-dasharray 1s linear" }} />
            </svg>
            <p className="text-center text-sm text-muted">{c.code}<strong key={counter} className="pop block text-2xl tabular-nums text-ink">{codeAt(counter).replace(/^(...)/, "$1 ")}</strong>{fill(c.left, { n: left })}</p>
          </div>
          <dl className="grid min-w-0 flex-1 basis-60 gap-3">
            <div><dt className="text-sm text-muted">{c.secret}</dt><dd className="break-all font-semibold">{SECRET.match(/.{4}/g)!.join(" ")}</dd></div>
            <div><dt className="text-sm text-muted">{c.counter}</dt><dd className="font-semibold tabular-nums">{counter}</dd></div>
          </dl>
        </>
      )}
    </div>
  );
};

export default Totp;
