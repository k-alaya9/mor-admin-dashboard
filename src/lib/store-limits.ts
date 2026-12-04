import type { TranslateVars } from "@i18n";
import type { StoreItemType } from "@/types/store";

/*
 * The limits the store's admin screens check before they send anything. They mirror the backend (`item-rules.ts`,
 * `asset-processor.ts`, the DTOs in `docs/openapi.json`). The server is always the authority: a file that passes here
 * can still be refused there, and the refusal is shown.
 */

export const SKU_PATTERN = /^[a-z0-9._-]{3,64}$/;
export const COLOUR_PATTERN = /^#[0-9A-Fa-f]{6}$/;
export const NAME_MAX = 60;
export const DESCRIPTION_MAX = 300;
export const PRICE_MAX = 1_000_000;
export const INSET_MIN = 0;
export const INSET_MAX = 40;
export const INSET_DEFAULT = 12;
export const PREVIEW_MIN_SIDE = 64;

const KB = 1024;
const MB = 1024 * 1024;
const STILL_TYPES = ["image/png", "image/webp", "image/jpeg"] as const;
/** The animations' limits, by type: an emote is small and short, a win animation larger and a little shorter. */
const ANIMATION_LIMITS = {
  EMOTE: { lottieBytes: 512 * KB, webpBytes: 1 * MB, minSide: 64, maxSide: 512, maxMs: 5000 },
  WIN_ANIMATION: { lottieBytes: 1 * MB, webpBytes: 2 * MB, minSide: 128, maxSide: 1024, maxMs: 4000 },
} as const;
type AnimatedType = keyof typeof ANIMATION_LIMITS;

function isAnimated(type: StoreItemType): type is AnimatedType {
  return type === "EMOTE" || type === "WIN_ANIMATION";
}

type Translate = (key: string, vars?: TranslateVars) => string;

/** What an accepted asset is, as the preview draws it. */
export type AssetKind = "image" | "animated" | "lottie";

export type AssetCheck =
  | { ok: true; kind: AssetKind; cell: { width: number; height: number } | null }
  | { ok: false; message: string };

/**
 * A type needs an asset unless it is a table theme or a name colour (both drawn from their colours) or a default
 * (drawn by the apps).
 */
export function needsAsset(type: StoreItemType, isDefault: boolean): boolean {
  return type !== "TABLE_THEME" && type !== "NAME_COLOR" && !isDefault;
}

/** Whether the type takes a file at all. A name colour is only its colour: the server refuses any file. */
export function takesAsset(type: StoreItemType): boolean {
  return type !== "NAME_COLOR";
}

/** Only the formats and the byte limit of each type; the pixel rules are in `checkItemAsset`. */
const ITEM_ASSET_FORMATS: Record<StoreItemType, { accept: string; maxBytes: number }> = {
  TABLE_THEME: { accept: "image/png,image/webp,image/jpeg", maxBytes: 2 * MB },
  CARD_BACK: { accept: "image/png,image/webp,image/jpeg", maxBytes: 1 * MB },
  CARD_FACE: { accept: "image/png,image/webp,image/jpeg", maxBytes: 8 * MB },
  AVATAR_FRAME: { accept: "image/png,image/webp", maxBytes: 1 * MB },
  EMOTE: { accept: "application/json,.json,image/webp", maxBytes: ANIMATION_LIMITS.EMOTE.webpBytes },
  WIN_ANIMATION: { accept: "application/json,.json,image/webp", maxBytes: ANIMATION_LIMITS.WIN_ANIMATION.webpBytes },
  NAME_COLOR: { accept: "", maxBytes: 0 },
};

export function assetAccept(type: StoreItemType): string {
  return ITEM_ASSET_FORMATS[type].accept;
}

export function assetMaxBytes(type: StoreItemType): number {
  return ITEM_ASSET_FORMATS[type].maxBytes;
}

export function formatBytes(bytes: number): string {
  return bytes >= MB ? `${Math.round(bytes / MB)} MB` : `${Math.round(bytes / KB)} KB`;
}

function isJsonFile(file: File): boolean {
  return file.type === "application/json" || file.name.toLowerCase().endsWith(".json");
}

async function imageSize(file: File): Promise<{ width: number; height: number } | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return null;
  }
}

/**
 * Checks a file for an item type. For a card face the cell is the size of one card in the sheet, which the preview
 * needs. `t` is the translator, so the messages come back in the dashboard language.
 */
