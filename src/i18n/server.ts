import { cookies, headers } from "next/headers";
import { fr } from "./fr";
import { translator, type Lang } from "./index";

/** The choice of the person, or the language of their browser. */
export async function getLang(): Promise<Lang> {
  const chosen = (await cookies()).get("lang")?.value;
  if (chosen === "en" || chosen === "fr") return chosen;
  return (await headers()).get("accept-language")?.trim().toLowerCase().startsWith("fr") ? "fr" : "en";
}
export const getDictionary = async () => ((await getLang()) === "fr" ? fr : null);
export const getT = async () => translator(await getDictionary());
