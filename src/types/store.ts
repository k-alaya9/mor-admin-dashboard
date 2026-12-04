/**
 * Store catalogue and token packs: the shapes of the admin store endpoints (`AdminStoreItemDto`, `AdminTokenPackDto`,
 * …) in `docs/openapi.json`. Hand-written, like `admin.ts`; `api.ts` is the generated reference.
 */

export type StoreItemType =
  | "TABLE_THEME"
  | "CARD_BACK"
  | "CARD_FACE"
  | "AVATAR_FRAME"
  | "EMOTE"
  | "WIN_ANIMATION"
  | "NAME_COLOR";

export const STORE_ITEM_TYPES: readonly StoreItemType[] = [
  "TABLE_THEME",
  "CARD_BACK",
  "CARD_FACE",
  "AVATAR_FRAME",
  "EMOTE",
  "WIN_ANIMATION",
  "NAME_COLOR",
];

/** What the server read from an uploaded asset (`AssetMetaDto`). `cell` is one card of a card-face sheet. */
export type AssetMeta = {
  format: "webp" | "lottie";
  width: number;
  height: number;
  bytes: number;
  frames?: number;
  durationMs?: number;
  cell?: { width: number; height: number };
};

/** One catalogue item as the admin sees it. `owned` and `equipped` describe the requesting account, so they are not shown. */
export type AdminStoreItem = {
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
  assetMeta: AssetMeta | null;
  previewUrl: string | null;
  /**
   * Settings by type: `TABLE_THEME` {feltColor, rimColor, accentColor?}, `AVATAR_FRAME` {insetPercent, shimmer},
   * `EMOTE` {loop}, `NAME_COLOR` {color, shimmer}. The others have none.
   */
  data: Record<string, unknown>;
  availableFrom: string | null;
  availableUntil: string | null;
  /** On sale for the requesting account (not owned, not a default). Not used for the admin's sale status. */
  forSale: boolean;
  enabled: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

/** `POST /admin/store/items`. `enabled` is false until the asset is uploaded (every type but a table theme and a default). */
export type CreateStoreItemBody = {
  sku: string;
  type: StoreItemType;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  priceTokens: number;
  data: Record<string, unknown>;
  enabled: boolean;
  sortOrder: number;
  availableFrom: string | null;
  availableUntil: string | null;
  isDefault: boolean;
};

/** `PATCH /admin/store/items/:id`. `sku`, `type` and `isDefault` cannot change. */
export type UpdateStoreItemBody = Omit<CreateStoreItemBody, "sku" | "type" | "isDefault">;

/**
 * One bundle as the admin sees it (`AdminStoreBundleDto`): several items sold together for one price in tokens.
 * `itemsPriceTokens` is what its items cost one by one, added up, to show the saving.
 */
export type AdminStoreBundle = {
  id: string;
  sku: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  priceTokens: number;
  itemsPriceTokens: number;
  previewUrl: string | null;
  previewImage: string | null;
  /** In the order the store shows them. */
  items: AdminStoreItem[];
  enabled: boolean;
  /** Switched on and inside its sale window. */
  forSale: boolean;
  sortOrder: number;
  availableFrom: string | null;
  availableUntil: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminStoreBundlePage = {
  items: AdminStoreBundle[];
  nextCursor: string | null;
};

/** `POST /admin/store/bundles`. 2 to 20 item SKUs, each once, no defaults. Off until every item that takes a file has it. */
export type CreateStoreBundleBody = {
  sku: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  priceTokens: number;
  items: string[];
  enabled: boolean;
  sortOrder: number;
  availableFrom: string | null;
  availableUntil: string | null;
};

/** `PATCH /admin/store/bundles/:id`. `sku` cannot change; `items` replaces the list. */
export type UpdateStoreBundleBody = Omit<CreateStoreBundleBody, "sku">;

export const BUNDLE_MIN_ITEMS = 2;
export const BUNDLE_MAX_ITEMS = 20;

export type AdminStoreItemPage = {
  items: AdminStoreItem[];
  nextCursor: string | null;
};

/** Which stores this server verifies. A store that is off cannot report a purchase. */
export type StorePlatforms = {
  apple: boolean;
  google: boolean;
  mock: boolean;
};

export type AdminTokenPack = {
  id: string;
  tokens: number;
  bonusTokens: number;
  totalTokens: number;
  appleProductId: string | null;
  googleProductId: string | null;
  enabled: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type AdminTokenPacksResponse = {
  packs: AdminTokenPack[];
  platforms: StorePlatforms;
};

/** `POST /admin/store/packs` and `PATCH /admin/store/packs/:id`. There is no price: the stores hold it. */
export type TokenPackBody = {
  appleProductId: string | null;
  googleProductId: string | null;
  tokens: number;
  bonusTokens: number;
  enabled: boolean;
  sortOrder: number;
};
