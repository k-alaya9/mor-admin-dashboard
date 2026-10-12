"use client";

import React, {
  type PropsWithChildren,
  createContext,
  useEffect,
  useState,
} from "react";
import { ConfigProvider, App as AntdApp } from "antd";
import Cookies from "js-cookie";
import { darkTheme, lightTheme } from "@theme";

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
      <ConfigProvider direction="ltr" theme={mode === "light" ? lightTheme : darkTheme}>
        <AntdApp>{children}</AntdApp>
      </ConfigProvider>
    </ColorModeContext.Provider>
  );
};
