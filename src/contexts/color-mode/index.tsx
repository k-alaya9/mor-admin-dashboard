"use client";

import React, {
  type PropsWithChildren,
  createContext,
  useEffect,
  useState,
} from "react";
import { ConfigProvider, App as AntdApp } from "antd";
import Cookies from "js-cookie";
import arEG from "antd/locale/ar_EG";
import enUS from "antd/locale/en_US";
import { darkTheme, lightTheme } from "@theme";
import { useLocale } from "@contexts/locale";

type ColorModeContextType = {
  mode: string;
  setMode: (mode: string) => void;
};

export const ColorModeContext = createContext<ColorModeContextType>(
  {} as ColorModeContextType
);

type ColorModeContextProviderProps = {
  defaultMode?: string;
};

export const ColorModeContextProvider: React.FC<
  PropsWithChildren<ColorModeContextProviderProps>
> = ({ children, defaultMode }) => {
  const [isMounted, setIsMounted] = useState(false);
  const [mode, setMode] = useState(defaultMode || "dark");
  const { locale } = useLocale();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted) {
      setMode(Cookies.get("theme") || "dark");
    }
  }, [isMounted]);

  useEffect(() => {
    document.documentElement.dataset.theme = mode;
  }, [mode]);

  const setColorMode = () => {
    const next = mode === "light" ? "dark" : "light";
    setMode(next);
    Cookies.set("theme", next);
  };

  return (
    <ColorModeContext.Provider value={{ setMode: setColorMode, mode }}>
      <ConfigProvider
        direction={locale === "ar" ? "rtl" : "ltr"}
        locale={locale === "ar" ? arEG : enUS}
        theme={mode === "light" ? lightTheme : darkTheme}
      >
        <AntdApp>{children}</AntdApp>
      </ConfigProvider>
    </ColorModeContext.Provider>
  );
};
