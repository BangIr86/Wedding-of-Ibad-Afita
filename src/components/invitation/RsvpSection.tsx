"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Loader2, Send, Users } from "lucide-react";
import type { WeddingConfig } from "@/config/wedding";
import {
  ATTENDANCE_OPTIONS,
  computeRsvpSummary,
  type AttendanceStatus,
  type RsvpEntry,
} from "@/lib/validation";

interface RsvpSectionProps {
  config: WeddingConfig;
  defaultGuestName: string;
}

function formatWishDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Baru saja";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    return "Baru saja";
  }
}

function attendanceBadgeStyle(status: AttendanceStatus): string {
  switch (status) {
    case "Hadir":
      return "bg-accent-soft text-accent border-accent/20";
    case "Masih Ragu":
      return "bg-surface text-ink border-border";
    case "Tidak Hadir":
      return "bg-bg text-muted border-border";
  }
}

export function RsvpSection({ config, defaultGuestName }: RsvpSectionProps) {
  const [entries, setEntries] = useState<RsvpEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [name, setName] = useState(defaultGuestName);
  const [attendance, setAttendance] = useState<AttendanceStatus>("Hadir");
  const [guests, setGuests] = useState<number>(1);
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadWishes() {
      setLoading(true);
      setFetchError(null);
      try {
        const res = await fetch("/api/rsvp", { cache: "no-store" });
        const data = (await res.json()) as {
          ok?: boolean;
          entries?: RsvpEntry[];
          error?: string;
        };
        if (!res.ok || data.ok === false) {
          throw new Error(data.error || "Gagal memuat ucapan.");
        }
        if (active) {
          setEntries(Array.isArray(data.entries) ? data.entries : []);
        }
      } catch (err) {
        if (active) {
          setFetchError(
            err instanceof Error
              ? err.message
              : "Tidak dapat memuat daftar ucapan saat ini."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadWishes();
    return () => {
      active = false;
    };
  }, []);

  const summary = useMemo(() => computeRsvpSummary(entries), [entries]);
  const isNotAttending = attendance === "Tidak Hadir";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLockRef.current || submitting) return;

    const trimmedName = name.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setSubmitError("Nama minimal 2 karakter.");
      return;
    }
    if (trimmedMessage.length < 3) {
      setSubmitError("Tuliskan ucapan atau doa minimal 3 karakter.");
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    const effectiveGuests = isNotAttending ? 0 : guests;
    const optimisticId = `optimistic-${Date.now()}`;
    const optimisticEntry: RsvpEntry = {
      id: optimisticId,
      name: trimmedName,
      attendance,
      guests: effectiveGuests,
      message: trimmedMessage,
      createdAt: new Date().toISOString(),
    };

    setEntries((prev) => [optimisticEntry, ...prev]);

    try {
      const res = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          attendance,
          guests: effectiveGuests,
          message: trimmedMessage,
          website: honeypot,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        entry?: RsvpEntry;
        error?: string;
      };

      if (!res.ok || data.ok === false) {
        throw new Error(data.error || "Gagal mengirim konfirmasi kehadiran.");
      }

      if (data.entry) {
        setEntries((prev) =>
          prev.map((item) => (item.id === optimisticId ? data.entry! : item))
        );
      }

      setMessage("");
      setSubmitSuccess(
        "Terima kasih! Konfirmasi kehadiran dan doa restu Anda telah tercatat."
      );
    } catch (err) {
      setEntries((prev) => prev.filter((item) => item.id !== optimisticId));
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Terjadi kendala saat mengirim data. Silakan coba lagi."
      );
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  }

  return (
    <section id="rsvp" className="scroll-mt-20 py-16 sm:py-24 lg:py-28">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs uppercase tracking-[0.28em] text-accent">
            {config.rsvp.eyebrow}
          </p>
          <h2 className="mt-3 font-serif text-3xl font-normal text-ink sm:text-4xl lg:text-5xl">
            {config.rsvp.heading}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
            {config.rsvp.intro}
          </p>
        </div>

        <div className="mx-auto mt-8 grid max-w-xl grid-cols-3 gap-2.5 sm:gap-4">
          <div className="rounded-xl border border-border bg-paper px-3 py-3 text-center">
            <p className="font-serif text-2xl text-ink sm:text-3xl">
              {loading ? "–" : summary.totalEntries}
            </p>
            <p className="mt-0.5 text-[11px] uppercase tracking-wider text-muted">
              Ucapan
            </p>
          </div>
          <div className="rounded-xl border border-border bg-paper px-3 py-3 text-center">
            <p className="font-serif text-2xl text-accent sm:text-3xl">
              {loading ? "–" : summary.attendingCount}
            </p>
            <p className="mt-0.5 text-[11px] uppercase tracking-wider text-muted">
              Hadir
            </p>
          </div>
          <div className="rounded-xl border border-border bg-paper px-3 py-3 text-center">
            <p className="font-serif text-2xl text-ink sm:text-3xl">
              {loading ? "–" : summary.totalGuests}
            </p>
            <p className="mt-0.5 text-[11px] uppercase tracking-wider text-muted">
              Tamu
            </p>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:mt-14 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-2xl border border-border bg-paper p-5 sm:p-7"
            >
              <h3 className="font-serif text-2xl font-normal text-ink">
                Kirim Konfirmasi &amp; Doa
              </h3>
              <p className="mt-1 text-xs text-muted">
                Seluruh kolom wajib diisi agar kami dapat mencatat kehadiran Anda.
              </p>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
              >
                <label htmlFor="rsvp-website">Website</label>
                <input
                  id="rsvp-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="rsvp-name"
                    className="block text-xs font-medium uppercase tracking-wider text-muted"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    id="rsvp-name"
                    name="name"
                    type="text"
                    required
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium uppercase tracking-wider text-muted">
                    Status Kehadiran
                  </span>
                  <div
                    role="radiogroup"
                    aria-label="Status Kehadiran"
                    className="mt-1.5 grid grid-cols-3 gap-2"
                  >
                    {ATTENDANCE_OPTIONS.map((option) => {
                      const active = attendance === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setAttendance(option)}
                          className={`min-h-[44px] cursor-pointer rounded-xl border px-2 py-2 text-xs font-medium transition-colors sm:text-sm ${
                            active
                              ? "border-accent bg-accent text-bg"
                              : "border-border bg-bg text-ink hover:border-accent/60"
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="rsvp-guests"
                    className="block text-xs font-medium uppercase tracking-wider text-muted"
                  >
                    Jumlah Tamu
                  </label>
                  <select
                    id="rsvp-guests"
                    name="guests"
                    disabled={isNotAttending}
                    value={isNotAttending ? 0 : guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted"
                  >
                    {isNotAttending ? (
                      <option value={0}>0 Orang (Tidak Hadir)</option>
                    ) : (
                      Array.from(
                        { length: config.rsvp.maxGuests },
                        (_, idx) => idx + 1
                      ).map((num) => (
                        <option key={num} value={num}>
                          {num} Orang
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="rsvp-message"
                    className="block text-xs font-medium uppercase tracking-wider text-muted"
                  >
                    Ucapan &amp; Doa Restu
                  </label>
                  <textarea
                    id="rsvp-message"
                    name="message"
                    required
                    rows={4}
                    maxLength={500}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={`Tuliskan doa dan ucapan hangat untuk ${config.site.coupleShortName}...`}
                    className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-3 text-sm leading-relaxed text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
                  />
                  <p className="mt-1 text-right text-[11px] text-muted">
                    {message.length}/500
                  </p>
                </div>

                {submitError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
                  >
                    {submitError}
                  </p>
                )}

                {submitSuccess && (
                  <p
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-accent/25 bg-accent-soft px-3.5 py-2.5 text-xs text-accent"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{submitSuccess}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-medium text-bg transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-65"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Mengirim...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>Kirim Konfirmasi</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-7">
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-serif text-2xl font-normal text-ink">
                Buku Tamu &amp; Doa
              </h3>
              <span className="text-xs text-muted">
                {loading ? "Memuat..." : `${entries.length} ucapan`}
              </span>
            </div>

            {loading ? (
              <div className="space-y-3" aria-label="Memuat daftar ucapan">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="animate-pulse rounded-2xl border border-border bg-paper p-5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="h-4 w-36 rounded bg-surface" />
                      <div className="h-5 w-20 rounded-full bg-surface" />
                    </div>
                    <div className="mt-3 space-y-2">
                      <div className="h-3 w-full rounded bg-surface" />
                      <div className="h-3 w-4/5 rounded bg-surface" />
                    </div>
                  </div>
                ))}
              </div>
            ) : fetchError ? (
              <div className="rounded-2xl border border-border bg-paper p-6 text-center text-sm text-muted">
                <p>{fetchError}</p>
              </div>
            ) : entries.length === 0 ? (
              <div className="rounded-2xl border border-border bg-paper p-8 text-center text-sm text-muted">
                Jadilah yang pertama menuliskan doa restu untuk{" "}
                {config.site.coupleShortName}.
              </div>
            ) : (
              <ul className="space-y-3.5">
                {entries.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-2xl border border-border bg-paper p-5 transition-colors"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-ink">{entry.name}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {formatWishDate(entry.createdAt)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${attendanceBadgeStyle(entry.attendance)}`}
                        >
                          {entry.attendance}
                        </span>
                        {entry.guests > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-bg px-2.5 py-0.5 text-[11px] text-muted">
                            <Users className="h-3 w-3" aria-hidden="true" />
                            {entry.guests}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink/90">
                      {entry.message}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
