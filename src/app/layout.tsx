import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import localFont from "next/font/local";
import { Toaster } from "react-hot-toast";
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

const currentLook = () => toLook(cookies().get("look")?.value);

export const generateMetadata = (): Metadata => ({
  title: { default: "Hertz", template: "%s | Hertz" },
  description: getT()("Encrypted messages, tuned to the people you choose."),
});

export function generateViewport(): Viewport {
  const [light, dark] = looks.find(({ id }) => id === currentLook())!.chrome;
  return {
    themeColor: [
      { media: "(prefers-color-scheme: light)", color: light },
      { media: "(prefers-color-scheme: dark)", color: dark },
    ],
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const saved = cookies().get("theme")?.value;
  const theme = saved === "light" || saved === "dark" ? saved : undefined;

  return (
    <html lang={getLang()} data-look={currentLook()} data-theme={theme} className={`${onest.variable} ${anybody.variable} ${martian.variable}`} suppressHydrationWarning>
      <body>
        {/* The styles of the toasts are written by a script: they need the nonce of this page. */}
        <script nonce={headers().get("x-nonce") ?? undefined} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "window.__nonce__=document.currentScript.nonce" }} />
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
        <LangProvider lang={getLang()} french={getDictionary()}>{children}</LangProvider>
      </body>
    </html>
  );
}
