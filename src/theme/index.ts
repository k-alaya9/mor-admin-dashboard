import { theme, type ThemeConfig } from "antd";

/**
 * Brand colours, taken from the mobile app (`lib/ui/theme/app_colors.dart`): gold for what should catch the eye, the
 * table's teal blue, and dark brown for text on gold.
 */
export const brand = {
  gold: "#F2AE2A", // AppColors.gold
  goldDeep: "#C2851A", // AppColors.goldDeep
  goldLight: "#FFD36E", // AppColors.homeGoldLight
  blue: "#159DAB", // AppColors.flatBlue
  blueDeep: "#0E7C88", // AppColors.flatBlueDeep
  ink: "#3E2419", // AppColors.onGold
};

/** The app's two palettes, named as in `AppColors` (light value, dark value). */
const app = {
  light: {
    background: "#F7EBD2", // flatBackground / appBgMid
    row: "#FFF8E7", // flatRow / glassFill
    rowPressed: "#F0DFBC", // flatRowPressed
    input: "#FFFDF6", // inputFill
    hairline: "#E0CDA6", // hairline
    border: "#C9AE80", // inputBorder
    goldTint: "#FBE7B8", // goldTint
    textPrimary: "#573326",
    textSecondary: "#7A5847",
    textTertiary: "#866650",
    goldLink: "#8A5E0C",
    positive: "#2E8B3D",
    danger: "#E5344A",
    info: "#0E7C88",
  },
  dark: {
    background: "#16262C", // flatBackground / appBgMid
    panel: "#1D3139", // flatPanel
    row: "#25414B", // flatRow
    bar: "#2B4852", // flatBar
    frame: "#0F1B20", // woodRim / appBgBottom
    hairline: "#2E4A55", // hairline
    border: "#3E5F6B", // glassBorder
    textPrimary: "#F3E6CC",
    textSecondary: "#CDB99A",
    textTertiary: "#B8A383",
    goldLink: "#FFC857",
    positive: "#4CC25F",
    danger: "#FF6B7D",
    info: "#4FC3CF",
  },
  busy: "#E6801F", // AppColors.busy, the app's orange
};

const shared: ThemeConfig["token"] = {
  borderRadius: 10,
  borderRadiusLG: 14,
  fontFamily:
    "var(--font-plex), var(--font-plex-arabic), system-ui, -apple-system, 'Segoe UI', sans-serif",
  fontSize: 14,
  controlHeight: 38,
  colorWarning: app.busy,
};

const d = app.dark;
export const darkTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    ...shared,
    colorPrimary: brand.gold,
    colorLink: d.goldLink,
    colorInfo: d.info,
    colorSuccess: d.positive,
    colorError: d.danger,
    colorBgLayout: d.background,
    colorBgContainer: d.panel,
    colorBgElevated: d.row,
    colorBorder: d.border,
    colorBorderSecondary: d.hairline,
    colorText: d.textPrimary,
    colorTextSecondary: d.textSecondary,
    colorTextTertiary: d.textTertiary,
  },
  components: {
    Layout: {
      bodyBg: d.background,
      headerBg: d.frame,
      siderBg: d.frame,
      triggerBg: d.frame,
      triggerColor: d.textSecondary,
    },
    Menu: {
      itemBg: "transparent",
      subMenuItemBg: "transparent",
      itemColor: d.textSecondary,
      itemHoverColor: d.textPrimary,
      itemHoverBg: "rgba(255,255,255,0.04)",
      itemSelectedBg: "rgba(242,174,42,0.14)",
      itemSelectedColor: d.goldLink,
      itemBorderRadius: 8,
      itemMarginInline: 10,
      itemHeight: 42,
      activeBarBorderWidth: 0,
    },
    Button: {
      // Text on gold is the app's dark brown, as on its gold buttons.
      primaryColor: brand.ink,
      primaryShadow: "0 4px 14px rgba(242,174,42,0.22)",
      fontWeight: 600,
    },
    Table: {
      headerBg: d.bar,
      headerColor: d.textSecondary,
      headerSplitColor: "transparent",
      rowHoverBg: d.row,
      borderColor: d.hairline,
    },
    Input: { activeShadow: "0 0 0 3px rgba(242,174,42,0.15)" },
    Tag: { defaultBg: "rgba(255,255,255,0.06)" },
  },
};

const l = app.light;
export const lightTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    ...shared,
    // The app's light primary is the deep gold it uses for links: the bright gold is too pale on cream for text.
    colorPrimary: l.goldLink,
    colorLink: l.goldLink,
    colorInfo: l.info,
    colorSuccess: l.positive,
    colorError: l.danger,
    colorBgLayout: l.background,
    colorBgContainer: l.row,
    colorBgElevated: l.input,
    colorBorder: l.border,
    colorBorderSecondary: l.hairline,
    colorText: l.textPrimary,
    colorTextSecondary: l.textSecondary,
    colorTextTertiary: l.textTertiary,
  },
  components: {
    Layout: { bodyBg: l.background, headerBg: l.row, siderBg: l.row },
    Menu: {
      itemBg: "transparent",
      itemColor: l.textSecondary,
      itemHoverColor: l.textPrimary,
      itemSelectedBg: "rgba(242,174,42,0.18)",
      itemSelectedColor: l.goldLink,
      itemBorderRadius: 8,
      itemMarginInline: 10,
      itemHeight: 42,
      activeBarBorderWidth: 0,
    },
    Button: { fontWeight: 600 },
    Table: {
      headerBg: l.rowPressed,
      headerColor: l.textSecondary,
      headerSplitColor: "transparent",
      rowHoverBg: l.goldTint,
      borderColor: l.hairline,
    },
  },
};

/** Categorical tints for the stat tiles, from the app's palette, distinct from one another in both modes. */
export const tints = {
  orange: app.busy,
  blue: brand.blue,
  green: "#3DA64A", // AppColors.online
  purple: "#9B7BE0", // the app has no purple: kept so five tiles stay apart
};

/** Header bar background, the same as Layout.headerBg above. */
export const headerBg = { light: l.row, dark: d.frame };
