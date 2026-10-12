"use client";

import { useCallback } from "react";
import { useLocale, type Locale } from "@contexts/locale";
import { ar } from "./ar";

export type TranslateVars = Record<string, string | number | null | undefined>;

/**
 * Keys are the English text itself, so a missing Arabic entry simply shows English.
 * Placeholders use `{name}`: t("Minimum: {count}", { count: 4 }).
 */
export function translate(locale: Locale, key: string, vars?: TranslateVars): string {
  const template = locale === "ar" ? ar[key] ?? key : key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined || value === null ? match : String(value);
  });
}

export function useT() {
  const { locale } = useLocale();
  return useCallback((key: string, vars?: TranslateVars) => translate(locale, key, vars), [locale]);
}

/** Locale tag for Intl / toLocaleString. Arabic with Latin digits reads better in tables. */
export function intlLocale(locale: Locale): string {
  return locale === "ar" ? "ar-SY-u-nu-latn" : "en-GB";
}

export function useFormat() {
  const { locale } = useLocale();
  const tag = intlLocale(locale);
  const dateTime = useCallback(
    (value?: string | null) => {
      if (!value) return "—";
      const date = new Date(value);
      return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleString(tag, { dateStyle: "medium", timeStyle: "short" });
    },
    [tag],
  );
  const date = useCallback(
    (value?: string | Date | null, options?: Intl.DateTimeFormatOptions) => {
      if (!value) return "—";
      const d = value instanceof Date ? value : new Date(value);
      return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString(tag, options ?? { dateStyle: "medium" });
    },
    [tag],
  );
  return { dateTime, date, locale };
}
