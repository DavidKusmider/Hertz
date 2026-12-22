'use client';

import clsx from "clsx";
import { useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { useAction, useHertz } from "@/app/components/shell/HertzProvider";
import { GroupFace } from "@/app/components/signal/ConversationAvatar";
import Modal from "@/app/components/ui/Modal";
import { useT } from "@/i18n/client";
import { customizeGroup } from "@/server/actions";
import type { Conversation } from "@/types";
import { shrink } from "@/utils/picture";

const EMOJIS = ["📡", "🎧", "🎸", "🎮", "⚽", "🏔️", "🌊", "🌱", "🔥", "⭐", "🚀", "💡", "📚", "🎬", "🍕", "☕", "🐙", "🦊", "🏠", "💼", "🎓", "✈️", "🎂", "❤️"];
const NAMES = ["Colour 1", "Colour 2", "Colour 3", "Colour 4", "Colour 5", "Colour 6"] as const;

/** The name, face and colour of a group, the same for all its members. */
const CustomizeModal: React.FC<{ conversation: Conversation, isOpen: boolean, onClose: () => void }> = ({ conversation, isOpen, onClose }) => {
  const t = useT();
  const run = useAction();
  const { reload } = useHertz();
  const { id, picture } = conversation;
  const [name, setName] = useState(conversation.name);
  const [about, setAbout] = useState(conversation.about);
  const [emoji, setEmoji] = useState(conversation.emoji);
  const [tint, setTint] = useState(conversation.tint);
  const [isLoading, setIsLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const setPicture = async (file: File | null) => {
    setIsLoading(true);
    try {
      const answer = await fetch(`/api/groups/${id}`, file ? { method: "POST", body: await shrink(file) } : { method: "DELETE" });
      if (!answer.ok) throw new Error(String(answer.status));
      await reload();
    } catch {
      toast.error(t("This picture could not be used. Try a PNG or JPEG file."));
    }
    setIsLoading(false);
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);
    if (await run(customizeGroup(id, { name, about, emoji, tint }))) {
      await reload();
      onClose();
    }
    setIsLoading(false);
  };
  const choice = "grid place-items-center rounded-control border-2 transition-transform hover:scale-110";

  return (
    <Modal isLively isOpen={isOpen} onClose={onClose} title={t("Customise the group")}>
      <form onSubmit={save} className="flex flex-col gap-5">
        <div className="flex items-center gap-4">
          <GroupFace key={emoji + tint} look={{ emoji, tint, picture }} className="pop h-20 w-20 text-4xl" />
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label={t("Picture of the group")} onChange={(event) => {
              if (event.target.files?.[0]) setPicture(event.target.files[0]);
              event.target.value = "";
            }} />
            <button type="button" disabled={isLoading} className="btn border border-muted" onClick={() => fileRef.current?.click()}>{t("Choose a picture")}</button>
            {picture && <button type="button" disabled={isLoading} className="btn btn-quiet !text-needle" onClick={() => setPicture(null)}>{t("Remove the picture")}</button>}
          </div>
        </div>
        <div>
          <label htmlFor="look-name" className="mb-1.5 block text-sm font-semibold">{t("Group name")}</label>
          <input id="look-name" className="field" required maxLength={80} autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div>
          <label htmlFor="look-about" className="mb-1.5 block text-sm font-semibold">{t("Description")}</label>
          <textarea id="look-about" rows={2} className="field" maxLength={200} value={about} onChange={(event) => setAbout(event.target.value)} />
        </div>
        <div role="group" aria-label={t("Emoji")}>
          <p className="mb-1.5 text-sm font-semibold">{t("Emoji")}</p>
          <div className="grid grid-cols-8 gap-1">
            {EMOJIS.map((one) => (
              <button key={one} type="button" aria-pressed={emoji === one} aria-label={one} className={clsx(choice, "h-10 text-xl", emoji === one ? "border-signal bg-raised" : "border-transparent")}
                onClick={() => setEmoji(emoji === one ? "" : one)}>{one}</button>
            ))}
          </div>
          {picture && <p className="mt-1.5 text-sm text-muted">{t("The picture hides the emoji.")}</p>}
        </div>
        <div role="group" aria-label={t("Colour")}>
          <p className="mb-1.5 text-sm font-semibold">{t("Colour")}</p>
          <div className="flex flex-wrap gap-2">
            {NAMES.map((label, index) => (
              <button key={label} type="button" aria-pressed={tint === index} aria-label={t(label)} className={clsx(choice, "h-11 w-11", tint === index ? "border-ink" : "border-transparent")}
                style={{ background: `var(--key-${index})` }} onClick={() => setTint(tint === index ? null : index)}>{tint === index && <span aria-hidden="true" className="text-lg font-bold">✓</span>}</button>
            ))}
          </div>
          <p className="mt-1.5 text-sm text-muted">{t("It also colours your own messages in this group.")}</p>
        </div>
        <p className="text-sm text-muted">{t("The server can see the name, the description and the picture of a group. Your messages stay encrypted.")}</p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-quiet" onClick={onClose}>{t("Cancel")}</button>
          <button type="submit" className="btn btn-main" disabled={isLoading || !name.trim()}>{t("Save")}</button>
        </div>
      </form>
    </Modal>
  );
};

export default CustomizeModal;
