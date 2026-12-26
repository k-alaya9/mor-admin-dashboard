import { theme, type ThemeConfig } from "antd";

/**
 * Brand colours, taken from the mobile app (`lib/ui/theme/app_colors.dart`): the logo's orange for the one thing to do
 * next, always with dark ink on it (white on the orange is too pale to read), and the table's marble and gold.
 */
export const brand = {
  orange: "#F4911C", // AppColors.brand
  orangeDeep: "#D97A0C", // AppColors.brandDeep
  onBrand: "#2A1A0A", // AppColors.onBrand: text and icons on the orange
  tableGold: "#C2A56E", // AppColors.tableGold
};

/** The app's two palettes, named as in `AppColors` (light value, dark value). */
const app = {
  light: {
    brandInk: "#A35400", // the orange as text on the surfaces
    brandHover: "#F7A33F",
    brandPress: "#D97A0C",
    brandTint: "#FDEBD3",
    surface: "#FFFFFF",
    surface2: "#F7F3EE",
    line: "#E6DDD2",
    border: "#D6CABB", // a step darker than `line`, so an input's edge shows on white
    ink: "#1F1A15",
    inkMuted: "#6B6158",
    teamThem: "#3E6FB0",
    positive: "#1D7A45",
    negative: "#C0362C",
  },
  dark: {
    brandInk: "#F4911C",
    brandHover: "#FFA53A", // AppColors.brandPress in the dark theme
    brandPress: "#D97A0C",
    brandTint: "#3A2610",
    surface: "#17130F",
    surface2: "#221C16",
    raised: "#2C251D", // popups and hovered rows, one step above surface2
    line: "#3A3128",
    border: "#4D4236",
    ink: "#F5EFE8",
    inkMuted: "#B3A89C",
    teamThem: "#8DB4EA",
    positive: "#5CC98A",
    negative: "#FF7B6E",
  },
};

/** The app's display face (Baloo Bhaijaan 2), for titles and big numbers, as in `AppText.displayFamily`. */
export const displayFont = "var(--font-baloo), var(--font-plex-arabic), system-ui, sans-serif";

const shared: ThemeConfig["token"] = {
  borderRadius: 10,
  borderRadiusLG: 16,
  fontFamily:
    "var(--font-plex-arabic), system-ui, -apple-system, 'Segoe UI', sans-serif",
  fontSize: 14,
  controlHeight: 38,
};

const d = app.dark;
export const darkTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    ...shared,
    colorPrimary: d.brandInk,
    colorLink: d.brandInk,
    colorLinkHover: d.brandHover,
    colorInfo: d.teamThem,
    colorSuccess: d.positive,
    colorWarning: brand.orange,
    colorError: d.negative,
    // Tag texts (antd's preset colours) that are too dim on their dark grounds.
    purple7: "#AB8BE6",
    geekblue7: "#8099EE",
    magenta7: "#E86CB0",
    colorBgLayout: d.surface,
    colorBgContainer: d.surface2,
    colorBgElevated: d.raised,
    colorBorder: d.border,
    colorBorderSecondary: d.line,
    colorText: d.ink,
    colorTextSecondary: d.inkMuted,
    colorTextTertiary: d.inkMuted,
    colorTextDescription: d.inkMuted,
    colorTextPlaceholder: "#9A8F83",
  },
  components: {
    Layout: {
      bodyBg: d.surface,
      headerBg: d.surface2,
      siderBg: d.surface2,
      triggerBg: d.surface2,
      triggerColor: d.inkMuted,
    },
    Menu: {
      itemBg: "transparent",
      subMenuItemBg: "transparent",
      itemColor: d.inkMuted,
      itemHoverColor: d.ink,
      itemHoverBg: "rgba(255,255,255,0.05)",
      itemSelectedBg: d.brandTint,
      itemSelectedColor: d.brandInk,
      itemBorderRadius: 10,
      itemMarginInline: 10,
      itemHeight: 42,
      activeBarBorderWidth: 0,
    },
    Button: {
      colorPrimary: brand.orange,
      colorPrimaryHover: d.brandHover,
      colorPrimaryActive: d.brandPress,
      primaryColor: brand.onBrand,
      primaryShadow: "none",
      fontWeight: 600,
    },
    Table: {
      headerBg: d.raised,
      headerColor: d.inkMuted,
      headerSplitColor: "transparent",
      rowHoverBg: d.raised,
      borderColor: d.line,
    },
    Tag: { defaultBg: "rgba(255,255,255,0.06)" },
    // White "on" text needs a deeper orange than the brand's.
    Switch: { colorPrimary: "#A35A05", colorPrimaryHover: "#B5670C" },
  },
};

