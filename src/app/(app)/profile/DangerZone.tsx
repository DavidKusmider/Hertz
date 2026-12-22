'use client';

import { useRef, useState } from "react";
import { Section } from "./ProfileView";
import { useAction, useHertz } from "@/app/components/shell/HertzProvider";
import Modal from "@/app/components/ui/Modal";
import { forgetIdentity } from "@/crypto/deviceStore";
import { useT } from "@/i18n/client";
import { deleteAccount } from "@/server/actions";

const DangerZone = () => {
  const t = useT();
  const run = useAction();
  const { me, formToken, socket } = useHertz();
  const logout = useRef<HTMLFormElement>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [typed, setTyped] = useState("");

  return (
    <Section title="Leave">
      <p className="mb-3">{t("Your key stays in this browser after you log out. On a shared computer, remove it: your 12 words bring it back.")}</p>
      <form ref={logout} action="/auth/logout" method="post" className="mb-6 flex flex-wrap gap-2">
        <input type="hidden" name="token" value={formToken} />
        <button type="submit" className="btn btn-main">{t("Logout")}</button>
        <button type="button" className="btn border border-muted" onClick={async () => {
          await forgetIdentity(me.id);
          logout.current?.requestSubmit();
        }}>{t("Log out and remove the key")}</button>
      </form>
      <button type="button" className="btn btn-quiet !text-needle" onClick={() => setIsDeleting(true)}>{t("Delete my account")}</button>

      <Modal isOpen={isDeleting} onClose={() => setIsDeleting(false)} title={t("Delete your account?")}>
        <form onSubmit={async (event) => {
          event.preventDefault();
          setIsLoading(true);
          socket?.disconnect(); // or its sign-out would leave the page before the key is removed
          if (await run(deleteAccount())) {
            await forgetIdentity(me.id);
            window.location.assign("/login");
          } else {
            socket?.connect();
            setIsLoading(false);
          }
        }}>
          <p className="mb-4 text-muted">{t("Your messages, files and friends are deleted for everyone. This cannot be undone.")}</p>
          <label className="text-sm font-semibold">{t("Type your name to confirm: {name}", { name: me.user_pseudo })}
            <input className="field mt-1.5" autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} />
          </label>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className="btn btn-quiet" onClick={() => setIsDeleting(false)}>{t("Cancel")}</button>
            <button type="submit" className="btn btn-danger" disabled={isLoading || typed.trim() !== me.user_pseudo}>{t("Delete my account")}</button>
          </div>
        </form>
      </Modal>
    </Section>
  );
};

export default DangerZone;
