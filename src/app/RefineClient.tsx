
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
import { ConfigProvider } from "antd";
import arEG from "antd/locale/ar_EG";
import enUS from "antd/locale/en_US";
import { useLocale } from "@contexts/locale";
import { DevtoolsProvider } from "@providers/devtools";
import {
  DashboardOutlined,
  UserOutlined,SafetyCertificateOutlined,
  LockOutlined ,
  FileSearchOutlined ,
  SettingOutlined ,
  ClockCircleOutlined,
  TrophyOutlined
} from "@ant-design/icons";
import { usePathname } from "next/navigation";
import { Header } from "@components/header";
import { BrandTitle } from "@components/brand";
type Props = {
  children: ReactNode;
  defaultMode: "light" | "dark";
};
export default function RefineClient({ children, defaultMode }: Props) {
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
const { locale } = useLocale();
const isArabic = locale === "ar";
useEffect(() => {
  try {
    const storedUser = localStorage.getItem("trix_user");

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
  resources={[
    {
      name: "dashboard",
      list: "/dashboard",
      meta: {
        label: "Dashboard",
        icon: <DashboardOutlined />,
      },
    },
    {
      name: "users",
      list: "/users",
      meta: {
        label: "Users",
        icon: <UserOutlined />,
      },
    },
    ...(isSuperAdmin
      ? [
          {
            name: "admins",
            list: "/admins",
            meta: {
              label: "Administrators",
              icon: <SafetyCertificateOutlined />,
            },
          },
        ]
      : []),
      {
  name: "tournaments",
  list: "/tournaments",
  meta: {
    label: "Tournaments",
    icon: <TrophyOutlined />,
  },
},
{
  name: "tournament-slots",
  list: "/tournament-slots",
  meta: {
    label: "Tournament Slots",
    icon: <ClockCircleOutlined />,
  },
},
{
  name: "audit-logs",
  list: "/audit-logs",
  meta: {
    label: "Audit Logs",
    icon: <FileSearchOutlined />,
  },
},
      {
  name: "change-password",
  list: "/change-password",
  meta: {
    label: "Change Password",
    icon: <LockOutlined />,
  },
},
{
  name: "settings",
  list: "/settings",
  meta: {
    label: "Settings",
    icon: <SettingOutlined />,
  },
},
{
  name: "sessions",
  list: "/sessions",
  meta: {
    label: "Active Sessions",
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
