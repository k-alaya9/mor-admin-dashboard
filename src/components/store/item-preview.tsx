"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { theme } from "antd";
import { COLOUR_PATTERN, INSET_DEFAULT, INSET_MAX, INSET_MIN, type AssetKind } from "@/lib/store-limits";
import type { StoreItemType } from "@/types/store";

/** What the preview draws: the uploaded file (or the current one), with the card size of a sheet when it has one. */
export type PreviewAsset = {
  url: string;
  kind: AssetKind;
  cell: { width: number; height: number } | null;
};

export type PreviewInput = {
  type: StoreItemType;
  /** The item's `data`, as the form has it now (not yet saved). */
  data: Record<string, unknown>;
  asset: PreviewAsset | null;
  previewUrl: string | null;
};

type Size = "large" | "small";

const FELT_FALLBACK = "#0F3A2B";
const RIM_FALLBACK = "#D4A94E";

function colour(value: unknown, fallback: string): string {
  return typeof value === "string" && COLOUR_PATTERN.test(value) ? value : fallback;
}

function insetOf(value: unknown): number {
  const number = typeof value === "number" && Number.isFinite(value) ? value : INSET_DEFAULT;
  return Math.min(INSET_MAX, Math.max(INSET_MIN, number));
}

/** A table: a felt oval with a rim, its texture over the felt when there is one, and an accent line. */
function TableThemePreview({ data, asset, size }: { data: Record<string, unknown>; asset: PreviewAsset | null; size: Size }) {
  const width = size === "large" ? 340 : 88;
  const rim = size === "large" ? 10 : 4;
  const accent = typeof data.accentColor === "string" && COLOUR_PATTERN.test(data.accentColor) ? data.accentColor : null;
  return (
    <div
      style={{
        position: "relative",
        width,
        aspectRatio: "16 / 10",
        borderRadius: "50%",
        background: colour(data.feltColor, FELT_FALLBACK),
        border: `${rim}px solid ${colour(data.rimColor, RIM_FALLBACK)}`,
        overflow: "hidden",
        boxShadow: "0 10px 28px rgba(0, 0, 0, 0.28)",
        flexShrink: 0,
      }}
    >
      {asset && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `url("${asset.url}")`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.35,
          }}
        />
      )}
      {accent && <div style={{ position: "absolute", inset: "12%", borderRadius: "50%", border: `2px dashed ${accent}` }} />}
    </div>
  );
}

/** Two card backs, fanned: the uploaded picture, or a plain pattern until there is one. */
function CardBackPreview({ asset, size }: { asset: PreviewAsset | null; size: Size }) {
  const width = size === "large" ? 96 : 34;
  const card: CSSProperties = {
    width,
    aspectRatio: "0.7",
    borderRadius: 8,
    border: "2px solid #D4A94E",
    boxShadow: "0 6px 18px rgba(0, 0, 0, 0.3)",
    backgroundColor: "#15301F",
    backgroundImage: asset
      ? `url("${asset.url}")`
      : "repeating-linear-gradient(45deg, #1F3A30 0 8px, #0F2019 8px 16px)",
    backgroundSize: "cover",
    backgroundPosition: "center",
    flexShrink: 0,
  };
  return (
    <div style={{ display: "flex", gap: size === "large" ? 12 : 4 }}>
      <div style={card} />
      <div style={{ ...card, transform: size === "large" ? "rotate(-6deg)" : undefined }} />
    </div>
  );
}

const SAMPLE_CARDS = [
  { label: "A♠", column: 0, row: 0 },
  { label: "K♥", column: 1, row: 1 },
  { label: "Q♦", column: 2, row: 2 },
  { label: "J♣", column: 3, row: 3 },
];

