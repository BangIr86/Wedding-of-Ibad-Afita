"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Crop,
  Loader2,
  RotateCw,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

export type AspectPresetId = "4:5" | "3:4" | "1:1" | "6:5" | "16:9";

export const ASPECT_PRESETS: Array<{
  id: AspectPresetId;
  label: string;
  ratio: number;
}> = [
  { id: "4:5", label: "4:5 Potret", ratio: 4 / 5 },
  { id: "3:4", label: "3:4 Galeri", ratio: 3 / 4 },
  { id: "1:1", label: "1:1 Kotak", ratio: 1 },
  { id: "6:5", label: "6:5 Hero", ratio: 6 / 5 },
  { id: "16:9", label: "16:9 Lebar", ratio: 16 / 9 },
];

interface ImageCropModalProps {
  sourceUrl: string;
  sourceFileName: string;
  defaultAspect?: AspectPresetId;
  allowSkipCrop?: boolean;
  onCancel: () => void;
  onSkipCrop?: () => void;
  onConfirm: (croppedFile: File) => void;
}

const MAX_OUTPUT_EDGE = 1600;

function getClampedOffset(
  offsetX: number,
  offsetY: number,
  frameW: number,
  frameH: number,
  renderedW: number,
  renderedH: number
): { x: number; y: number } {
  const maxX = Math.max(0, (renderedW - frameW) / 2);
  const maxY = Math.max(0, (renderedH - frameH) / 2);
  return {
    x: Math.max(-maxX, Math.min(maxX, offsetX)),
    y: Math.max(-maxY, Math.min(maxY, offsetY)),
  };
}

