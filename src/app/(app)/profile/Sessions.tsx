'use client';

import { useCallback, useEffect, useState } from "react";
import { Section } from "./ProfileView";
import { useAction } from "@/app/components/shell/HertzProvider";
import { useLang, useT } from "@/i18n/client";
import { endSession, listSessions } from "@/server/actions";
import type { DeviceSession } from "@/types";

const match = (agent: string, names: [RegExp, string][]) => names.find(([test]) => test.test(agent))?.[1];
/** "Firefox, Windows" from the long text that browsers send. */
function deviceName(agent: string | null) {
  const browser = match(agent ?? "", [[/Edg\//, "Edge"], [/OPR\//, "Opera"], [/Firefox\//, "Firefox"], [/Chrome\//, "Chrome"], [/Safari\//, "Safari"]]);
  const system = match(agent ?? "", [[/Android/, "Android"], [/iPhone|iPad/, "iOS"], [/Windows/, "Windows"], [/Mac OS/, "macOS"], [/Linux/, "Linux"]]);
  return [browser, system].filter(Boolean).join(", ");
}

const Sessions = () => {
  const t = useT();
  const run = useAction();
  const lang = useLang();
  const [sessions, setSessions] = useState<DeviceSession[]>([]);
  const load = useCallback(() => listSessions().then(setSessions, () => undefined), []);
  useEffect(() => {
    load();
  }, [load]);
  const date = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { dateStyle: "medium", timeStyle: "short" });

  return (
    <Section title="Signed-in devices">
      <ul className="divide-y divide-line">
        {sessions.map((one) => (
          <li key={one.id} className="flex items-center justify-between gap-4 py-2.5">
            <div>
              <p className="font-semibold">{deviceName(one.user_agent) || t("Unknown device")}</p>
              <p className="text-sm text-muted">{t("Last active: {date}", { date: date.format(new Date(one.last_used)) })}</p>
            </div>
            {one.is_current ? <span className="text-sm font-semibold">{t("This device")}</span> : (
              <button type="button" className="btn btn-quiet !text-needle" onClick={async () => {
                if (await run(endSession(one.id))) await load();
              }}>{t("Sign out")}</button>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
};

export default Sessions;
