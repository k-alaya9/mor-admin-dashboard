"use client";

import React from "react";
import Link from "next/link";
import { theme } from "antd";
import { brand } from "@theme";
import { useT } from "@i18n";

/**
 * The dashboard logo: two fanned cards on the gold tile. A placeholder until the client's Mor logo exists; the tab
 * icon (`src/app/icon.svg`) draws the same mark.
 */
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
    <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="none">
      <rect x="3.5" y="5" width="10" height="14" rx="2" transform="rotate(-14 8.5 12)" fill={brand.ink} opacity={0.55} />
      <rect x="10.5" y="4" width="10" height="14" rx="2" transform="rotate(10 15.5 11)" fill={brand.ink} />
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
          <span style={{ fontSize: 17, fontWeight: 700, color: token.colorText, letterSpacing: t("Mor") === "Mor" ? 0.3 : 0 }}>
            {t("Mor")}
          </span>
          <span style={{ fontSize: 11, fontWeight: 600, color: token.colorPrimary, letterSpacing: t("ADMIN") === "ADMIN" ? 1.6 : 0 }}>
            {t("ADMIN")}
          </span>
        </span>
      )}
    </Link>
  );
};
