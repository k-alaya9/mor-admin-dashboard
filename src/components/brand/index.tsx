"use client";

import React from "react";
import Link from "next/link";
import { theme } from "antd";
import { brand } from "@theme";
import { useT } from "@i18n";

/** The spade mark used as the dashboard logo. */
export const BrandMark: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <span
    aria-hidden
    style={{
      width: size,
      height: size,
      flexShrink: 0,
      borderRadius: size * 0.3,
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      background: `linear-gradient(160deg, ${brand.goldLight} 0%, ${brand.goldDeep} 100%)`,
      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45), 0 4px 12px rgba(194,133,26,0.25)",
    }}
  >
    <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill={brand.ink}>
      <path d="M12 2c-1.4 2.6-7.5 6.6-7.5 11a4.2 4.2 0 0 0 7 3.2L10 21h4l-1.5-4.8a4.2 4.2 0 0 0 7-3.2C19.5 8.6 13.4 4.6 12 2z" />
    </svg>
  </span>
);

/** Sider title for Refine's ThemedLayout. */
export const BrandTitle: React.FC<{ collapsed: boolean }> = ({ collapsed }) => {
  const { token } = theme.useToken();
  const t = useT();
  return (
    <Link
      href="/dashboard"
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        height: 64,
        padding: collapsed ? 0 : "0 6px",
        justifyContent: collapsed ? "center" : "flex-start",
        textDecoration: "none",
      }}
    >
      <BrandMark />
      {!collapsed && (
        <span style={{ display: "flex", flexDirection: "column", lineHeight: 1.15 }}>
          <span style={{ fontSize: 17, fontWeight: 700, color: token.colorText, letterSpacing: t("Trix") === "Trix" ? 0.3 : 0 }}>
            {t("Trix")}
          </span>
          <span style={{ fontSize: 11, fontWeight: 600, color: token.colorPrimary, letterSpacing: t("ADMIN") === "ADMIN" ? 1.6 : 0 }}>
            {t("ADMIN")}
          </span>
        </span>
      )}
    </Link>
  );
};
