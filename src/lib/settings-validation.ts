import { z } from "zod";
import { sanitizePlainText } from "@/lib/validation";

const cleanString = (max: number, min = 0) =>
  z
    .string()
    .transform((v) => sanitizePlainText(v, max))
    .pipe(z.string().min(min).max(max));

const safeUrlOrPath = (max = 800) =>
  z
    .string()
    .transform((v) => v.trim().slice(0, max))
    .refine(
      (v) =>
        v === "" ||
        v.startsWith("/") ||
        v.startsWith("https://") ||
        v.startsWith("http://"),
      "Harus berupa path lokal (/images/...) atau URL http(s):// yang valid."
    );

const couplePersonSchema = z.object({
  fullName: cleanString(120, 1),
  nickname: cleanString(40, 1),
  roleLabel: cleanString(60, 1),
  childOrder: cleanString(80, 1),
  parentsText: cleanString(200, 1),
  origin: cleanString(120, 1),
  photo: safeUrlOrPath(800),
  photoAlt: cleanString(160, 0),
  instagramHandle: cleanString(60, 0).optional().default(""),
  instagramUrl: safeUrlOrPath(300).optional().default(""),
});

const weddingEventSchema = z.object({
  id: z.enum(["akad", "resepsi"]),
  title: cleanString(80, 1),
  subtitle: cleanString(120, 0),
  dateLabel: cleanString(100, 1),
  timeLabel: cleanString(60, 1),
  timezoneLabel: cleanString(20, 1),
  startIso: cleanString(40, 10),
  endIso: cleanString(40, 10),
  venueName: cleanString(160, 1),
  address: cleanString(400, 1),
  mapsUrl: safeUrlOrPath(600),
  notes: cleanString(300, 0).optional().default(""),
});

const loveStoryItemSchema = z.object({
  id: cleanString(60, 1),
  period: cleanString(60, 1),
  title: cleanString(120, 1),
  description: cleanString(600, 1),
});

const galleryPhotoSchema = z.object({
  id: cleanString(60, 1),
  src: safeUrlOrPath(800).refine((v) => v.length > 0, "URL foto wajib diisi."),
  alt: cleanString(160, 0),
  caption: cleanString(200, 0),
  width: z.coerce.number().int().min(100).max(6000).default(900),
  height: z.coerce.number().int().min(100).max(6000).default(1200),
});

const bankAccountSchema = z.object({
  id: cleanString(60, 1),
  bankName: cleanString(80, 1),
  accountNumber: cleanString(60, 1),
  accountHolder: cleanString(120, 1),
});

const photoFilterSchema = z.object({
  preset: z.enum([
    "none",
    "warm-editorial",
    "soft-film",
    "golden-hour",
    "royal-warm",
    "sage-matte",
    "vintage-sepia",
    "classic-bw",
    "custom",
  ]),
  brightness: z.coerce.number().min(70).max(130).default(100),
  contrast: z.coerce.number().min(70).max(130).default(100),
  saturate: z.coerce.number().min(0).max(150).default(100),
  sepia: z.coerce.number().min(0).max(100).default(0),
  grayscale: z.coerce.number().min(0).max(100).default(0),
  vignette: z.coerce.number().min(0).max(60).default(0),
  applyToCover: z.boolean().default(true),
  applyToHero: z.boolean().default(true),
  applyToCouple: z.boolean().default(true),
  applyToGallery: z.boolean().default(true),
});

export const editableWeddingSettingsSchema = z.object({
  site: z.object({
    monogram: cleanString(20, 1),
    coupleShortName: cleanString(80, 1),
    title: cleanString(140, 1),
    description: cleanString(400, 1),
    city: cleanString(120, 1),
    audioSrc: safeUrlOrPath(800),
  }),
  date: z.object({
    primaryIso: cleanString(40, 10),
    displayDay: cleanString(40, 1),
    displayDate: cleanString(80, 1),
    displayShort: cleanString(40, 1),
    locationShort: cleanString(160, 1),
  }),
  cover: z.object({
    eyebrow: cleanString(80, 1),
    guestPrefix: cleanString(120, 1),
    openButtonLabel: cleanString(60, 1),
    note: cleanString(240, 0),
    imageSrc: safeUrlOrPath(800),
  }),
  hero: z.object({
    eyebrow: cleanString(80, 1),
    summary: cleanString(400, 1),
    imageSrc: safeUrlOrPath(800),
    caption: cleanString(160, 0),
  }),
  quote: z.object({
    text: cleanString(500, 1),
    source: cleanString(120, 0),
  }),
  couple: z.object({
    heading: cleanString(100, 1),
    intro: cleanString(400, 1),
    groom: couplePersonSchema,
    bride: couplePersonSchema,
  }),
  events: z.object({
    heading: cleanString(100, 1),
    intro: cleanString(400, 1),
    defaultSide: z.enum(["bride", "groom"]).optional().default("bride"),
    showAkadForBride: z.boolean().optional().default(true),
    showAkadForGroom: z.boolean().optional().default(true),
    items: z.array(weddingEventSchema).min(1).max(4),
    groomReception: weddingEventSchema.optional(),
  }),
  story: z.object({
    heading: cleanString(100, 1),
    intro: cleanString(400, 1),
    items: z.array(loveStoryItemSchema).max(12),
  }),
  gallery: z
    .object({
      heading: cleanString(100, 1),
      intro: cleanString(400, 1),
      photos: z.array(galleryPhotoSchema).max(24),
    })
    .optional(),
  photoFilter: photoFilterSchema.optional(),
  gift: z.object({
    heading: cleanString(100, 1),
    description: cleanString(400, 1),
    accounts: z.array(bankAccountSchema).max(6),
    qris: z.object({
      label: cleanString(80, 1),
      merchantName: cleanString(120, 1),
      imageSrc: safeUrlOrPath(800),
      note: cleanString(240, 0),
    }),
    physicalAddress: z.object({
      recipient: cleanString(140, 1),
      phone: cleanString(40, 0),
      address: cleanString(400, 1),
      note: cleanString(240, 0),
    }),
  }),
  footer: z.object({
    closingText: cleanString(400, 1),
    signaturePrefix: cleanString(100, 1),
    familiesNote: cleanString(240, 1),
  }),
});

export type EditableWeddingSettings = z.infer<
  typeof editableWeddingSettingsSchema
>;
