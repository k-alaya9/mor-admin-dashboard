import { getErrorMessage } from "@/lib/errors";
import type { TranslateVars } from "@i18n";

type Translate = (key: string, vars?: TranslateVars) => string;

type ApiErrorLike = {
  response?: {
    status?: number;
    data?: { code?: string; message?: string | string[]; details?: Record<string, unknown> };
  };
};

/**
 * The message for a store or billing error. Known codes get a translated sentence; anything else falls back to the
 * backend's own message (English), as `getErrorMessage` does.
 */
export function storeErrorMessage(error: unknown, t: Translate, fallback?: string): string {
  const { response } = (error ?? {}) as ApiErrorLike;
  const code = response?.data?.code;
  const status = response?.status;

  switch (code) {
    case "STORE_ASSET_REQUIRED":
      return t("Upload the item's asset before switching it on.");
    case "STORE_ITEM_SKU_TAKEN":
      return t("Another item already uses this SKU.");
    case "STORE_ITEM_NOT_FOUND":
      return t("This item no longer exists.");
    case "STORE_BUNDLE_SKU_TAKEN":
      return t("Another bundle already uses this SKU.");
    case "STORE_BUNDLE_NOT_FOUND":
      return t("This bundle no longer exists.");
    case "STORE_BUNDLE_INVALID": {
      const skus = response?.data?.details?.skus;
      if (Array.isArray(skus) && skus.length > 0) {
        return t("These items need their file before the bundle can be switched on: {skus}", { skus: skus.join(", ") });
      }
      return t("The bundle does not fit together: {reason}", {
        reason: String(response?.data?.message ?? ""),
      });
    }
    case "STORE_ASSET_INVALID": {
      const reason = response?.data?.details?.reason;
      return typeof reason === "string"
        ? t("The file is not accepted: {reason}", { reason })
        : t("The file is not accepted.");
    }
    case "TOKEN_PACK_PRODUCT_TAKEN":
      return t("Another pack already uses this store product ID.");
    case "TOKEN_PACK_NOT_FOUND":
      return t("This pack no longer exists.");
    case "PAYLOAD_TOO_LARGE":
      return t("The file is larger than this item allows.");
    case "UNSUPPORTED_MEDIA_TYPE":
      return t("This file type is not accepted.");
    case "INSUFFICIENT_ROLE":
      return t("Your account cannot change the store.");
    case "INSUFFICIENT_TOKENS":
      return t("The balance is too low for this deduction.");
    case "IDEMPOTENCY_CONFLICT":
      return t("This request was already used for another change. Close the dialog and try again.");
    case "USER_NOT_FOUND":
      return t("This player was not found, or cannot hold tokens.");
    case "SUBSCRIPTION_ALREADY_ACTIVE":
      return t("The player has a running store subscription, so no manual one can be given.");
    case "SUBSCRIPTION_NOT_REVOCABLE":
      return t("Only a subscription granted here can be revoked here. A store subscription is cancelled in the store.");
    case "SUBSCRIPTION_NOT_FOUND":
      return t("The player has no running subscription to revoke.");
    case "BILLING_STORE_NOT_CONFIGURED":
      return t("This store is not connected on this server.");
    default:
      break;
  }

  if (status === 413) return t("The file is larger than this item allows.");
  if (status === 415) return t("This file type is not accepted.");
  if (status === 429) return t("Too many changes in a short time. Wait a minute and try again.");
  if (status === 403) return t("Your account cannot change the store.");
  return getErrorMessage(error, fallback ?? t("Something went wrong."));
}
