import type { CSSProperties } from "react";
import type { PhotoFilterConfig, PhotoFilterPreset } from "@/config/wedding";

export interface PhotoFilterPresetOption {
  id: Exclude<PhotoFilterPreset, "custom">;
  label: string;
  description: string;
  values: {
    brightness: number;
    contrast: number;
    saturate: number;
    sepia: number;
    grayscale: number;
    vignette: number;
  };
}

export const PHOTO_FILTER_PRESETS: PhotoFilterPresetOption[] = [
  {
    id: "none",
    label: "Asli",
    description: "Warna asli tanpa efek tambahan",
    values: {
      brightness: 100,
      contrast: 100,
      saturate: 100,
      sepia: 0,
      grayscale: 0,
      vignette: 0,
    },
  },
  {
    id: "warm-editorial",
    label: "Hangat Editorial",
    description: "Nuansa gading hangat lembut khas majalah pernikahan",
    values: {
      brightness: 102,
      contrast: 98,
      saturate: 92,
      sepia: 14,
      grayscale: 0,
      vignette: 12,
    },
  },
  {
    id: "soft-film",
    label: "Film Lembut",
    description: "Cahaya terang lembut ala foto analog",
    values: {
      brightness: 105,
      contrast: 91,
      saturate: 88,
      sepia: 8,
      grayscale: 0,
      vignette: 8,
    },
  },
  {
    id: "sage-matte",
    label: "Matte Teduh",
    description: "Saturasi kalem serasi dengan palet zaitun",
    values: {
      brightness: 99,
      contrast: 95,
      saturate: 80,
      sepia: 6,
      grayscale: 0,
      vignette: 16,
    },
  },
  {
    id: "vintage-sepia",
    label: "Sepia Klasik",
    description: "Tone klasik hangat bernuansa nostalgia",
    values: {
      brightness: 100,
      contrast: 96,
      saturate: 82,
      sepia: 32,
      grayscale: 0,
      vignette: 20,
    },
  },
  {
    id: "classic-bw",
    label: "Hitam Putih",
    description: "Monokrom elegan dan abadi",
    values: {
      brightness: 102,
      contrast: 108,
      saturate: 0,
      sepia: 0,
      grayscale: 100,
      vignette: 18,
    },
  },
];

export function buildPhotoFilterCss(
  filter: PhotoFilterConfig | undefined
): string | undefined {
  if (!filter) return undefined;

  const parts: string[] = [];
  if (filter.brightness !== 100) parts.push(`brightness(${filter.brightness}%)`);
  if (filter.contrast !== 100) parts.push(`contrast(${filter.contrast}%)`);
  if (filter.saturate !== 100) parts.push(`saturate(${filter.saturate}%)`);
  if (filter.sepia > 0) parts.push(`sepia(${filter.sepia}%)`);
  if (filter.grayscale > 0) parts.push(`grayscale(${filter.grayscale}%)`);

  return parts.length > 0 ? parts.join(" ") : undefined;
}

export function getPhotoImageStyle(
  filter: PhotoFilterConfig | undefined,
  enabled: boolean
): CSSProperties | undefined {
  if (!enabled || !filter) return undefined;
  const cssFilter = buildPhotoFilterCss(filter);
  return cssFilter ? { filter: cssFilter } : undefined;
}

export function getPhotoVignetteStyle(
  filter: PhotoFilterConfig | undefined,
  enabled: boolean
): CSSProperties | undefined {
  if (!enabled || !filter || filter.vignette <= 0) return undefined;
  const opacity = Math.min(0.65, (filter.vignette / 100) * 0.95);
  return {
    background: `radial-gradient(circle at center, transparent 48%, rgba(38, 35, 31, ${opacity.toFixed(2)}) 100%)`,
  };
}
