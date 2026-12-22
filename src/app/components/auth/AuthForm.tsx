'use client';

import { useFormState, useFormStatus } from "react-dom";
import { useId, useState } from "react";
import type { Text } from "@/i18n";
import { useT } from "@/i18n/client";
import type { FormState } from "@/server/authActions";

const Submit: React.FC<{ label: Text }> = ({ label }) => {
  const t = useT();
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="btn btn-main w-full">{t(label)}</button>;
};

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> { label: Text; hint?: Text }
export const Field: React.FC<FieldProps> = ({ label, hint, ...input }) => {
  const t = useT();
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{t(label)}</label>
      <input id={id} required className="field" aria-describedby={hint && `${id}-hint`} {...input} />
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">{t(hint)}</p>}
    </div>
  );
};

const MIN_LENGTH = 10;

/** Can be shown while typing. A new password also fills a small wave. */
const PasswordField: React.FC<{ label: Text, isNew?: boolean }> = ({ label, isNew }) => {
  const t = useT();
  const id = useId();
  const [isShown, setIsShown] = useState(false);
  const [length, setLength] = useState(0);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{t(label)}</label>
      <div className="relative">
        <input id={id} required name="password" type={isShown ? "text" : "password"} className="field !pr-24"
          autoComplete={isNew ? "new-password" : "current-password"} minLength={isNew ? MIN_LENGTH : undefined}
          aria-describedby={isNew ? `${id}-hint` : undefined} onChange={(event) => setLength(event.target.value.length)} />
        <button type="button" aria-controls={id} onClick={() => {
          setIsShown(!isShown);
          document.getElementById(id)?.focus();
        }} className="btn btn-quiet absolute inset-y-0 right-0 !min-h-0 !px-3">{t(isShown ? "Hide" : "Show")}</button>
      </div>
      {isNew && (
        <>
          <div className="meter mt-2" aria-hidden="true">
            {Array.from({ length: MIN_LENGTH }, (_, index) => (
              <i key={index} className={index < length ? "on" : ""} style={{ "--h": Math.abs(Math.sin(index * 1.9 + 1)).toFixed(2) } as React.CSSProperties} />
            ))}
          </div>
          <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">{t("At least 10 characters.")}</p>
        </>
      )}
    </div>
  );
};

interface AuthFormProps {
  kind: "login" | "signup" | "forgot" | "reset" | "verify";
  action: (state: FormState, form: FormData) => Promise<FormState>;
  submit: Text;
  /** Where to go after the second step. */
  next?: string;
}

/** Works before the scripts are loaded: plain forms, checked by the server. */
const AuthForm: React.FC<AuthFormProps> = ({ kind, action, submit, next }) => {
  const t = useT();
  const [state, formAction] = useFormState(action, {});

  if (state.notice && kind !== "login") return <p role="status" className="rounded-control bg-raised p-4 font-medium">{t(state.notice)}</p>;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.error && <p role="alert" className="font-semibold text-needle">{t(state.error)}</p>}
      {state.notice && <p role="status" className="rounded-control bg-raised p-4 font-medium">{t(state.notice)}</p>}
      {kind === "signup" && <Field label="Your name" hint="Other people see it and use it to find you." name="name" autoComplete="nickname" minLength={2} maxLength={30} defaultValue={state.name} />}
      {(kind === "login" || kind === "signup" || kind === "forgot") && <Field label="Email address" name="email" type="email" autoComplete="email" defaultValue={state.email} />}
      {kind === "login" && <PasswordField label="Password" />}
      {(kind === "signup" || kind === "reset") && <PasswordField isNew label={kind === "reset" ? "New password" : "Password"} />}
      {kind === "verify" && (
        <>
          <Field label="Code of your authenticator app" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" autoFocus />
          <input type="hidden" name="next" value={next ?? ""} />
        </>
      )}
      <Submit label={submit} />
      {state.unconfirmed && <button type="submit" name="intent" value="resend" formNoValidate className="btn btn-quiet">{t("Send the email again")}</button>}
    </form>
  );
};

export default AuthForm;
