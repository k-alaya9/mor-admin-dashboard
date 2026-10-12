import { theme, type ThemeConfig } from "antd";

/** Brand colours, shared with the mobile app (dark felt + brass gold). */
export const brand = {
  gold: "#D4A94E",
  goldDeep: "#A9802A",
  felt: "#0F3A2B",
  ink: "#1A1405",
};

const shared: ThemeConfig["token"] = {
  borderRadius: 10,
  borderRadiusLG: 14,
  fontFamily:
    "var(--font-plex), var(--font-plex-arabic), system-ui, -apple-system, 'Segoe UI', sans-serif",
  fontSize: 14,
  controlHeight: 38,
};

export const darkTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    ...shared,
    colorPrimary: brand.gold,
    colorInfo: "#6AA9E0",
    colorSuccess: "#4CC38A",
    colorWarning: "#E8A33D",
    colorError: "#E5675F",
    colorBgLayout: "#0A1310",
    colorBgContainer: "#101C18",
    colorBgElevated: "#15231E",
    colorBorder: "#22332C",
    colorBorderSecondary: "#1A2924",
    colorText: "#E8ECE9",
    colorTextSecondary: "#93A19A",
    colorTextTertiary: "#6E7C75",
  },
  components: {
    Layout: {
      bodyBg: "#0A1310",
      headerBg: "#0D1814",
      siderBg: "#0D1814",
      triggerBg: "#0D1814",
      triggerColor: "#93A19A",
    },
    Menu: {
      itemBg: "transparent",
      subMenuItemBg: "transparent",
      itemColor: "#AEB9B3",
      itemHoverColor: "#E8ECE9",
      itemHoverBg: "rgba(255,255,255,0.04)",
      itemSelectedBg: "rgba(212,169,78,0.14)",
      itemSelectedColor: "#E3BD67",
      itemBorderRadius: 8,
      itemMarginInline: 10,
      itemHeight: 42,
      activeBarBorderWidth: 0,
    },
    Button: {
      primaryColor: brand.ink,
      primaryShadow: "0 4px 14px rgba(212,169,78,0.22)",
      fontWeight: 600,
    },
    Card: { colorBorderSecondary: "#1E2E28" },
    Table: {
      headerBg: "#13211C",
      headerColor: "#93A19A",
      headerSplitColor: "transparent",
      rowHoverBg: "rgba(255,255,255,0.025)",
      borderColor: "#1C2B25",
    },
    Input: { activeShadow: "0 0 0 3px rgba(212,169,78,0.15)" },
    Tag: { defaultBg: "rgba(255,255,255,0.06)" },
  },
};

export const lightTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    ...shared,
    colorPrimary: brand.goldDeep,
    colorBgLayout: "#F3F5F2",
    colorBgContainer: "#FFFFFF",
    colorBorderSecondary: "#E7EBE6",
  },
  components: {
    Layout: { bodyBg: "#F3F5F2", headerBg: "#FFFFFF", siderBg: "#FFFFFF" },
    Menu: {
      itemSelectedBg: "rgba(169,128,42,0.12)",
      itemSelectedColor: "#8A6720",
      itemBorderRadius: 8,
      itemMarginInline: 10,
      itemHeight: 42,
      activeBarBorderWidth: 0,
    },
    Button: { fontWeight: 600 },
    Table: { headerBg: "#F7F9F6", headerSplitColor: "transparent" },
  },
};
