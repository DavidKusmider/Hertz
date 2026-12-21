'use client';

import { useRef, useState } from "react";
import { toast } from "react-hot-toast";
import DangerZone from "./DangerZone";
import SecondFactor from "./SecondFactor";
import Sessions from "./Sessions";
import { useAction, useHertz, useSignal } from "@/app/components/shell/HertzProvider";
import Avatar from "@/app/components/signal/Avatar";
import SignalCode from "@/app/components/signal/SignalCode";
import LangButton from "@/app/components/ui/LangButton";
import LookPicker from "@/app/components/ui/LookPicker";
import ThemeButton from "@/app/components/ui/ThemeButton";
import type { Text } from "@/i18n";
import { useT } from "@/i18n/client";
import { changePassword, rename } from "@/server/actions";

export const Section: React.FC<{ title: Text, children: React.ReactNode }> = ({ title, children }) => {
  const t = useT();
  return (
    <section aria-label={t(title)} className="border-t border-line py-7">
      <h2 className="display mb-4 text-xl">{t(title)}</h2>
      {children}
    </section>
  );
};

/** A square of 256 pixels. It also removes the place and date hidden in photos. */
async function shrink(file: File): Promise<Blob | null> {
  const image = await createImageBitmap(file);
  const size = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  canvas.getContext("2d")!.drawImage(image, (image.width - size) / 2, (image.height - size) / 2, size, size, 0, 0, 256, 256);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
}

const ProfileView = () => {
  const t = useT();
  const run = useAction();
  const { me, reload } = useHertz();
  const [name, setName] = useState(me.user_pseudo);
  const fileRef = useRef<HTMLInputElement>(null);

  const setPicture = async (file?: File) => {
    if (!file) return;
    try {
      const body = await shrink(file);
      const answer = await fetch("/api/avatar", { method: "POST", body });
      if (!answer.ok) throw new Error(String(answer.status));
      await reload();
      toast.success(t("Picture saved."));
    } catch {
      toast.error(t("This picture could not be used. Try a PNG or JPEG file."));
    }
  };

  return (
    <main className="flex-1 overflow-y-auto px-5 py-6 md:px-10">
      <div className="max-w-2xl">
        <div className="flex flex-wrap items-center gap-5 pb-7">
          <Avatar user={me} className="h-24 w-24" />
          <div className="min-w-0 flex-1">
            <h1 className="display truncate text-3xl">{me.user_pseudo}</h1>
            <p className="truncate text-muted">{me.email}</p>
            <SignalCode signal={useSignal(me)} className="mt-1 font-semibold" />
          </div>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label={t("Picture")} onChange={(event) => {
            setPicture(event.target.files?.[0]);
            event.target.value = "";
          }} />
          <button type="button" className="btn border border-muted" onClick={() => fileRef.current?.click()}>{t("Change the picture")}</button>
        </div>

        <Section title="Name">
          <form className="flex gap-2" onSubmit={async (event) => {
            event.preventDefault();
            if (await run(rename(name))) toast.success(t("Name saved."));
          }}>
            <input className="field" aria-label={t("Name")} required minLength={2} maxLength={40} value={name} onChange={(event) => setName(event.target.value)} />
            <button type="submit" className="btn btn-main" disabled={name.trim() === me.user_pseudo}>{t("Save")}</button>
          </form>
        </Section>

        <Section title="Look">
          <LookPicker detailed />
          <div className="mt-4 flex flex-wrap gap-2">
            <ThemeButton showLabel className="btn border border-muted" />
            <LangButton className="btn border border-muted" />
          </div>
        </Section>

        <SecondFactor />
        {me.hasPassword && <Password />}
        <Sessions />
        <DangerZone />
      </div>
    </main>
  );
};

const Password = () => {
  const t = useT();
  const run = useAction();
  return (
    <Section title="Password">
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const values = new FormData(form);
        if (!(await run(changePassword(String(values.get("current")), String(values.get("next")))))) return;
        form.reset();
        toast.success(t("Password changed. Your other devices are signed out."));
      }}>
        <input type="text" name="username" autoComplete="username" className="hidden" readOnly />
        <label className="text-sm font-semibold">{t("Current password")}<input name="current" type="password" required autoComplete="current-password" className="field mt-1.5" /></label>
        <label className="text-sm font-semibold">{t("New password")}<input name="next" type="password" required minLength={10} autoComplete="new-password" className="field mt-1.5" /></label>
        <button type="submit" className="btn btn-main justify-self-start">{t("Change the password")}</button>
      </form>
    </Section>
  );
};

export default ProfileView;