export async function checkItemAsset(type: StoreItemType, file: File, t: Translate): Promise<AssetCheck> {
  if (type === "NAME_COLOR") return { ok: false, message: t("A name colour has no file: its colour is the whole item.") };
  if (isAnimated(type) && isJsonFile(file)) return checkLottie(type, file, t);

  const rule = ITEM_ASSET_FORMATS[type];
  if (isAnimated(type)) {
    if (file.type !== "image/webp") {
      return {
        ok: false,
        message:
          type === "EMOTE"
            ? t("An emote is a Lottie JSON file or an animated WebP.")
            : t("A win animation is a Lottie JSON file or an animated WebP."),
      };
    }
  } else if (type === "AVATAR_FRAME") {
    if (file.type !== "image/png" && file.type !== "image/webp") {
      return { ok: false, message: t("A frame needs transparency, so it must be PNG or WebP.") };
    }
  } else if (!(STILL_TYPES as readonly string[]).includes(file.type)) {
    return { ok: false, message: t("Only PNG, WebP and JPEG files are accepted.") };
  }

  if (file.size > rule.maxBytes) {
    return { ok: false, message: t("This item takes files of at most {size}.", { size: formatBytes(rule.maxBytes) }) };
  }

  const size = await imageSize(file);
  if (!size) return { ok: false, message: t("The file is not a valid image.") };
  const { width, height } = size;

  if (isAnimated(type)) {
    const { minSide, maxSide } = ANIMATION_LIMITS[type];
    if (width < minSide || width > maxSide || height < minSide || height > maxSide) {
      return {
        ok: false,
        message: t("This animation is {min} to {max} pixels on each side.", { min: minSide, max: maxSide }),
      };
    }
    return { ok: true, kind: "animated", cell: null };
  }

  if (type === "TABLE_THEME") {
    if (Math.min(width, height) < 256 || Math.max(width, height) > 2048) {
      return { ok: false, message: t("A table texture is 256 to 2048 pixels on each side.") };
    }
    return { ok: true, kind: "image", cell: null };
  }

  if (type === "AVATAR_FRAME") {
    if (width !== height) return { ok: false, message: t("A frame is square.") };
    if (width < 128 || width > 1024) return { ok: false, message: t("A frame is 128 to 1024 pixels wide.") };
    return { ok: true, kind: "image", cell: null };
  }

  if (type === "CARD_BACK") {
    if (width < 128 || width > 1024) return { ok: false, message: t("A card back is 128 to 1024 pixels wide.") };
    if (!isCardShaped(width, height)) {
      return { ok: false, message: t("A card back is card-shaped (width / height between 0.6 and 0.8).") };
    }
    return { ok: true, kind: "image", cell: null };
  }

  // CARD_FACE: one sheet, 13 columns by 4 rows of equal cards.
  if (width % 13 !== 0 || height % 4 !== 0) {
    return {
      ok: false,
      message: t("A card face set is one sheet of 13 columns (A, K, … 2) by 4 rows (S, H, D, C) of equal cards."),
    };
  }
  const cell = { width: width / 13, height: height / 4 };
  if (cell.width < 64 || cell.width > 512) {
    return { ok: false, message: t("Each card of the sheet is 64 to 512 pixels wide.") };
  }
  if (!isCardShaped(cell.width, cell.height)) {
    return { ok: false, message: t("Each card of the sheet is card-shaped (width / height between 0.6 and 0.8).") };
  }
  return { ok: true, kind: "image", cell };
}

function isCardShaped(width: number, height: number): boolean {
  const ratio = width / height;
  return ratio >= 0.6 && ratio <= 0.8;
}

async function checkLottie(type: AnimatedType, file: File, t: Translate): Promise<AssetCheck> {
  const limits = ANIMATION_LIMITS[type];
  if (file.size > limits.lottieBytes) {
    return { ok: false, message: t("A Lottie file here is at most {size}.", { size: formatBytes(limits.lottieBytes) }) };
  }
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(await file.text()) as Record<string, unknown>;
  } catch {
    return { ok: false, message: t("The file is not valid JSON.") };
  }
  const { v, fr, ip, op } = json;
  if (typeof v !== "string" || typeof fr !== "number" || fr <= 0 || typeof ip !== "number" || typeof op !== "number") {
    return { ok: false, message: t("A Lottie animation needs a version, a frame rate and frames (v, fr, ip, op).") };
  }
  const durationMs = Math.round(((op - ip) / fr) * 1000);
  if (durationMs <= 0 || durationMs > limits.maxMs) {
    return { ok: false, message: t("This animation plays for at most {seconds} seconds.", { seconds: limits.maxMs / 1000 }) };
  }
  return { ok: true, kind: "lottie", cell: null };
}

/** The preview picture: PNG, WebP or JPEG, at least 64 pixels on each side, at most 2 MB. Returns a message or null. */
export async function checkPreviewPicture(file: File, t: Translate): Promise<string | null> {
  if (!(STILL_TYPES as readonly string[]).includes(file.type)) {
    return t("Only PNG, WebP and JPEG files are accepted.");
  }
  if (file.size > 2 * MB) return t("A preview picture is at most {size}.", { size: formatBytes(2 * MB) });
  const size = await imageSize(file);
  if (!size) return t("The file is not a valid image.");
  if (Math.min(size.width, size.height) < PREVIEW_MIN_SIDE) {
    return t("A preview picture is at least {px} pixels on each side.", { px: PREVIEW_MIN_SIDE });
  }
  return null;
}
