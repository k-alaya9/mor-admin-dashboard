"use client";

import { ColorModeContext } from "@contexts/color-mode";
import type { RefineThemedLayoutHeaderProps } from "@refinedev/antd";
import { useGetIdentity } from "@refinedev/core";
import { MoonOutlined, SunOutlined } from "@ant-design/icons";
import { Avatar, Button, Layout as AntdLayout, Space, Tooltip, theme, Typography } from "antd";
import { brand, headerBg } from "@theme";
import React, { useContext } from "react";
import { useLocale } from "@contexts/locale";
import { useT } from "@i18n";

const { Text } = Typography;

type IUser = {
  id?: number | string;
  name?: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  email?: string;
  avatar?: string;
  role?: string;
};

export const Header: React.FC<RefineThemedLayoutHeaderProps> = ({ sticky = true }) => {
  const { token } = theme.useToken();
  const { data: identity } = useGetIdentity<IUser & { user?: IUser }>();
  const user: IUser | undefined = identity?.user ?? identity ?? undefined;
  const { mode, setMode } = useContext(ColorModeContext);
  const display = user?.displayName || user?.name || user?.email;
  const { locale, setLocale } = useLocale();
  const t = useT();
  const roleText = user?.role
    ? locale === "ar"
      ? t(`role.${user.role}`)
      : user.role.replace("_", " ")
    : null;

  const headerStyles: React.CSSProperties = {
    backgroundColor: mode === "light" ? headerBg.light : headerBg.dark,
    borderBottom: `1px solid ${token.colorBorderSecondary}`,
    display: "flex",
    justifyContent: "flex-end",
    alignItems: "center",
    padding: "0 24px",
    height: 64,
  };
  if (sticky) {
    headerStyles.position = "sticky";
    headerStyles.top = 0;
    headerStyles.zIndex = 10;
  }

  return (
    <AntdLayout.Header style={headerStyles}>
      <Space size={14}>
        <Tooltip title={locale === "ar" ? t("Switch to English") : t("Switch to Arabic")}>
          <Button
            type="text"
            aria-label={t("Language")}
            onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
            style={{ fontWeight: 700, minWidth: 40, paddingInline: 10 }}
          >
            {locale === "ar" ? "EN" : "ع"}
          </Button>
        </Tooltip>
        <Tooltip title={mode === "light" ? t("Dark mode") : t("Light mode")}>
          <Button
            shape="circle"
            type="text"
            aria-label={t("Toggle colour mode")}
            icon={mode === "light" ? <MoonOutlined /> : <SunOutlined />}
            onClick={() => setMode(mode === "light" ? "dark" : "light")}
          />
        </Tooltip>
        {display && (
          <Space size={10}>
            <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", lineHeight: 1.2, textAlign: "end" }}>
              <Text strong>{display}</Text>
              {roleText && (
                <Text type="secondary" style={{ fontSize: 11, letterSpacing: locale === "ar" ? 0 : 0.6 }}>
                  {roleText}
                </Text>
              )}
            </span>
            <Avatar
              src={user?.avatarUrl || user?.avatar}
              style={{ background: token.colorPrimary, color: mode === "light" ? "#FFFFFF" : brand.ink, fontWeight: 700 }}
            >
              {display.charAt(0).toUpperCase()}
            </Avatar>
          </Space>
        )}
      </Space>
    </AntdLayout.Header>
  );
};
