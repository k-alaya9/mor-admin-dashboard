import type { TranslateVars } from "@i18n";
import type { StoreItemType } from "@/types/store";
import type { LedgerReason, PurchaseKind } from "@/types/wallet";

type Translate = (key: string, vars?: TranslateVars) => string;

export const STORE_TYPE_COLOR: Record<StoreItemType, string> = {
  TABLE_THEME: "cyan",
  CARD_BACK: "blue",
  CARD_FACE: "geekblue",
  AVATAR_FRAME: "gold",
  EMOTE: "magenta",
  WIN_ANIMATION: "volcano",
  NAME_COLOR: "purple",
};

/** The English text is the key; the Arabic dictionary holds the translation. */
export function storeTypeLabel(type: StoreItemType, t: Translate): string {
  switch (type) {
    case "TABLE_THEME":
      return t("Table theme");
    case "CARD_BACK":
      return t("Card back");
    case "CARD_FACE":
      return t("Card face set");
    case "AVATAR_FRAME":
      return t("Avatar frame");
    case "EMOTE":
      return t("Emote");
    case "WIN_ANIMATION":
      return t("Win animation");
    case "NAME_COLOR":
      return t("Name colour");
  }
}

/** One sentence on what the admin uploads for each type, shown under the uploader. */
export function storeAssetHint(type: StoreItemType, t: Translate): string {
  switch (type) {
    case "TABLE_THEME":
      return t("Optional texture: PNG, WebP or JPEG, 256 to 2048 pixels on each side, up to 2 MB.");
    case "CARD_BACK":
      return t("PNG, WebP or JPEG, card-shaped (width / height 0.6 to 0.8), 128 to 1024 pixels wide, up to 1 MB.");
    case "CARD_FACE":
      return t(
        "One sprite sheet: 13 columns (A, K, Q, J, 10 … 2) by 4 rows (S, H, D, C) of card-shaped cells, 64 to 512 pixels wide per card, up to 8 MB.",
      );
    case "AVATAR_FRAME":
      return t("PNG or WebP with transparency, square, 128 to 1024 pixels, up to 1 MB.");
    case "EMOTE":
      return t("A Lottie JSON file (up to 2 MB, its sound may be embedded) or an animated WebP (64 to 512 pixels, up to 2 MB), at most 5 seconds.");
    case "WIN_ANIMATION":
      return t("A Lottie JSON file (up to 2 MB) or an animated WebP (128 to 1024 pixels, up to 2 MB), at most 4 seconds.");
    case "NAME_COLOR":
      return t("No file: the colour is the whole item.");
  }
}

export const LEDGER_REASON_COLOR: Record<LedgerReason, string> = {
  IAP_PURCHASE: "success",
  STORE_PURCHASE: "processing",
  ADMIN_GRANT: "gold",
  ADMIN_DEDUCT: "error",
  REFUND: "volcano",
  REWARD: "cyan",
};

export function ledgerReasonLabel(reason: LedgerReason, t: Translate): string {
  switch (reason) {
    case "IAP_PURCHASE":
      return t("Token pack bought");
    case "STORE_PURCHASE":
      return t("Item bought");
    case "ADMIN_GRANT":
      return t("Given by an admin");
    case "ADMIN_DEDUCT":
      return t("Taken by an admin");
    case "REFUND":
      return t("Refunded");
    case "REWARD":
      return t("Reward");
  }
}

/** The three kinds of token purchase, as the statistics and the purchases page name them. */
export const PURCHASE_KIND_COLOR: Record<PurchaseKind, string> = {
  REAL: "success",
  SANDBOX: "gold",
  MOCK: "purple",
};

export function purchaseKindLabel(kind: PurchaseKind, t: Translate): string {
  switch (kind) {
    case "REAL":
      return t("Real money");
    case "SANDBOX":
      return t("Sandbox");
    case "MOCK":
      return t("Test (mock)");
  }
}
