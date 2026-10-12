import type { Metadata } from "next";
import { cookies } from "next/headers";
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";
import React, { Suspense } from "react";
import RefineClient from "./RefineClient";
import { LocaleContextProvider } from "@contexts/locale";

import "@refinedev/antd/dist/reset.css";
import "./globals.css";

const plex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex",
  display: "swap",
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Trix Admin",
  description: "Trix Game Administration Dashboard",
  icons: { icon: "/favicon.ico" },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const theme = cookieStore.get("theme");
  const defaultMode = theme?.value === "light" ? "light" : "dark";
  const defaultLocale = cookieStore.get("locale")?.value === "ar" ? "ar" : "en";

  return (
    <html lang={defaultLocale} dir={defaultLocale === "ar" ? "rtl" : "ltr"} data-theme={defaultMode} className={`${plex.variable} ${plexArabic.variable}`}>
      <body>
        <Suspense>
          <LocaleContextProvider defaultLocale={defaultLocale}>
            <RefineClient defaultMode={defaultMode}>{children}</RefineClient>
          </LocaleContextProvider>
        </Suspense>
      </body>
    </html>
  );
}
