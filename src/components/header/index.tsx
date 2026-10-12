"use client";

import { ColorModeContext } from "@contexts/color-mode";
import type { RefineThemedLayoutHeaderProps } from "@refinedev/antd";
import { useGetIdentity } from "@refinedev/core";
import { MoonOutlined, SunOutlined } from "@ant-design/icons";
import { Avatar, Button, Layout as AntdLayout, Space, Tooltip, theme, Typography } from "antd";
import React, { useContext } from "react";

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

  const headerStyles: React.CSSProperties = {
    backgroundColor: mode === "light" ? "#FFFFFF" : "#0D1814",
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
        <Tooltip title={mode === "light" ? "Dark mode" : "Light mode"}>
          <Button
            shape="circle"
            type="text"
            aria-label="Toggle colour mode"
            icon={mode === "light" ? <MoonOutlined /> : <SunOutlined />}
            onClick={() => setMode(mode === "light" ? "dark" : "light")}
          />
        </Tooltip>
        {display && (
          <Space size={10}>
            <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", lineHeight: 1.2 }}>
              <Text strong>{display}</Text>
              {user?.role && (
                <Text type="secondary" style={{ fontSize: 11, letterSpacing: 0.6 }}>
                  {user.role.replace("_", " ")}
                </Text>
              )}
            </span>
            <Avatar
              src={user?.avatarUrl || user?.avatar}
              style={{ background: token.colorPrimary, color: "#1A1405", fontWeight: 700 }}
            >
              {display.charAt(0).toUpperCase()}
            </Avatar>
          </Space>
        )}
      </Space>
    </AntdLayout.Header>
  );
};
