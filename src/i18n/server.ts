import { cookies, headers } from "next/headers";
import { fr } from "./fr";
import { translator, type Lang } from "./index";

/** The choice of the person, or the language of their browser. */
export function getLang(): Lang {
  const chosen = cookies().get("lang")?.value;
  if (chosen === "en" || chosen === "fr") return chosen;
  return headers().get("accept-language")?.trim().toLowerCase().startsWith("fr") ? "fr" : "en";
}
export const getDictionary = () => (getLang() === "fr" ? fr : null);
export const getT = () => translator(getDictionary());
