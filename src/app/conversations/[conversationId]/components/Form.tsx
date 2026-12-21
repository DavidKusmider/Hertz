'use client';

import { useRef, useState } from 'react';
import { HiPaperAirplane } from 'react-icons/hi2';

interface FormProps {
  /** Resolves to false when the message was not sent: the text is kept. */
  onSend: (text: string) => Promise<boolean>;
}

const Form: React.FC<FormProps> = ({ onSend }) => {
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const send = async () => {
    const message = text.trim();
    if (!message || isSending) return;
    setIsSending(true);
    if (await onSend(message)) setText('');
    setIsSending(false);
    inputRef.current?.focus();
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      className="flex items-end gap-2 border-t border-line bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-6"
    >
      {/* The hidden copy gives the row its height, so the field grows with the text. */}
      <div className="grid max-h-40 min-w-0 flex-1 overflow-y-auto rounded-bubble">
        <span aria-hidden="true" className="invisible col-start-1 row-start-1 whitespace-pre-wrap break-words px-4 py-2.5">{text}{' '}</span>
        <textarea
          ref={inputRef}
          rows={1}
          value={text}
          maxLength={4000}
          readOnly={isSending}
          aria-label="Write a message"
          placeholder="Write a message"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            // Shift + Enter adds a line. isComposing: keyboards that build characters.
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send();
            }
          }}
          className="field col-start-1 row-start-1 resize-none overflow-hidden !rounded-bubble !border-transparent !bg-page !px-4 -outline-offset-2 focus-visible:!-outline-offset-2"
        />
      </div>
      <button type="submit" aria-label="Send" disabled={isSending || !text.trim()} className="btn btn-main !w-11 !rounded-full !p-0">
        <HiPaperAirplane size={20} aria-hidden="true" />
      </button>
    </form>
  );
};

export default Form;