/** Four sample cards cut out of the sprite sheet (13 columns, 4 rows), using the card size the server measured. */
function CardFacePreview({ asset, size }: { asset: PreviewAsset | null; size: Size }) {
  const width = size === "large" ? 76 : 30;
  const sheet = asset?.cell ? asset : null;
  const height = sheet?.cell ? width * (sheet.cell.height / sheet.cell.width) : width / 0.7;
  return (
    <div style={{ display: "flex", gap: size === "large" ? 10 : 3 }}>
      {SAMPLE_CARDS.map((sample) => (
        <div
          key={sample.label}
          style={{
            width,
            height,
            borderRadius: 6,
            border: "1px solid rgba(0, 0, 0, 0.18)",
            background: "#F7F4EC",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.2)",
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#1A1405",
            fontWeight: 700,
            fontSize: size === "large" ? 14 : 9,
            ...(sheet
              ? {
                  backgroundImage: `url("${sheet.url}")`,
                  backgroundRepeat: "no-repeat",
                  backgroundSize: `${width * 13}px ${height * 4}px`,
                  backgroundPosition: `-${sample.column * width}px -${sample.row * height}px`,
                }
              : {}),
          }}
        >
          {!sheet && sample.label}
        </div>
      ))}
    </div>
  );
}

/** The light that sweeps over a shimmering name or frame, as the apps draw it: a soft band crossing every 2.6 s. */
const SHIMMER_CSS = `
@keyframes trix-shimmer-sweep {
  0% { background-position: 150% 0; }
  60%, 100% { background-position: -50% 0; }
}`;
const SHIMMER_BAND =
  "linear-gradient(105deg, transparent 35%, rgba(255, 255, 255, 0.85) 50%, transparent 65%)";

function ShimmerStyle() {
  return <style>{SHIMMER_CSS}</style>;
}

/** A sample name in the colour, on a light and on a dark background, as it shows in the apps' lists and at the table. */
function NameColorPreview({ data, size }: { data: Record<string, unknown>; size: Size }) {
  const color = colour(data.color, "#E5344A");
  const shimmer = data.shimmer === true;
  const fontSize = size === "large" ? 26 : 13;
  const name = (background: string) => (
    <div
      style={{
        background,
        borderRadius: 10,
        padding: size === "large" ? "10px 18px" : "2px 6px",
        fontSize,
        fontWeight: 800,
        lineHeight: 1.3,
      }}
    >
      <span
        dir="auto"
        style={
          shimmer
            ? {
                color: "transparent",
                backgroundImage: `${SHIMMER_BAND}, linear-gradient(${color}, ${color})`,
                backgroundSize: "250% 100%, 100% 100%",
                backgroundRepeat: "no-repeat",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                animation: "trix-shimmer-sweep 2.6s ease-in-out infinite",
              }
            : { color }
        }
      >
        {size === "large" ? "خالد · Khaled" : "خالد"}
      </span>
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: size === "large" ? 10 : 2, alignItems: "center" }}>
      {shimmer && <ShimmerStyle />}
      {name("#FFF8E7")}
      {size === "large" && name("#1D3139")}
    </div>
  );
}

/** A frame around a sample avatar. The avatar is inset by `insetPercent` on each side, as the apps draw it. */
function AvatarFramePreview({ data, asset, size }: { data: Record<string, unknown>; asset: PreviewAsset | null; size: Size }) {
  const box = size === "large" ? 128 : 48;
  const inset = insetOf(data.insetPercent);
  return (
    <div style={{ position: "relative", width: box, height: box, flexShrink: 0 }}>
      <div
        style={{
          position: "absolute",
          top: `${inset}%`,
          right: `${inset}%`,
          bottom: `${inset}%`,
          left: `${inset}%`,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #5B7FA6, #2B3F5C)",
          color: "#FFFFFF",
          fontWeight: 700,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: size === "large" ? 22 : 11,
        }}
      >
        A
      </div>
      {asset ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `url("${asset.url}")`,
            backgroundSize: "contain",
            backgroundRepeat: "no-repeat",
            backgroundPosition: "center",
            pointerEvents: "none",
          }}
        />
      ) : (
        <div
          style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px dashed rgba(128, 128, 128, 0.6)" }}
        />
      )}
      {asset && data.shimmer === true && (
        <>
          <ShimmerStyle />
          {/* The light crosses the frame only: the frame picture is its own mask. */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: SHIMMER_BAND,
              backgroundSize: "250% 100%",
              backgroundRepeat: "no-repeat",
              animation: "trix-shimmer-sweep 2.6s ease-in-out infinite",
              WebkitMaskImage: `url("${asset.url}")`,
              maskImage: `url("${asset.url}")`,
              WebkitMaskSize: "contain",
              maskSize: "contain",
              WebkitMaskRepeat: "no-repeat",
              maskRepeat: "no-repeat",
              WebkitMaskPosition: "center",
              maskPosition: "center",
              pointerEvents: "none",
            }}
          />
        </>
      )}
    </div>
  );
}

