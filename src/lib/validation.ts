import { z } from "zod";
import { WEDDING_CONFIG } from "@/config/wedding";

export const ATTENDANCE_OPTIONS = [
  "Hadir",
  "Masih Ragu",
  "Tidak Hadir",
] as const;

export type AttendanceStatus = (typeof ATTENDANCE_OPTIONS)[number];

export interface RsvpEntry {
  id: string;
  name: string;
  attendance: AttendanceStatus;
  guests: number;
  message: string;
  createdAt: string;
}

export interface RsvpSummary {
  totalEntries: number;
  attendingCount: number;
  maybeCount: number;
  declinedCount: number;
  totalGuests: number;
}

/**
 * Strip HTML tags, control chars, and collapse excess whitespace.
 */
export function sanitizePlainText(input: string, maxLength = 500): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, maxLength);
}

/**
 * Prevent spreadsheet formula injection (=, +, -, @, tab, CR at start of cell).
 */
export function neutralizeFormulaInjection(input: string): string {
  const trimmed = input.trim();
  if (/^[=+\-@\t\r]/.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

/**
 * Sanitize ?to= query param safely against XSS and malformed strings.
 */
export function sanitizeGuestName(raw: string | string[] | undefined): string {
  const fallback = WEDDING_CONFIG.site.defaultGuestName;
  if (!raw) return fallback;

  const value = Array.isArray(raw) ? raw[0] ?? "" : raw;
  const cleaned = value
    .replace(/\+/g, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/[<>"'`{}|\\^]/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

  return cleaned.length > 0 ? cleaned : fallback;
}

export const rsvpInputSchema = z
  .object({
    name: z
      .string()
      .transform((val) => sanitizePlainText(val, 80))
      .pipe(
        z
          .string()
          .min(2, "Nama minimal 2 karakter.")
          .max(80, "Nama maksimal 80 karakter.")
      ),
    attendance: z.enum(ATTENDANCE_OPTIONS, {
      errorMap: () => ({ message: "Pilih status kehadiran yang valid." }),
    }),
    guests: z.coerce
      .number()
      .int("Jumlah tamu harus berupa angka bulat.")
      .min(0, "Jumlah tamu minimal 0.")
      .max(
        WEDDING_CONFIG.rsvp.maxGuests,
        `Maksimal ${WEDDING_CONFIG.rsvp.maxGuests} tamu per konfirmasi.`
      ),
    message: z
      .string()
      .transform((val) => sanitizePlainText(val, 500))
      .pipe(
        z
          .string()
          .min(3, "Tuliskan ucapan atau doa minimal 3 karakter.")
          .max(500, "Ucapan maksimal 500 karakter.")
      ),
    // Hidden honeypot field — humans leave this empty
    website: z.string().max(200).optional().default(""),
  })
  .transform((data) => ({
    ...data,
    guests:
      data.attendance === "Tidak Hadir"
        ? 0
        : Math.max(1, Math.min(WEDDING_CONFIG.rsvp.maxGuests, data.guests || 1)),
  }));

export type RsvpInput = z.input<typeof rsvpInputSchema>;
export type RsvpValidated = z.output<typeof rsvpInputSchema>;

export function computeRsvpSummary(entries: RsvpEntry[]): RsvpSummary {
  let attendingCount = 0;
  let maybeCount = 0;
  let declinedCount = 0;
  let totalGuests = 0;

  for (const entry of entries) {
    if (entry.attendance === "Hadir") {
      attendingCount += 1;
      totalGuests += Math.max(0, entry.guests);
    } else if (entry.attendance === "Masih Ragu") {
      maybeCount += 1;
    } else {
      declinedCount += 1;
    }
  }

  return {
    totalEntries: entries.length,
    attendingCount,
    maybeCount,
    declinedCount,
    totalGuests,
  };
}
