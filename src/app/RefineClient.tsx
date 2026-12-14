
"use client";

import type { ReactNode } from "react";
import { Refine } from "@refinedev/core";
import {ThemedLayout, useNotificationProvider } from "@refinedev/antd";
import routerProvider from "@refinedev/nextjs-router";
import { RefineKbar, RefineKbarProvider } from "@refinedev/kbar";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { useEffect, useState } from "react";
import { dataProvider } from "@providers/data-provider";
import { authProvider } from "@providers/auth-provider";
import { ColorModeContextProvider } from "@contexts/color-mode";
import { useLocale } from "@contexts/locale";
import { DevtoolsProvider } from "@providers/devtools";
import {
  DashboardOutlined,
  UserOutlined,SafetyCertificateOutlined,
  LockOutlined ,
  FileSearchOutlined ,
  SettingOutlined ,
  ClockCircleOutlined,
  TrophyOutlined,
  ThunderboltOutlined,
  AppstoreOutlined,
  RobotOutlined,
  ShopOutlined,
  GoldOutlined,
  AreaChartOutlined,
  WalletOutlined,
  CrownOutlined,
  GiftOutlined,
} from "@ant-design/icons";
import { useT } from "@i18n";
import { usePathname } from "next/navigation";
import { Header } from "@components/header";
import { BrandTitle } from "@components/brand";
import { USER_KEY } from "@/lib/storage-keys";

type Props = {
  children: ReactNode;
  defaultMode: "light" | "dark";
};
export default function RefineClient({ children, defaultMode }: Props) {
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
const { locale, setLocale } = useLocale();
const t = useT();
const i18nProvider = {
  // Refine calls translate(key, defaultMessage) or translate(key, options, defaultMessage).
  translate: (key: string, options?: unknown, defaultMessage?: string) => {
    const fallback = typeof options === "string" ? options : defaultMessage;
    const vars = options && typeof options === "object" ? (options as Record<string, string>) : undefined;
    return t(fallback ?? key, vars);
  },
  changeLocale: async (lang: string) => setLocale(lang === "ar" ? "ar" : "en"),
  getLocale: () => locale,
};
useEffect(() => {
  try {
    const storedUser = localStorage.getItem(USER_KEY);

    if (storedUser) {
      const user = JSON.parse(storedUser);
      const role = user.role ?? user.user?.role;

      setIsSuperAdmin(role === "SUPER_ADMIN");
    }
  } catch {
    setIsSuperAdmin(false);
  }
}, []);
const pathname = usePathname();

  return (
    <RefineKbarProvider>
      <AntdRegistry>
        <ColorModeContextProvider defaultMode={defaultMode}>
<Refine
  routerProvider={routerProvider}
  dataProvider={dataProvider}
  authProvider={authProvider}
  notificationProvider={useNotificationProvider}
  i18nProvider={i18nProvider}
  resources={[
    {
      name: "dashboard",
      list: "/dashboard",
      meta: {
        label: t("Dashboard"),
        icon: <DashboardOutlined />,
      },
    },
    {
      name: "users",
      list: "/users",
      meta: {
        label: t("Users"),
        icon: <UserOutlined />,
      },
    },
    ...(isSuperAdmin
      ? [
          {
            name: "admins",
            list: "/admins",
            meta: {
              label: t("Administrators"),
              icon: <SafetyCertificateOutlined />,
            },
          },
        ]
      : []),
      {
  name: "tournaments",
  list: "/tournaments",
  meta: {
    label: t("Tournaments"),
    icon: <TrophyOutlined />,
  },
},
{
  name: "tournament-slots",
  list: "/tournament-slots",
  meta: {
    label: t("Tournament Slots"),
    icon: <ClockCircleOutlined />,
  },
},
{
  name: "matches",
  list: "/matches",
  show: "/matches/:id",
  meta: {
    label: t("Matches"),
    icon: <ThunderboltOutlined />,
  },
},
{
  name: "rooms",
  list: "/rooms",
  meta: {
    label: t("Rooms"),
    icon: <AppstoreOutlined />,
  },
},
{
  name: "bot-personas",
  list: "/bot-personas",
  meta: {
    label: t("Bot Characters"),
    icon: <RobotOutlined />,
  },
},
{
  name: "store",
  list: "/store",
  meta: {
    label: t("Store Statistics"),
    icon: <AreaChartOutlined />,
  },
},
{
  name: "store-items",
  list: "/store/items",
  meta: {
    label: t("Store Items"),
    icon: <ShopOutlined />,
  },
},
{
  name: "store-bundles",
  list: "/store/bundles",
  meta: {
    label: t("Store Bundles"),
    icon: <GiftOutlined />,
  },
},
{
  name: "store-packs",
  list: "/store/packs",
  meta: {
    label: t("Token Packs"),
    icon: <GoldOutlined />,
  },
},
{
  name: "store-purchases",
  list: "/store/purchases",
  meta: {
    label: t("Token Purchases"),
    icon: <WalletOutlined />,
  },
},
{
  name: "subscriptions",
  list: "/subscriptions",
  meta: {
    label: t("Subscriptions"),
    icon: <CrownOutlined />,
  },
},
{
  name: "audit-logs",
  list: "/audit-logs",
  meta: {
    label: t("Audit Logs"),
    icon: <FileSearchOutlined />,
  },
},
      {
  name: "change-password",
  list: "/change-password",
  meta: {
    label: t("Change Password"),
    icon: <LockOutlined />,
  },
},
{
  name: "settings",
  list: "/settings",
  meta: {
    label: t("Settings"),
    icon: <SettingOutlined />,
  },
},
{
  name: "sessions",
  list: "/sessions",
  meta: {
    label: t("Active Sessions"),
    icon: <SafetyCertificateOutlined />,
  },
},
  ]}
  options={{
    syncWithLocation: true,
    warnWhenUnsavedChanges: true,
    projectId: "mrjrhc-1hr19t-P3BOYS",
  }}
>
  {pathname === "/login" ? (
    children
  ) : (
    <ThemedLayout Header={Header} Title={BrandTitle}>{children}</ThemedLayout>
  )}
  <RefineKbar />
</Refine>
        </ColorModeContextProvider>
      </AntdRegistry>
    </RefineKbarProvider>
  );
}
