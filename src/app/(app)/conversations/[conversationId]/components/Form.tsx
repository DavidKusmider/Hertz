'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { HiMicrophone, HiPaperAirplane, HiPaperClip, HiXMark } from 'react-icons/hi2';
import { sizeOf } from './FileView';
import Recorder from './Recorder';
import { useHertz } from '@/app/components/shell/HertzProvider';
import { useT } from '@/i18n/client';
import type { ReadableMessage } from '@/types';
import { summary } from '@/utils/body';
import type { ClearFile } from '@/utils/files';

export type Draft = { mode: "new" } | { mode: "reply" | "edit"; message: ReadableMessage };

interface FormProps {
  draft: Draft;
  onCancelDraft: () => void;
  /** Resolves to false when the message was not sent: the text is kept. */
  onSend: (text: string, file: ClearFile | null) => Promise<boolean>;
  onTyping: () => void;
  /** The conversation whose writers are named above the field. */
  typing: string;
}

const MAX_FILE = 10 * 1024 * 1024;

const Form: React.FC<FormProps> = ({ draft, onCancelDraft, onSend, onTyping, typing }) => {
  const t = useT();
  const hertz = useHertz();
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const lastTyping = useRef(0);
  const names = (hertz.typing[typing] ?? []).map((id) => hertz.person(id)?.user_pseudo).filter(Boolean).join(", ");
  const canSend = !!text.trim() || !!file || (draft.mode === "edit" && !!draft.message.body.file);

  useEffect(() => {
    if (draft.mode === "new") return;
    if (draft.mode === "edit") {
      setText(draft.message.body.text);
      setFile(null);
    }
    inputRef.current?.focus();
  }, [draft]);

  const cancel = () => {
    if (draft.mode === "edit") setText('');
    onCancelDraft();
  };
  const choose = (chosen: File | null | undefined) => {
    if (!chosen || draft.mode === "edit") return;
    if (chosen.size > MAX_FILE) toast.error(t("Files are limited to 10 MB."));
    else if (!chosen.size) toast.error(t("This file is empty."));
    else setFile(chosen);
  };
  const send = async () => {
    if (!canSend || isSending) return;
    setIsSending(true);
    // Empty at once: what is written or attached while this one leaves belongs to the next message.
    setText('');
    setFile(null);
    if (!await onSend(text.trim(), file && { name: file.name, type: file.type, bytes: await file.arrayBuffer() })) {
      setText((current) => current || text);
      setFile((current) => current ?? file);
    }
    setIsSending(false);
    inputRef.current?.focus();
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        choose(event.dataTransfer.files[0]);
      }}
      className="border-t border-line bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-6"
    >
      <p aria-live="polite" className="sr-only">{names && t("{names} is typing…", { names })}</p>
      {draft.mode !== "new" && (
        <div className="unfold mb-2 flex items-center gap-2 border-l-4 border-signal pl-3">
          <p className="min-w-0 flex-1 text-sm">
            <span className="block font-semibold">{draft.mode === "edit" ? t("Edit message") : t("Reply to {name}", { name: hertz.person(draft.message.id_user)?.user_pseudo ?? "" })}</span>
            <span className="block truncate text-muted">{summary(draft.message.body, t)}</span>
          </p>
          <button type="button" aria-label={t("Cancel")} className="icon-btn" onClick={cancel}><HiXMark size={22} aria-hidden="true" /></button>
        </div>
      )}
      {file && (
        <div className="unfold mb-2 flex items-center gap-2 rounded-control bg-page pl-3">
          <p className="min-w-0 flex-1 truncate text-sm"><strong>{file.name}</strong> {sizeOf(file.size)}</p>
          <button type="button" aria-label={t("Remove the file")} className="icon-btn" onClick={() => setFile(null)}><HiXMark size={22} aria-hidden="true" /></button>
        </div>
      )}
      {isRecording ? <Recorder onClose={() => setIsRecording(false)} onSend={(voice) => onSend("", voice)} /> : (
      <div className="flex items-end gap-2">
        <input ref={fileRef} type="file" className="hidden" onChange={(event) => {
          choose(event.target.files?.[0]);
          event.target.value = '';
        }} />
        <button type="button" aria-label={t("Attach a file")} title={t("Attach a file")} className="icon-btn" disabled={draft.mode === "edit"} onClick={() => fileRef.current?.click()}>
          <HiPaperClip size={24} aria-hidden="true" />
        </button>
        {/* The hidden copy gives the row its height, so the field grows with the text. */}
        <div className="grid max-h-40 min-w-0 flex-1 overflow-y-auto rounded-bubble">
          <span aria-hidden="true" className="invisible col-start-1 row-start-1 whitespace-pre-wrap break-words px-4 py-2.5">{text}{' '}</span>
          <textarea
            ref={inputRef}
            rows={1}
            value={text}
            maxLength={4000}
            aria-label={t("Write a message")}
            placeholder={t("Write a message")}
            onPaste={(event) => {
              if (event.clipboardData.files.length) {
                event.preventDefault();
                choose(event.clipboardData.files[0]);
              }
            }}
            onChange={(event) => {
              setText(event.target.value);
              if (Date.now() - lastTyping.current > 2000) {
                lastTyping.current = Date.now();
                onTyping();
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && draft.mode !== "new") cancel();
              // Shift + Enter adds a line. isComposing: keyboards that build characters.
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                send();
              }
            }}
            className="field col-start-1 row-start-1 resize-none overflow-hidden !rounded-bubble !border-transparent !bg-page !px-4 -outline-offset-2 focus-visible:!-outline-offset-2"
          />
        </div>
        {!text.trim() && !file && draft.mode !== "edit" && (
          <button type="button" aria-label={t("Record a voice message")} title={t("Record a voice message")} className="icon-btn" onClick={() => setIsRecording(true)}>
            <HiMicrophone size={24} aria-hidden="true" />
          </button>
        )}
        <button type="submit" aria-label={t("Send")} disabled={isSending || !canSend} className={`btn btn-main send-btn !w-11 !rounded-full !p-0 ${isSending ? "is-sending" : ""}`}>
          <HiPaperAirplane size={20} aria-hidden="true" />
        </button>
      </div>
      )}
    </form>
  );
};

export default Form;
