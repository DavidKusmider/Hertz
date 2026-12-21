import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import localFont from "next/font/local";
import { Toaster } from "react-hot-toast";
import "./globals.css";

const text = localFont({ src: "./fonts/onest-latin.woff2", weight: "100 900" });
const display = localFont({
  src: "./fonts/anybody-latin.woff2",
  weight: "100 900",
  variable: "--font-display",
  declarations: [{ prop: "font-stretch", value: "50% 150%" }],
});

export const metadata: Metadata = {
  title: { default: "Hertz", template: "%s | Hertz" },
  description: "Encrypted messages, tuned to the people you choose.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#edf3f8" },
    { media: "(prefers-color-scheme: dark)", color: "#081a2b" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const saved = cookies().get("theme")?.value;
  const theme = saved === "light" || saved === "dark" ? saved : undefined;

  return (
    <html lang="en" data-theme={theme} suppressHydrationWarning>
      <body className={`${text.className} ${display.variable}`}>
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
        {children}
      </body>
    </html>
  );
}
