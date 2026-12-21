import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "react-hot-toast";
import "./globals.css";

const inter = localFont({ src: "./fonts/inter-latin.woff2", weight: "100 900" });

export const metadata: Metadata = {
  title: "Hertz",
  description: "Created by CY Tech students",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Toaster />
        {children}
      </body>
    </html>
  );
}
