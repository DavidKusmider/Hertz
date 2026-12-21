'use client';

import { createContext, useContext, useMemo } from "react";
import { translator, type Lang, type T } from "./index";

const LangContext = createContext<{ lang: Lang, t: T }>({ lang: "en", t: translator(null) });

/** The French texts are only sent to the people who read them. */
export const LangProvider: React.FC<{ lang: Lang, french: Record<string, string> | null, children: React.ReactNode }> = ({ lang, french, children }) => {
  const value = useMemo(() => ({ lang, t: translator(french) }), [lang, french]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
};
export const useT = () => useContext(LangContext).t;
export const useLang = () => useContext(LangContext).lang;