export function ImageCropModal({
  sourceUrl,
  sourceFileName,
  defaultAspect = "4:5",
  allowSkipCrop = false,
  onCancel,
  onSkipCrop,
  onConfirm,
}: ImageCropModalProps) {
  const [aspectId, setAspectId] = useState<AspectPresetId>(defaultAspect);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(
    null
  );
  const [frameSize, setFrameSize] = useState<{ w: number; h: number }>({
    w: 320,
    h: 400,
  });
  const [loadError, setLoadError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const frameRef = useRef<HTMLDivElement | null>(null);
  const imageObjRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const aspectRatio =
    ASPECT_PRESETS.find((p) => p.id === aspectId)?.ratio ?? 4 / 5;

  // Load image into HTMLImageElement (with crossOrigin for Supabase Storage re-cropping)
  useEffect(() => {
    let active = true;
    const img = new window.Image();
    if (!sourceUrl.startsWith("blob:") && !sourceUrl.startsWith("data:")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => {
      if (!active) return;
      imageObjRef.current = img;
      setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
      setLoadError(null);
    };
    img.onerror = () => {
      if (!active) return;
      setLoadError(
        "Gagal memuat gambar untuk di-crop. Pastikan gambar valid atau unggah file baru."
      );
    };
    img.src = sourceUrl;

    return () => {
      active = false;
    };
  }, [sourceUrl]);

  // Measure crop frame box responsively
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setFrameSize({ w: rect.width, h: rect.height });
      }
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [aspectId]);

  // Close on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !exporting) {
        onCancel();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onCancel, exporting]);

  // Effective oriented dimensions after rotation
  const isRotatedQuarter = rotation === 90 || rotation === 270;
  const orientedW = naturalSize
    ? isRotatedQuarter
      ? naturalSize.h
      : naturalSize.w
    : 1;
  const orientedH = naturalSize
    ? isRotatedQuarter
      ? naturalSize.w
      : naturalSize.h
    : 1;

  // Base cover scale so image always fills crop frame at zoom = 1
  const baseScale = naturalSize
    ? Math.max(frameSize.w / orientedW, frameSize.h / orientedH)
    : 1;
  const displayScale = baseScale * zoom;
  const renderedOrientedW = orientedW * displayScale;
  const renderedOrientedH = orientedH * displayScale;

  const clampedOffset = getClampedOffset(
    offset.x,
    offset.y,
    frameSize.w,
    frameSize.h,
    renderedOrientedW,
    renderedOrientedH
  );

  const handleZoomChange = useCallback(
    (nextZoom: number) => {
      const clampedZoom = Math.max(1, Math.min(3, Number(nextZoom.toFixed(2))));
      setZoom(clampedZoom);
      const nextScale = baseScale * clampedZoom;
      setOffset((prev) =>
        getClampedOffset(
          prev.x,
          prev.y,
          frameSize.w,
          frameSize.h,
          orientedW * nextScale,
          orientedH * nextScale
        )
      );
    },
    [baseScale, frameSize.h, frameSize.w, orientedH, orientedW]
  );

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!naturalSize) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: clampedOffset.x,
      originY: clampedOffset.y,
    };
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    setOffset(
      getClampedOffset(
        drag.originX + dx,
        drag.originY + dy,
        frameSize.w,
        frameSize.h,
        renderedOrientedW,
        renderedOrientedH
      )
    );
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
    }
  }

  function handleRotate() {
    setRotation((prev) => (((prev + 90) % 360) as 0 | 90 | 180 | 270));
    setOffset({ x: 0, y: 0 });
  }

  function handleReset() {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  }

  async function handleConfirmCrop() {
    const img = imageObjRef.current;
    if (!img || !naturalSize || exporting) return;

    setExporting(true);
    setLoadError(null);

    try {
      // Calculate crisp output pixel dimensions matching selected aspect ratio
      const desiredW = Math.round(frameSize.w / displayScale);
      const desiredH = Math.round(frameSize.h / displayScale);
      const maxDim = Math.max(desiredW, desiredH);
      const capFactor = maxDim > MAX_OUTPUT_EDGE ? MAX_OUTPUT_EDGE / maxDim : 1;

      const outW = Math.max(200, Math.round(desiredW * capFactor));
      const outH = Math.max(200, Math.round(desiredH * capFactor));

      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Canvas tidak tersedia di browser ini.");
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      // Map screen frame coordinates directly to output canvas coordinates
      const ratioToCanvas = outW / frameSize.w;
      ctx.translate(
        outW / 2 + clampedOffset.x * ratioToCanvas,
        outH / 2 + clampedOffset.y * ratioToCanvas
      );
      ctx.rotate((rotation * Math.PI) / 180);

      const drawW = naturalSize.w * displayScale * ratioToCanvas;
      const drawH = naturalSize.h * displayScale * ratioToCanvas;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(
          (b) => {
            if (b) {
              resolve(b);
            } else {
              canvas.toBlob((fallback) => resolve(fallback), "image/jpeg", 0.9);
            }
          },
          "image/webp",
          0.9
        );
      });

      if (!blob) {
        throw new Error("Gagal mengekspor hasil crop foto.");
      }

      const ext = blob.type === "image/webp" ? "webp" : "jpg";
      const cleanBase =
        sourceFileName
          .replace(/\.[^.]+$/, "")
          .replace(/[^a-zA-Z0-9-_]+/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 60) || "photo";

      const croppedFile = new File([blob], `${cleanBase}-crop.${ext}`, {
        type: blob.type || "image/jpeg",
        lastModified: Date.now(),
      });

      onConfirm(croppedFile);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Gagal memproses crop foto."
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Crop Foto"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-3 backdrop-blur-xs sm:p-6"
    >
      <div className="flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-bg shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border bg-paper px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Crop className="h-4 w-4 text-accent" aria-hidden="true" />
            <h3 className="font-serif text-xl text-ink">Crop &amp; Atur Foto</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={exporting}
            aria-label="Tutup crop foto"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border bg-bg text-muted hover:border-accent hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {/* Aspect Ratio Selector */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {ASPECT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setAspectId(preset.id);
                  setOffset({ x: 0, y: 0 });
                }}
                className={`min-h-[36px] cursor-pointer rounded-full border px-3 text-xs font-medium transition-colors ${
                  aspectId === preset.id
                    ? "border-accent bg-accent text-bg"
                    : "border-border bg-paper text-muted hover:border-accent/60 hover:text-ink"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Interactive Crop Stage */}
          <div className="flex items-center justify-center rounded-2xl border border-border bg-surface/80 p-4 sm:p-5">
            <div
              ref={frameRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={(e) => {
                e.preventDefault();
                const delta = e.deltaY < 0 ? 0.12 : -0.12;
                handleZoomChange(zoom + delta);
              }}
              style={{
                aspectRatio: `${aspectRatio}`,
                width:
                  aspectRatio >= 1
                    ? "min(100%, 420px)"
                    : `min(100%, ${Math.round(340 * aspectRatio)}px)`,
                maxHeight: "48dvh",
              }}
              className="relative cursor-grab touch-none overflow-hidden rounded-xl border-2 border-accent bg-ink/10 select-none active:cursor-grabbing"
            >
              {naturalSize ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={sourceUrl}
                  alt="Area crop foto"
                  draggable={false}
                  style={{
                    width: `${naturalSize.w * displayScale}px`,
                    height: `${naturalSize.h * displayScale}px`,
                    maxWidth: "none",
                    transform: `translate(-50%, -50%) translate(${clampedOffset.x}px, ${clampedOffset.y}px) rotate(${rotation}deg)`,
                  }}
                  className="pointer-events-none absolute top-1/2 left-1/2"
                />
              ) : !loadError ? (
                <div className="flex h-full w-full items-center justify-center text-xs text-muted">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent" />
                  Memuat foto...
                </div>
              ) : null}

              {/* Subtle Rule of Thirds Grid */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
              >
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div key={idx} className="border border-white/20" />
                ))}
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-muted">
            Geser foto untuk memposisikan wajah, lalu atur zoom atau putar bila
            perlu.
          </p>

          {/* Zoom & Rotate Controls */}
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-paper p-3.5 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-2.5">
              <button
                type="button"
                aria-label="Perkecil zoom"
                onClick={() => handleZoomChange(zoom - 0.15)}
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-bg text-ink hover:border-accent"
              >
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </button>

              <input
                type="range"
                aria-label="Zoom foto"
                min={1}
                max={3}
                step={0.02}
                value={zoom}
                onChange={(e) => handleZoomChange(Number(e.target.value))}
                className="h-2 flex-1 cursor-pointer accent-[#5C6450]"
              />

              <button
                type="button"
                aria-label="Perbesar zoom"
                onClick={() => handleZoomChange(zoom + 0.15)}
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-bg text-ink hover:border-accent"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>

              <span className="w-11 text-right font-mono text-xs text-muted">
                {zoom.toFixed(1)}×
              </span>
            </div>

            <div className="flex items-center justify-center gap-2 sm:border-l sm:border-border sm:pl-3">
              <button
                type="button"
                onClick={handleRotate}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-border bg-bg px-3.5 text-xs font-medium text-ink hover:border-accent hover:text-accent"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Putar 90°</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-border bg-bg px-3.5 text-xs font-medium text-muted hover:border-accent hover:text-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {loadError && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
            >
              {loadError}
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-paper px-5 py-3.5">
          <div>
            {allowSkipCrop && onSkipCrop && (
              <button
                type="button"
                onClick={onSkipCrop}
                disabled={exporting}
                className="min-h-[44px] cursor-pointer rounded-full border border-border bg-bg px-4 text-xs font-medium text-muted hover:border-accent hover:text-ink"
              >
                Upload Tanpa Crop
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={exporting}
              className="min-h-[44px] cursor-pointer rounded-full border border-border bg-bg px-5 text-xs font-medium text-ink hover:border-accent"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmCrop}
              disabled={exporting || !naturalSize}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-accent px-6 text-xs font-medium text-bg transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              {exporting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Gunakan Hasil Crop</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
