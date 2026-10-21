"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Slider, Space, Typography, theme } from "antd";
import { useT } from "@i18n";

const { Text } = Typography;

/** The square the picture is cropped to, in CSS pixels on screen. */
export const CROP_VIEW = 240;
/** The square that is uploaded. The backend turns it into a 256 × 256 webp. */
export const CROP_OUTPUT = 512;
const PREVIEW = 96;
const MAX_ZOOM = 3;
const NUDGE = 4;

export type AvatarCropHandle = {
  /** The cropped square as a PNG. Rejects if the image has not loaded or cannot be encoded. */
  toBlob: () => Promise<Blob>;
};

/** Zoom, and how far the picture is dragged from the centred position (in view pixels). */
type Transform = { zoom: number; x: number; y: number };

/** Where the picture sits in a square view of `view` pixels. */
function frameOf(img: HTMLImageElement, view: number, transform: Transform) {
  // At zoom 1 the picture covers the square exactly, so no edge of the square is empty.
  const base = Math.max(view / img.naturalWidth, view / img.naturalHeight);
  const width = img.naturalWidth * base * transform.zoom;
  const height = img.naturalHeight * base * transform.zoom;
  return {
    left: (view - width) / 2 + transform.x,
    top: (view - height) / 2 + transform.y,
    width,
    height,
  };
}

/** Keeps the picture covering the square: a drag or a zoom out may not reveal an empty edge. */
function clamp(img: HTMLImageElement, transform: Transform): Transform {
  const frame = frameOf(img, CROP_VIEW, { ...transform, x: 0, y: 0 });
  const maxX = (frame.width - CROP_VIEW) / 2;
  const maxY = (frame.height - CROP_VIEW) / 2;
  return {
    ...transform,
    x: Math.min(maxX, Math.max(-maxX, transform.x)),
    y: Math.min(maxY, Math.max(-maxY, transform.y)),
  };
}

function paint(canvas: HTMLCanvasElement, img: HTMLImageElement, size: number, transform: Transform) {
  const context = canvas.getContext("2d");
  if (!context) return;
  // Draw the picture at the on-screen geometry, scaled to the canvas size.
  const scale = size / CROP_VIEW;
  const frame = frameOf(img, CROP_VIEW, transform);
  context.clearRect(0, 0, size, size);
  context.drawImage(img, frame.left * scale, frame.top * scale, frame.width * scale, frame.height * scale);
}

/**
 * Square crop for a bot character's avatar: drag to position, a slider or the keyboard to zoom and nudge, and a
 * round preview of the result. Parents call `toBlob()` on save. No dependency beyond the browser canvas.
 */
export const AvatarCropper = forwardRef<AvatarCropHandle, { file: File }>(function AvatarCropper({ file }, ref) {
  const t = useT();
  const { token } = theme.useToken();
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [transform, setTransform] = useState<Transform>({ zoom: 1, x: 0, y: 0 });
  const viewRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ pointerX: number; pointerY: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    let cancelled = false;
    setFailed(false);
    image.onload = () => {
      if (cancelled) return;
      setImg(image);
      setTransform({ zoom: 1, x: 0, y: 0 });
    };
    image.onerror = () => {
      if (!cancelled) setFailed(true);
    };
    image.src = url;
    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  useEffect(() => {
    if (!img || !viewRef.current || !previewRef.current) return;
    paint(viewRef.current, img, CROP_VIEW, transform);
    paint(previewRef.current, img, PREVIEW, transform);
  }, [img, transform]);

  useImperativeHandle(
    ref,
    () => ({
      toBlob: () =>
        new Promise<Blob>((resolve, reject) => {
          if (!img) {
            reject(new Error("The image has not loaded."));
            return;
          }
          const canvas = document.createElement("canvas");
          canvas.width = CROP_OUTPUT;
          canvas.height = CROP_OUTPUT;
          paint(canvas, img, CROP_OUTPUT, transform);
          canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The crop could not be encoded."))), "image/png");
        }),
    }),
    [img, transform],
  );

  const setZoom = (zoom: number) => {
    if (img) setTransform((previous) => clamp(img, { ...previous, zoom }));
  };

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerX: event.clientX, pointerY: event.clientY, x: transform.x, y: transform.y };
  };

  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const start = drag.current;
    if (!start || !img) return;
    setTransform((previous) =>
      clamp(img, {
        ...previous,
        x: start.x + event.clientX - start.pointerX,
        y: start.y + event.clientY - start.pointerY,
      }),
    );
  };

  const endDrag = () => {
    drag.current = null;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
    const step = event.shiftKey ? NUDGE * 4 : NUDGE;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (!move || !img) return;
    event.preventDefault();
    setTransform((previous) => clamp(img, { ...previous, x: previous.x + move[0], y: previous.y + move[1] }));
  };

  if (failed) {
    return <Text type="danger">{t("This image could not be read. Choose another file.")}</Text>;
  }

  return (
    <Space direction="vertical" size={12} style={{ width: "100%" }}>
      <canvas
        ref={viewRef}
        width={CROP_VIEW}
        height={CROP_VIEW}
        tabIndex={0}
        role="img"
        aria-label={t("Avatar crop. Drag the picture or use the arrow keys to position it.")}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
        style={{
          width: CROP_VIEW,
          height: CROP_VIEW,
          maxWidth: "100%",
          borderRadius: token.borderRadiusLG,
          border: `1px solid ${token.colorBorderSecondary}`,
          background: token.colorFillTertiary,
          cursor: img ? "grab" : "progress",
          touchAction: "none",
          outlineColor: token.colorPrimary,
        }}
      />

      <Space align="center" wrap size={12}>
        <Text>{t("Zoom")}</Text>
        <Slider
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={transform.zoom}
          onChange={setZoom}
          disabled={!img}
          tooltip={{ open: false }}
          style={{ width: 180 }}
        />
      </Space>

      <Space align="center" size={12}>
        <canvas
          ref={previewRef}
          width={PREVIEW}
          height={PREVIEW}
          aria-hidden
          style={{
            width: PREVIEW,
            height: PREVIEW,
            borderRadius: "50%",
            border: `1px solid ${token.colorBorderSecondary}`,
            background: token.colorFillTertiary,
          }}
        />
        <Text type="secondary">{t("Preview as a round avatar")}</Text>
      </Space>
    </Space>
  );
});
