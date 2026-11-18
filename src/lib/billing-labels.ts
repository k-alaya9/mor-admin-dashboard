import type { TranslateVars } from "@i18n";
import type { SubscriptionPlatform, SubscriptionStatus } from "@/types/billing";

type Translate = (key: string, vars?: TranslateVars) => string;

export const SUBSCRIPTION_STATUS_COLOR: Record<SubscriptionStatus, string> = {
  ACTIVE: "success",
  IN_GRACE: "warning",
  ON_HOLD: "warning",
  EXPIRED: "default",
  CANCELED_ACTIVE: "processing",
  REVOKED: "error",
  REFUNDED: "error",
};

export function subscriptionStatusLabel(status: SubscriptionStatus, t: Translate): string {
  switch (status) {
    case "ACTIVE":
      return t("Active");
    case "IN_GRACE":
      return t("In grace period");
    case "ON_HOLD":
      return t("On hold");
    case "EXPIRED":
      return t("Expired");
    case "CANCELED_ACTIVE":
      return t("Cancelled, paid until the end");
    case "REVOKED":
      return t("Revoked");
    case "REFUNDED":
      return t("Refunded");
  }
}

export const PLATFORM_COLOR: Record<SubscriptionPlatform, string> = {
  APPLE: "geekblue",
  GOOGLE: "green",
  MANUAL: "gold",
};

export function subscriptionPlatformLabel(platform: SubscriptionPlatform, t: Translate): string {
  switch (platform) {
    case "APPLE":
      return "App Store";
    case "GOOGLE":
      return "Google Play";
    case "MANUAL":
      return t("Granted here");
  }
}
