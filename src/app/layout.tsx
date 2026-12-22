import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import localFont from "next/font/local";
import { Toaster } from "react-hot-toast";
import PressWaves from "./components/ui/PressWaves";
import { LangProvider } from "@/i18n/client";
import { getDictionary, getLang, getT } from "@/i18n/server";
import { looks, toLook } from "@/utils/looks";
import "./globals.css";

const onest = localFont({ src: "./fonts/onest-latin.woff2", weight: "100 900", variable: "--font-onest" });
const anybody = localFont({
  src: "./fonts/anybody-latin.woff2",
  weight: "100 900",
  variable: "--font-anybody",
  declarations: [{ prop: "font-stretch", value: "50% 150%" }],
});
const martian = localFont({ src: "./fonts/martian-mono-latin.woff2", weight: "100 800", variable: "--font-martian", preload: false });

const currentLook = async () => toLook((await cookies()).get("look")?.value);

export const generateMetadata = async (): Promise<Metadata> => ({
  title: { default: "Hertz", template: "%s | Hertz" },
  description: (await getT())("Encrypted messages, tuned to the people you choose."),
});

export async function generateViewport(): Promise<Viewport> {
  const look = await currentLook();
  const [light, dark] = looks.find(({ id }) => id === look)!.chrome;
  return {
    themeColor: [
      { media: "(prefers-color-scheme: light)", color: light },
      { media: "(prefers-color-scheme: dark)", color: dark },
    ],
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const saved = (await cookies()).get("theme")?.value;
  const theme = saved === "light" || saved === "dark" ? saved : undefined;

  const lang = await getLang();

  return (
    <html lang={lang} data-look={await currentLook()} data-theme={theme} className={`${onest.variable} ${anybody.variable} ${martian.variable}`} suppressHydrationWarning>
      <body>
        {/* The styles of the toasts are written by a script: they need the nonce of this page. */}
        <script nonce={(await headers()).get("x-nonce") ?? undefined} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "window.__nonce__=document.currentScript.nonce" }} />
        <Toaster
          toastOptions={{
            style: {
              background: "var(--ink)",
              color: "var(--page)",
              borderRadius: "var(--radius-control)",
              boxShadow: "var(--shadow-float)",
            },
          }}
        />
        <PressWaves />
        <LangProvider lang={lang} french={await getDictionary()}>{children}</LangProvider>
      </body>
    </html>
  );
}
