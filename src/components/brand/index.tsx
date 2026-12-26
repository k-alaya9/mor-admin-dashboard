"use client";

import React from "react";
import Link from "next/link";
import { theme } from "antd";
import { brand, displayFont } from "@theme";
import { useT } from "@i18n";

/** The app's slanted M (`lib/ui/widgets/common/mor_mark.dart`): Baloo Bhaijaan 2 ExtraBold as an outline, in a 48 box. */
const M_PATH =
  "M25.38 28.2Q24.97 28.47 24.36 28.66Q23.75 28.86 23.01 28.86Q22.01 28.86 21.42 28.61Q20.82 28.36 20.76 27.75Q20.51 25.3 20.33 23.81Q20.15 22.32 20.11 21.18H19.98Q19.55 22.81 19.22 24.15Q18.89 25.49 18.61 26.75Q18.33 28 18.01 29.31Q17.69 30.62 17.27 32.2Q16.89 32.31 16.29 32.42Q15.68 32.53 15.1 32.53Q13.92 32.53 13.31 32.14Q12.7 31.76 12.92 30.73Q13.07 30.04 13.38 28.84Q13.69 27.64 14.11 26.14Q14.52 24.63 14.97 22.98Q15.42 21.32 15.88 19.69Q16.34 18.07 16.72 16.66Q17.02 16.3 17.85 15.89Q18.68 15.47 20.03 15.47Q21.5 15.47 22.24 15.93Q22.99 16.38 23.13 17.4Q23.27 18.29 23.4 19.49Q23.53 20.69 23.66 21.92Q23.78 23.14 23.88 24.11H24.02Q25.17 21.82 26.31 19.63Q27.46 17.43 28.29 16Q28.75 15.78 29.44 15.62Q30.14 15.47 30.91 15.47Q32.26 15.47 33.03 15.87Q33.8 16.27 33.78 17.02Q33.77 17.57 33.66 18.7Q33.54 19.83 33.37 21.3Q33.19 22.76 32.99 24.34Q32.79 25.93 32.6 27.42Q32.41 28.91 32.23 30.11Q32.06 31.31 31.94 32Q31.41 32.28 30.88 32.4Q30.34 32.53 29.54 32.53Q28.52 32.53 27.86 32.17Q27.21 31.81 27.38 30.76Q27.69 28.75 28.01 27.01Q28.32 25.27 28.6 23.83Q28.88 22.4 29.06 21.32H28.92Q28.41 22.4 27.54 24.03Q26.67 25.66 25.38 28.2Z";

/**
 * The Mor mark: the white M on the orange disc, as in the mobile app; the tab icon (`src/app/icon.svg`) draws the same.
 * `disc` false draws the M alone, filling the box (the login's card already is orange).
 */
export const BrandMark: React.FC<{ size?: number | string; disc?: boolean }> = ({ size = 36, disc = true }) => (
  <svg aria-hidden width={size} height={disc ? size : undefined} viewBox={disc ? "0 0 48 48" : "12.5 15 21.6 18"} style={{ flexShrink: 0, display: "block" }}>
    {disc && <circle cx="24" cy="24" r="24" fill={brand.orange} />}
    <path d={M_PATH} fill="#FFFFFF" />
  </svg>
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
          <span style={{ fontFamily: displayFont, fontSize: 22, fontWeight: 800, lineHeight: 1.1, color: token.colorText }}>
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
