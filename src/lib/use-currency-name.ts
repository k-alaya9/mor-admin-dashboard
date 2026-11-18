"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useLocale } from "@contexts/locale";

export type CurrencyName = { ar: string; en: string };

/** The backend's default for `store.currencyName`, used until the setting is read (or if it cannot be). */
const DEFAULT_CURRENCY: CurrencyName = { ar: "توكينز", en: "Tokens" };

let cached: Promise<CurrencyName> | null = null;

function loadCurrency(): Promise<CurrencyName> {
  if (!cached) {
    cached = api
      .get<{ items: { key: string; value: unknown }[] }>("/api/v1/admin/settings")
      .then(({ data }) => {
        const setting = data.items?.find((item) => item.key === "store.currencyName");
        const value = setting?.value as Partial<CurrencyName> | undefined;
        return value && typeof value.ar === "string" && typeof value.en === "string"
          ? { ar: value.ar, en: value.en }
          : DEFAULT_CURRENCY;
      })
      .catch(() => {
        cached = null;
        return DEFAULT_CURRENCY;
      });
  }
  return cached;
}

/** The currency's name in the dashboard language, from the `store.currencyName` setting. */
export function useCurrencyName(): string {
  const { locale } = useLocale();
  const [name, setName] = useState<CurrencyName>(DEFAULT_CURRENCY);

  useEffect(() => {
    let active = true;
    void loadCurrency().then((loaded) => {
      if (active) setName(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  return locale === "ar" ? name.ar : name.en;
}

/** Forgets the cached name, so the next read sees a change made in Settings. */
export function resetCurrencyNameCache(): void {
  cached = null;
}