/** A Lottie animation, drawn with lottie-web. The library is loaded only when a Lottie emote is shown. */
function LottieBox({ url, loop, size }: { url: string; loop: boolean; size: number }) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let animation: { destroy: () => void } | undefined;
    setFailed(false);
    void (async () => {
      try {
        const [lottie, response] = await Promise.all([import("lottie-web"), fetch(url)]);
        const animationData: unknown = await response.json();
        if (cancelled || !container.current) return;
        animation = lottie.default.loadAnimation({
          container: container.current,
          renderer: "svg",
          loop,
          autoplay: true,
          animationData,
        });
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      animation?.destroy();
    };
  }, [url, loop]);

  if (failed) return null;
  return <div ref={container} style={{ width: size, height: size }} />;
}

function EmotePreview({
  data,
  asset,
  previewUrl,
  size,
}: {
  data: Record<string, unknown>;
  asset: PreviewAsset | null;
  previewUrl: string | null;
  size: Size;
}) {
  const box = size === "large" ? 180 : 56;
  const loop = data.loop === true;
  if (asset?.kind === "lottie") return <LottieBox url={asset.url} loop={loop} size={box} />;
  const source = asset?.url ?? previewUrl;
  if (source) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={source} alt="" style={{ width: box, height: box, objectFit: "contain" }} />;
  }
  return <div style={{ width: box, height: box, borderRadius: 12, background: "rgba(128, 128, 128, 0.12)" }} />;
}

/**
 * The item as the apps draw it, from its settings and its asset. Nothing here is a stand-in picture: a table theme is
 * its colours, a card face is cut from the sheet, an emote plays its animation.
 */
export function ItemPreview({ input, size = "large" }: { input: PreviewInput; size?: Size }) {
  const { token } = theme.useToken();
  const { type, data, asset, previewUrl } = input;

  let content: ReactNode;
  switch (type) {
    case "TABLE_THEME":
      content = <TableThemePreview data={data} asset={asset} size={size} />;
      break;
    case "CARD_BACK":
      content = <CardBackPreview asset={asset} size={size} />;
      break;
    case "CARD_FACE":
      content = <CardFacePreview asset={asset} size={size} />;
      break;
    case "AVATAR_FRAME":
      content = <AvatarFramePreview data={data} asset={asset} size={size} />;
      break;
    case "EMOTE":
      content = <EmotePreview data={data} asset={asset} previewUrl={previewUrl} size={size} />;
      break;
    case "WIN_ANIMATION":
      // Played once, like the apps do over the table.
      content = <EmotePreview data={{ loop: false }} asset={asset} previewUrl={previewUrl} size={size} />;
      break;
    case "NAME_COLOR":
      content = <NameColorPreview data={data} size={size} />;
      break;
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: size === "large" ? 240 : 64,
        width: "100%",
        borderRadius: token.borderRadiusLG,
        background: token.colorFillQuaternary,
        overflow: "hidden",
        padding: size === "large" ? 16 : 4,
      }}
    >
      {content}
    </div>
  );
}
