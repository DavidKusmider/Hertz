import type { fr } from "./fr";

export type Lang = "en" | "fr";
/** The English text is the key, so a missing translation is a build error. */
export type Text = keyof typeof fr;
export type Values = Record<string, string | number>;
export type T = (text: Text, values?: Values) => string;

export const translator = (french: Record<string, string> | null): T => (text, values = {}) =>
  (french?.[text] ?? text).replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ""));
