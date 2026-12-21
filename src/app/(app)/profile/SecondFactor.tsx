'use client';

import { useState } from "react";
import { toast } from "react-hot-toast";
import { Section } from "./ProfileView";
import { useAction, useHertz } from "@/app/components/shell/HertzProvider";
import { useT } from "@/i18n/client";
import { confirmSecondFactor, startSecondFactor, stopSecondFactor } from "@/server/actions";

/** Two-factor sign-in. Off until the person turns it on. */
const SecondFactor = () => {
  const t = useT();
  const run = useAction();
  const { me, reload } = useHertz();
  const [setup, setSetup] = useState<{ id: string, qr: string, secret: string } | null>(null);
  const [code, setCode] = useState("");

  return (
    <Section title="Two-factor sign-in">
      {me.factorId ? (
        <>
          <p className="mb-4">{t("On. After your password, Hertz asks for a code from your phone.")}</p>
          <button type="button" className="btn btn-quiet !text-needle" onClick={async () => {
            if (await run(stopSecondFactor())) {
              await reload();
              toast.success(t("Two-factor sign-in is off."));
            }
          }}>{t("Turn it off")}</button>
        </>
      ) : !setup ? (
        <>
          <p className="mb-4">{t("Optional. With a code from your phone at each sign-in, a stolen password is not enough.")}</p>
          <button type="button" className="btn btn-main" onClick={async () => setSetup(await run(startSecondFactor()))}>{t("Turn it on")}</button>
        </>
      ) : (
        <form className="flex flex-wrap items-start gap-6" onSubmit={async (event) => {
          event.preventDefault();
          if (!(await run(confirmSecondFactor(setup.id, code)))) return;
          await reload();
          setSetup(null);
          setCode("");
          toast.success(t("Two-factor sign-in is on."));
        }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a data address */}
          <img src={setup.qr} alt={t("QR code")} width={180} height={180} className="rounded-control bg-[#fff] p-2" />
          <div className="min-w-60 flex-1">
            <p className="mb-2">{t("Scan this with an authenticator app, or type this key into it:")}</p>
            <p className="mb-2 select-all break-all font-semibold" translate="no" data-testid="totp-secret">{setup.secret}</p>
            <p className="mb-4 text-sm text-muted">{t("Keep this key in a safe place. It is the only way back in if you lose your phone.")}</p>
            <label className="text-sm font-semibold">{t("Code of your authenticator app")}
              <input className="field mt-1.5" inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(event) => setCode(event.target.value)} />
            </label>
            <div className="mt-4 flex gap-2">
              <button type="submit" className="btn btn-main">{t("Verify")}</button>
              <button type="button" className="btn btn-quiet" onClick={() => setSetup(null)}>{t("Cancel")}</button>
            </div>
          </div>
        </form>
      )}
    </Section>
  );
};

export default SecondFactor;