const l = app.light;
export const lightTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    ...shared,
    // The orange as text: the bright one is too pale on white. Buttons keep the bright orange (below).
    colorPrimary: l.brandInk,
    colorLink: l.brandInk,
    colorLinkHover: "#7F4200",
    colorInfo: l.teamThem,
    colorSuccess: l.positive,
    colorWarning: "#C26A08", // between brandPress and brandInk: antd draws icons and tag text with it
    colorError: l.negative,
    // antd mixes these grounds from the colours above, and from colours this dark they come out muddy.
    colorPrimaryBg: l.brandTint,
    colorPrimaryBgHover: "#FBDDB8",
    colorPrimaryBorder: "#F2C48C",
    colorSuccessBg: "#E8F5ED",
    colorSuccessBorder: "#A9D5BA",
    colorInfoBg: "#EAF1FA",
    colorInfoBorder: "#B4CBE8",
    colorWarningBg: l.brandTint,
    colorWarningBorder: "#F2C48C",
    colorErrorBg: "#FCEDEB",
    colorErrorBorder: "#EDB7B1",
    // Tag texts (antd's preset colours) that are too pale on their light grounds.
    gold7: "#8A5A00",
    orange7: l.brandInk,
    volcano7: "#AD2102",
    green7: "#237804",
    cyan7: "#006D75",
    colorBgLayout: l.surface2,
    colorBgContainer: l.surface,
    colorBgElevated: l.surface,
    colorBorder: l.border,
    colorBorderSecondary: l.line,
    colorText: l.ink,
    colorTextSecondary: l.inkMuted,
    colorTextTertiary: l.inkMuted,
    colorTextDescription: l.inkMuted,
    colorTextPlaceholder: "#7A7067",
  },
  components: {
    Layout: {
      bodyBg: l.surface2,
      headerBg: l.surface,
      siderBg: l.surface,
      triggerBg: l.surface,
      triggerColor: l.inkMuted,
    },
    Menu: {
      itemBg: "transparent",
      itemColor: l.inkMuted,
      itemHoverColor: l.ink,
      itemSelectedBg: l.brandTint,
      itemSelectedColor: l.brandInk,
      itemBorderRadius: 10,
      itemMarginInline: 10,
      itemHeight: 42,
      activeBarBorderWidth: 0,
    },
    Button: {
      colorPrimary: brand.orange,
      colorPrimaryHover: l.brandHover,
      colorPrimaryActive: l.brandPress,
      primaryColor: brand.onBrand,
      primaryShadow: "none",
      fontWeight: 600,
    },
    Switch: { colorPrimary: l.brandInk, colorPrimaryHover: "#8F4A00" },
    Table: {
      headerBg: l.surface2,
      headerColor: l.inkMuted,
      headerSplitColor: "transparent",
      rowHoverBg: l.surface2,
      borderColor: l.line,
    },
  },
};

/** Categorical tints for the stat tiles, from the app's palette, distinct from one another in both modes. */
export const tints = {
  orange: brand.orangeDeep,
  gold: "#A8874A", // tableGold, a step darker so the icon shows on white
  blue: "#5B8BCB", // between the two values of AppColors.teamThem
  green: "#2F9A5D", // between the two values of AppColors.positive
  red: "#D9574C", // between the two values of AppColors.negative
};

/** Header bar background, the same as Layout.headerBg above. */
export const headerBg = { light: l.surface, dark: d.surface2 };
