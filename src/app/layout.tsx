import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Baloo_Bhaijaan_2, IBM_Plex_Sans_Arabic } from "next/font/google";
import React, { Suspense } from "react";
import RefineClient from "./RefineClient";
import { LocaleContextProvider } from "@contexts/locale";

import "@refinedev/antd/dist/reset.css";
import "./globals.css";

// The mobile app's two families: Baloo Bhaijaan 2 for titles and big numbers, IBM Plex Sans Arabic (it has the Latin
// letters too) for everything read.
const baloo = Baloo_Bhaijaan_2({
  subsets: ["arabic", "latin"],
  weight: ["700", "800"],
  variable: "--font-baloo",
  display: "swap",
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mor Admin",
  description: "Mor Game Administration Dashboard",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const theme = cookieStore.get("theme");
  const defaultMode = theme?.value === "light" ? "light" : "dark";
  const defaultLocale = cookieStore.get("locale")?.value === "ar" ? "ar" : "en";

  return (
    <html lang={defaultLocale} dir={defaultLocale === "ar" ? "rtl" : "ltr"} data-theme={defaultMode} className={`${baloo.variable} ${plexArabic.variable}`}>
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
