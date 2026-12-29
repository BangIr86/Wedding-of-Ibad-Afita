"use client";

import { useState } from "react";
import Image from "next/image";
import { Eye, RotateCcw, SlidersHorizontal, Sparkles } from "lucide-react";
import { WEDDING_CONFIG, type PhotoFilterConfig } from "@/config/wedding";
import {
  buildPhotoFilterCss,
  getPhotoVignetteStyle,
  PHOTO_FILTER_PRESETS,
} from "@/lib/photo-filter";
import type { EditableWeddingSettings } from "@/lib/settings-validation";

interface PhotoFilterPanelProps {
  settings: EditableWeddingSettings;
  updateSettings: (
    updater: (prev: EditableWeddingSettings) => EditableWeddingSettings
  ) => void;
}

type PreviewTarget = "cover" | "hero" | "groom" | "bride" | "gallery";

export function PhotoFilterPanel({
  settings,
  updateSettings,
}: PhotoFilterPanelProps) {
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget>("hero");
  const [compareOriginal, setCompareOriginal] = useState(false);

  const filter: PhotoFilterConfig =
    settings.photoFilter ?? WEDDING_CONFIG.photoFilter;

  function patchFilter(partial: Partial<PhotoFilterConfig>) {
    updateSettings((prev) => ({
      ...prev,
      photoFilter: {
        ...(prev.photoFilter ?? WEDDING_CONFIG.photoFilter),
        ...partial,
      },
    }));
  }

  function applyPreset(presetId: (typeof PHOTO_FILTER_PRESETS)[number]["id"]) {
    const found = PHOTO_FILTER_PRESETS.find((item) => item.id === presetId);
    if (!found) return;
    patchFilter({
      preset: found.id,
      ...found.values,
    });
  }

  function updateSlider(
    key: "brightness" | "contrast" | "saturate" | "sepia" | "grayscale" | "vignette",
    value: number
  ) {
    patchFilter({
      preset: "custom",
      [key]: value,
    });
  }

  const firstGalleryPhoto =
    settings.gallery?.photos?.[0]?.src || WEDDING_CONFIG.gallery.photos[0]?.src || "";

  const previewSources: Array<{
    id: PreviewTarget;
    label: string;
    src: string;
  }> = [
    { id: "cover", label: "Cover", src: settings.cover.imageSrc },
    { id: "hero", label: "Hero", src: settings.hero.imageSrc },
    { id: "groom", label: settings.couple.groom.nickname, src: settings.couple.groom.photo },
    { id: "bride", label: settings.couple.bride.nickname, src: settings.couple.bride.photo },
    ...(firstGalleryPhoto
      ? [{ id: "gallery" as const, label: "Galeri #1", src: firstGalleryPhoto }]
      : []),
  ];

  const activePreview =
    previewSources.find((p) => p.id === previewTarget) ?? previewSources[0]!;

  const liveFilterCss = compareOriginal ? undefined : buildPhotoFilterCss(filter);
  const liveVignette = compareOriginal
    ? undefined
    : getPhotoVignetteStyle(filter, true);

  const sliders: Array<{
    key: "brightness" | "contrast" | "saturate" | "sepia" | "grayscale" | "vignette";
    label: string;
    min: number;
    max: number;
    unit: string;
  }> = [
    { key: "brightness", label: "Kecerahan", min: 70, max: 130, unit: "%" },
    { key: "contrast", label: "Kontras", min: 70, max: 130, unit: "%" },
    { key: "saturate", label: "Saturasi Warna", min: 0, max: 150, unit: "%" },
    { key: "sepia", label: "Hangat / Sepia", min: 0, max: 100, unit: "%" },
    { key: "grayscale", label: "Hitam Putih", min: 0, max: 100, unit: "%" },
    { key: "vignette", label: "Vignette Tepi", min: 0, max: 60, unit: "%" },
  ];

  const scopes: Array<{
    key: "applyToCover" | "applyToHero" | "applyToCouple" | "applyToGallery";
    label: string;
  }> = [
    { key: "applyToCover", label: "Foto Cover" },
    { key: "applyToHero", label: "Foto Hero" },
    { key: "applyToCouple", label: "Foto Mempelai" },
    { key: "applyToGallery", label: "Galeri Foto" },
  ];

  return (
    <section className="rounded-2xl border border-border bg-paper p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-accent">
            <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-serif text-2xl text-ink">Filter &amp; Tone Foto</h2>
          </div>
          <p className="mt-1 text-xs text-muted">
            Samakan nuansa warna seluruh foto undangan dengan preset editorial
            atau atur slider secara manual.
          </p>
        </div>

        <button
          type="button"
          onClick={() => applyPreset("none")}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-border bg-bg px-4 text-xs font-medium text-muted transition-colors hover:border-accent hover:text-accent"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Filter</span>
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Live Preview */}
        <div className="space-y-3 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {previewSources.map((srcItem) => (
                <button
                  key={srcItem.id}
                  type="button"
                  onClick={() => setPreviewTarget(srcItem.id)}
                  className={`min-h-[34px] cursor-pointer rounded-full border px-3 text-xs transition-colors ${
                    activePreview.id === srcItem.id
                      ? "border-accent bg-accent-soft font-medium text-accent"
                      : "border-border bg-bg text-muted hover:text-ink"
                  }`}
                >
                  {srcItem.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setCompareOriginal((prev) => !prev)}
              className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs transition-colors ${
                compareOriginal
                  ? "border-ink bg-ink text-bg"
                  : "border-border bg-bg text-muted hover:border-accent hover:text-accent"
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{compareOriginal ? "Foto Asli" : "Bandingkan"}</span>
            </button>
          </div>

          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-border bg-surface">
            <Image
              src={activePreview.src}
              alt={`Preview filter ${activePreview.label}`}
              fill
              unoptimized
              sizes="(min-width: 1024px) 360px, 90vw"
              style={liveFilterCss ? { filter: liveFilterCss } : undefined}
              className="object-cover transition-[filter] duration-200"
            />
            {liveVignette && (
              <div
                aria-hidden="true"
                style={liveVignette}
                className="pointer-events-none absolute inset-0"
              />
            )}
            <span className="absolute bottom-3 left-3 rounded-full bg-ink/70 px-3 py-1 text-[11px] text-paper backdrop-blur-xs">
              {compareOriginal
                ? "Tampilan Asli"
                : filter.preset === "custom"
                  ? "Filter: Kustom"
                  : `Preset: ${
                      PHOTO_FILTER_PRESETS.find((p) => p.id === filter.preset)
                        ?.label ?? "Asli"
                    }`}
            </span>
          </div>
        </div>

        {/* Right: Presets, Sliders & Scope */}
        <div className="space-y-6 lg:col-span-7">
          {/* Presets */}
          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted">
              <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>Preset Cepat</span>
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {PHOTO_FILTER_PRESETS.map((preset) => {
                const isActive = filter.preset === preset.id;
                const thumbCss = buildPhotoFilterCss({
                  ...filter,
                  preset: preset.id,
                  ...preset.values,
                });
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={`group flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border p-2 text-left transition-colors ${
                      isActive
                        ? "border-accent bg-accent-soft"
                        : "border-border bg-bg hover:border-accent/60"
                    }`}
                  >
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-border bg-surface">
                      <Image
                        src={activePreview.src}
                        alt={preset.label}
                        fill
                        unoptimized
                        sizes="40px"
                        style={thumbCss ? { filter: thumbCss } : undefined}
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`truncate text-xs font-medium ${
                          isActive ? "text-accent" : "text-ink"
                        }`}
                      >
                        {preset.label}
                      </p>
                      <p className="line-clamp-1 text-[10px] text-muted">
                        {preset.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliders */}
          <div className="rounded-2xl border border-border bg-bg p-4 sm:p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Penyesuaian Manual
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {sliders.map((slider) => (
                <div key={slider.key}>
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor={`filter-${slider.key}`}
                      className="font-medium text-ink"
                    >
                      {slider.label}
                    </label>
                    <span className="font-mono text-muted">
                      {filter[slider.key]}
                      {slider.unit}
                    </span>
                  </div>
                  <input
                    id={`filter-${slider.key}`}
                    type="range"
                    min={slider.min}
                    max={slider.max}
                    step={1}
                    value={filter[slider.key]}
                    onChange={(e) =>
                      updateSlider(slider.key, Number(e.target.value))
                    }
                    className="mt-2 h-2 w-full cursor-pointer accent-[#5C6450]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Apply Scope */}
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Terapkan Filter ke Bagian
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {scopes.map((scope) => {
                const checked = filter[scope.key];
                return (
                  <button
                    key={scope.key}
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    onClick={() => patchFilter({ [scope.key]: !checked })}
                    className={`min-h-[40px] cursor-pointer rounded-full border px-4 text-xs font-medium transition-colors ${
                      checked
                        ? "border-accent bg-accent text-bg"
                        : "border-border bg-bg text-muted hover:border-accent/60 hover:text-ink"
                    }`}
                  >
                    {checked ? "✓ " : ""}
                    {scope.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-muted">
              Gambar QRIS tidak diberi filter agar kode tetap tajam dan mudah
              dipindai tamu.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
