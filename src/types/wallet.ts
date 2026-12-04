/**
 * Token wallets, inventory, token-pack purchases and store statistics: the admin shapes of `docs/openapi.json`
 * (`AdminWalletResponseDto`, `AdminLedgerEntryDto`, `MyItemsResponseDto`, `AdminTokenPurchaseDto`, `StoreStatsResponseDto`).
 */

import type { StoreItemType } from "@/types/store";

export type LedgerReason = "IAP_PURCHASE" | "STORE_PURCHASE" | "ADMIN_GRANT" | "ADMIN_DEDUCT" | "REFUND" | "REWARD";

export const LEDGER_REASONS: readonly LedgerReason[] = [
  "IAP_PURCHASE",
  "STORE_PURCHASE",
  "ADMIN_GRANT",
  "ADMIN_DEDUCT",
  "REFUND",
  "REWARD",
];

export type AdminWallet = {
  userId: string;
  balance: number;
  /** False while the balance is below zero (after a refund): spending waits until it is back. */
  canSpend: boolean;
};

export type AdminLedgerEntry = {
  id: string;
  delta: number;
  balanceAfter: number;
  reason: LedgerReason;
  referenceType: string | null;
  referenceId: string | null;
  createdAt: string;
  /** The admin who made the change, for admin changes. An ID: names are not in the list. */
  actorId: string | null;
  /** The admin's reason, kept for the audit trail. Never shown to the player. */
  note: string | null;
};

export type AdminLedgerPage = {
  items: AdminLedgerEntry[];
  nextCursor: string | null;
};

/** `POST /admin/users/:id/wallet/grant` and `…/deduct`. `requestId` is a UUID made once per change. */
export type AdjustWalletBody = {
  amount: number;
  reason: string;
  requestId: string;
};

export type AdjustWalletResponse = {
  entry: AdminLedgerEntry;
  balance: number;
  /** False when this request id had already been applied (a retry or a double click). */
  applied: boolean;
};

export type InventoryEquipment = {
  tableTheme: string | null;
  cardBack: string | null;
  cardFace: string | null;
  frame: string | null;
  /** Null: the app's own celebration. */
  winAnimation: string | null;
  /** Null: the app's own text colour. */
  nameColor: string | null;
  emotes: string[];
};

/** One item the player owns, or a default. `owned` and `equipped` describe that player. */
export type InventoryItem = {
  id: string;
  sku: string;
  type: StoreItemType;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  priceTokens: number;
  isDefault: boolean;
  assetUrl: string | null;
  assetVersion: number;
  assetMeta: {
    format: "webp" | "lottie";
    width: number;
    height: number;
    bytes: number;
    frames?: number;
    durationMs?: number;
    cell?: { width: number; height: number };
  } | null;
  previewUrl: string | null;
  data: Record<string, unknown>;
  availableUntil: string | null;
  forSale: boolean;
  owned: boolean;
  equipped: boolean;
};

export type AdminInventory = {
  items: InventoryItem[];
  equipment: InventoryEquipment;
  /** How many emotes the player's wheel holds (the `store.emoteWheelSize` setting). */
  emoteWheelSize: number;
};

export type PurchasePlatform = "APPLE" | "GOOGLE" | "MOCK";
export type PurchaseStatus = "GRANTED" | "REFUNDED";

export type AdminTokenPurchase = {
  id: string;
  userId: string | null;
  packId: string | null;
  platform: PurchasePlatform;
  environment: "SANDBOX" | "PRODUCTION";
  transactionId: string;
  orderId: string | null;
  productId: string;
  quantity: number;
  tokens: number;
  status: PurchaseStatus;
  /** True only for a production store purchase. Sandbox and mock purchases are never real money. */
  real: boolean;
  purchasedAt: string | null;
  consumedAt: string | null;
  refundedAt: string | null;
  createdAt: string;
};

export type AdminTokenPurchasePage = {
  items: AdminTokenPurchase[];
  nextCursor: string | null;
};

/** The three kinds of purchase the statistics keep apart. */
export type PurchaseKind = "REAL" | "SANDBOX" | "MOCK";

export type ByKind = { real: number; sandbox: number; mock: number };

export type StoreStats = {
  from: string;
  to: string;
  timeZone: string;
  circulation: {
    tokens: number;
    wallets: number;
    negativeWallets: number;
    negativeTokens: number;
  };
  tokens: {
    bought: ByKind;
    refunded: ByKind;
    adminGranted: number;
    adminDeducted: number;
    rewards: number;
    spentOnItems: number;
  };
  ledger: { reason: LedgerReason; entries: number; tokens: number }[];
  packsByDay: {
    day: string;
    packId: string;
    kind: PurchaseKind;
    purchases: number;
    tokens: number;
    refunds: number;
    refundedTokens: number;
  }[];
  packs: {
    packId: string;
    appleProductId: string | null;
    googleProductId: string | null;
    tokensPerPack: number;
    real: PackFigures;
    sandbox: PackFigures;
    mock: PackFigures;
  }[];
  items: { itemId: string; sku: string; type: StoreItemType; purchases: number; tokens: number }[];
};

export type PackFigures = {
  purchases: number;
  tokens: number;
  refunds: number;
  refundedTokens: number;
};
