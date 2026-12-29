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
    label: "Gading Hangat",
    description: "Rekomendasi utama — kulit cerah alami, serasi dengan tema gading",
    values: {
      brightness: 103,
      contrast: 98,
      saturate: 94,
      sepia: 10,
      grayscale: 0,
      vignette: 10,
    },
  },
  {
    id: "soft-film",
    label: "Fine Art Cerah",
    description: "Terang & lembut, ideal untuk kebaya/gaun putih dan foto outdoor",
    values: {
      brightness: 106,
      contrast: 93,
      saturate: 92,
      sepia: 6,
      grayscale: 0,
      vignette: 6,
    },
  },
  {
    id: "golden-hour",
    label: "Golden Hour",
    description: "Hangat keemasan alami untuk prewedding sore / taman",
    values: {
      brightness: 104,
      contrast: 101,
      saturate: 104,
      sepia: 16,
      grayscale: 0,
      vignette: 14,
    },
  },
  {
    id: "royal-warm",
    label: "Adat Elegan",
    description: "Kontras lembut & warna kain kaya, cocok untuk busana adat Jawa/batik",
    values: {
      brightness: 100,
      contrast: 105,
      saturate: 96,
      sepia: 12,
      grayscale: 0,
      vignette: 18,
    },
  },
  {
    id: "sage-matte",
    label: "Matte Teduh",
    description: "Saturasi kalem serasi dengan aksen hijau zaitun",
    values: {
      brightness: 101,
      contrast: 95,
      saturate: 84,
      sepia: 7,
      grayscale: 0,
      vignette: 14,
    },
  },
  {
    id: "vintage-sepia",
    label: "Sepia Klasik",
    description: "Nuansa klasik hangat penuh nostalgia",
    values: {
      brightness: 101,
      contrast: 96,
      saturate: 84,
      sepia: 26,
      grayscale: 0,
      vignette: 18,
    },
  },
  {
    id: "classic-bw",
    label: "Hitam Putih",
    description: "Monokrom elegan & abadi untuk potret candid/close-up",
    values: {
      brightness: 103,
      contrast: 108,
      saturate: 0,
      sepia: 0,
      grayscale: 100,
      vignette: 16,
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
