"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookHeart,
  CalendarClock,
  CheckCircle2,
  Database,
  ExternalLink,
  Gift,
  Heart,
  KeyRound,
  Link2,
  Loader2,
  LogOut,
  MessageSquareHeart,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { WEDDING_CONFIG, type WeddingConfig } from "@/config/wedding";
import { mergeWeddingConfig } from "@/lib/settings-store";
import type { EditableWeddingSettings } from "@/lib/settings-validation";
import {
  ATTENDANCE_OPTIONS,
  computeRsvpSummary,
  type AttendanceStatus,
  type RsvpEntry,
} from "@/lib/validation";
import { GeneratorClient } from "@/components/generator/GeneratorClient";

type AdminTab =
  | "couple"
  | "events"
  | "story"
  | "gift"
  | "rsvp"
  | "generator";

interface AdminClientProps {
  baseSiteUrl: string;
}

const INPUT_CLASS =
  "mt-1.5 min-h-[44px] w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none";

const TEXTAREA_CLASS =
  "mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-3 text-sm leading-relaxed text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none";

const LABEL_CLASS =
  "block text-xs font-medium uppercase tracking-wider text-muted";

function isoToDatetimeLocal(iso: string): string {
  if (!iso) return "";
  const match = iso.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
  return match?.[1] ?? "";
}

function datetimeLocalToWibIso(localValue: string): string {
  if (!localValue) return "";
  return `${localValue}:00+07:00`;
}

function formatIndonesianDateParts(iso: string): {
  displayDay: string;
  displayDate: string;
  displayShort: string;
} | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;

  try {
    const displayDay = new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      timeZone: "Asia/Jakarta",
    }).format(date);

    const displayDate = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }).format(date);

    const parts = new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }).formatToParts(date);

    const day = parts.find((p) => p.type === "day")?.value ?? "01";
    const month = parts.find((p) => p.type === "month")?.value ?? "01";
    const year = parts.find((p) => p.type === "year")?.value ?? "2027";

    return {
      displayDay,
      displayDate,
      displayShort: `${day} . ${month} . ${year}`,
    };
  } catch {
    return null;
  }
}

function formatTimestamp(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return "";
  }
}

export function AdminClient({ baseSiteUrl }: AdminClientProps) {
  const [authStatus, setAuthStatus] = useState<
    "checking" | "unauthenticated" | "unconfigured" | "authenticated"
  >("checking");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [submittingPin, setSubmittingPin] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("couple");

  // Settings state
  const [settings, setSettings] = useState<EditableWeddingSettings | null>(null);
  const [storageMode, setStorageMode] = useState<"supabase" | "mock">("mock");
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // RSVP management state
  const [rsvps, setRsvps] = useState<RsvpEntry[]>([]);
  const [rsvpMode, setRsvpMode] = useState<"supabase" | "sheets" | "mock">("mock");
  const [loadingRsvps, setLoadingRsvps] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [rsvpSearch, setRsvpSearch] = useState("");
  const [rsvpFilter, setRsvpFilter] = useState<"ALL" | AttendanceStatus>("ALL");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    setLoadingSettings(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      const data = (await res.json()) as {
        ok?: boolean;
        settings?: EditableWeddingSettings;
        mode?: "supabase" | "mock";
        updatedAt?: string | null;
        error?: string;
      };
      if (res.status === 401) {
        setAuthStatus("unauthenticated");
        return;
      }
      if (!res.ok || !data.settings) {
        throw new Error(data.error || "Gagal memuat pengaturan.");
      }
      setSettings(data.settings);
      setStorageMode(data.mode ?? "mock");
      setUpdatedAt(data.updatedAt ?? null);
      setIsDirty(false);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat pengaturan.",
      });
    } finally {
      setLoadingSettings(false);
    }
  }, []);

  const loadRsvps = useCallback(async () => {
    setLoadingRsvps(true);
    setRsvpError(null);
    try {
      const res = await fetch("/api/admin/rsvp", { cache: "no-store" });
      const data = (await res.json()) as {
        ok?: boolean;
        entries?: RsvpEntry[];
        mode?: "supabase" | "sheets" | "mock";
        error?: string;
      };
      if (res.status === 401) {
        setAuthStatus("unauthenticated");
        return;
      }
      if (!res.ok || data.ok === false) {
        throw new Error(data.error || "Gagal memuat daftar RSVP.");
      }
      setRsvps(Array.isArray(data.entries) ? data.entries : []);
      setRsvpMode(data.mode ?? "mock");
    } catch (err) {
      setRsvpError(
        err instanceof Error ? err.message : "Gagal memuat daftar RSVP."
      );
    } finally {
      setLoadingRsvps(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const res = await fetch("/api/admin/auth", { cache: "no-store" });
        const data = (await res.json()) as {
          configured?: boolean;
          authenticated?: boolean;
        };
        if (!active) return;

        if (data.configured === false) {
          setAuthStatus("unconfigured");
        } else if (data.authenticated) {
          setAuthStatus("authenticated");
        } else {
          setAuthStatus("unauthenticated");
        }
      } catch {
        if (active) setAuthStatus("unauthenticated");
      }
    }

    checkSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authStatus === "authenticated") {
      void loadSettings();
      void loadRsvps();
    }
  }, [authStatus, loadSettings, loadRsvps]);

  async function handlePinSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingPin) return;

    setSubmittingPin(true);
    setPinError(null);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        configured?: boolean;
        error?: string;
      };

      if (data.configured === false) {
        setAuthStatus("unconfigured");
        setPinError(data.error || "ADMIN_PIN belum dikonfigurasi.");
        return;
      }

      if (!res.ok || data.ok === false) {
        setPinError(data.error || "PIN tidak sesuai.");
        return;
      }

      setPin("");
      setAuthStatus("authenticated");
    } catch {
      setPinError("Gagal menghubungi server autentikasi.");
    } finally {
      setSubmittingPin(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthStatus("unauthenticated");
    setSettings(null);
  }

  function updateSettings(
    updater: (prev: EditableWeddingSettings) => EditableWeddingSettings
  ) {
    setSettings((prev) => {
      if (!prev) return prev;
      return updater(prev);
    });
    setIsDirty(true);
    setFeedback(null);
  }

  async function handleSave() {
    if (!settings || saving) return;

    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        settings?: EditableWeddingSettings;
        mode?: "supabase" | "mock";
        updatedAt?: string | null;
        error?: string;
      };

      if (res.status === 401) {
        setAuthStatus("unauthenticated");
        return;
      }

      if (!res.ok || data.ok === false) {
        throw new Error(data.error || "Gagal menyimpan perubahan.");
      }

      if (data.settings) setSettings(data.settings);
      if (data.mode) setStorageMode(data.mode);
      setUpdatedAt(data.updatedAt ?? new Date().toISOString());
      setIsDirty(false);
      setFeedback({
        type: "success",
        text:
          data.mode === "supabase"
            ? "Perubahan berhasil disimpan ke Supabase dan langsung aktif di undangan."
            : "Perubahan disimpan di memori lokal (Mode Mock). Hubungkan SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY agar tersimpan permanen di Vercel.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan perubahan.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleResetDefault() {
    if (resetting) return;
    setResetting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/settings", { method: "DELETE" });
      const data = (await res.json()) as {
        ok?: boolean;
        settings?: EditableWeddingSettings;
        mode?: "supabase" | "mock";
        updatedAt?: string | null;
        error?: string;
      };
      if (!res.ok || data.ok === false) {
        throw new Error(data.error || "Gagal mereset pengaturan.");
      }
      if (data.settings) setSettings(data.settings);
      setUpdatedAt(data.updatedAt ?? new Date().toISOString());
      setIsDirty(false);
      setConfirmReset(false);
      setFeedback({
        type: "success",
        text: "Pengaturan dikembalikan ke bawaan awal (wedding.ts).",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal mereset pengaturan.",
      });
    } finally {
      setResetting(false);
    }
  }

  async function handleDeleteRsvp(id: string) {
    if (deletingId) return;
    setDeletingId(id);
    setRsvpError(null);

    try {
      const res = await fetch(
        `/api/admin/rsvp?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || data.ok === false) {
        throw new Error(data.error || "Gagal menghapus ucapan.");
      }
      setRsvps((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setRsvpError(
        err instanceof Error ? err.message : "Gagal menghapus ucapan."
      );
    } finally {
      setDeletingId(null);
    }
  }

  const rsvpSummary = useMemo(() => computeRsvpSummary(rsvps), [rsvps]);

  const filteredRsvps = useMemo(() => {
    const q = rsvpSearch.trim().toLowerCase();
    return rsvps.filter((entry) => {
      if (rsvpFilter !== "ALL" && entry.attendance !== rsvpFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.message.toLowerCase().includes(q)
      );
    });
  }, [rsvps, rsvpFilter, rsvpSearch]);

  const liveMergedConfig: WeddingConfig = useMemo(
    () => (settings ? mergeWeddingConfig(settings) : WEDDING_CONFIG),
    [settings]
  );

  const isSettingsTab =
    activeTab === "couple" ||
    activeTab === "events" ||
    activeTab === "story" ||
    activeTab === "gift";

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof Heart }> = [
    { id: "couple", label: "Mempelai & Umum", icon: Heart },
    { id: "events", label: "Tanggal & Acara", icon: CalendarClock },
    { id: "story", label: "Kisah Cinta", icon: BookHeart },
    { id: "gift", label: "Amplop & Kado", icon: Gift },
    { id: "rsvp", label: `RSVP (${rsvps.length})`, icon: MessageSquareHeart },
    { id: "generator", label: "Link Tamu", icon: Link2 },
  ];

  return (
    <div className="min-h-dvh w-full bg-bg text-ink overflow-x-clip">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8 lg:px-12">
          <div className="flex items-center gap-3">
            <span className="font-serif text-xl tracking-[0.14em] text-accent">
              {liveMergedConfig.site.monogram}
            </span>
            <div>
              <h1 className="font-serif text-lg leading-tight text-ink sm:text-xl">
                Admin Undangan
              </h1>
              {authStatus === "authenticated" && (
                <p className="flex items-center gap-1.5 text-[11px] text-muted">
                  <Database className="h-3 w-3 text-accent" aria-hidden="true" />
                  <span>
                    {storageMode === "supabase"
                      ? "Supabase Terhubung"
                      : "Mode Lokal (Mock)"}
                  </span>
                  {updatedAt && (
                    <span className="hidden sm:inline">
                      · Diperbarui {formatTimestamp(updatedAt)}
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-paper px-4 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Lihat Undangan</span>
            </Link>

            {authStatus === "authenticated" && isSettingsTab && settings && (
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-accent px-5 text-xs font-medium text-bg transition-colors hover:bg-accent-hover disabled:opacity-65"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{saving ? "Menyimpan..." : "Simpan"}</span>
                {isDirty && !saving && (
                  <span
                    className="h-2 w-2 rounded-full bg-paper"
                    title="Ada perubahan belum disimpan"
                  />
                )}
              </button>
            )}

            {authStatus === "authenticated" && (
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Keluar Admin"
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-border bg-paper px-3.5 text-xs font-medium text-muted transition-colors hover:border-accent hover:text-accent"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 py-8 pb-24 sm:px-8 sm:py-10 lg:px-12">
        {/* Checking Session */}
        {authStatus === "checking" && (
          <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-2xl border border-border bg-paper p-10 text-center">
            <Loader2
              className="h-6 w-6 animate-spin text-accent"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm text-muted">Memeriksa sesi admin...</p>
          </div>
        )}

        {/* Unconfigured PIN */}
        {authStatus === "unconfigured" && (
          <div className="mx-auto max-w-lg rounded-2xl border border-border bg-paper p-6 sm:p-8">
            <div className="flex items-center gap-2 text-accent">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-serif text-2xl text-ink">
                PIN Admin Belum Diatur
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Tambahkan{" "}
              <code className="rounded bg-surface px-1.5 py-0.5 text-xs text-ink">
                ADMIN_PIN
              </code>{" "}
              (atau{" "}
              <code className="rounded bg-surface px-1.5 py-0.5 text-xs text-ink">
                GENERATOR_PIN
              </code>
              ) pada file{" "}
              <code className="rounded bg-surface px-1.5 py-0.5 text-xs text-ink">
                .env.local
              </code>{" "}
              atau Vercel Environment Variables, lalu restart server.
            </p>
          </div>
        )}

        {/* Login Form */}
        {authStatus === "unauthenticated" && (
          <form
            onSubmit={handlePinSubmit}
            className="mx-auto max-w-md rounded-2xl border border-border bg-paper p-6 sm:p-8"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>

            <h2 className="mt-4 font-serif text-3xl font-normal text-ink">
              Masuk Panel Admin
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Ubah nama mempelai, orang tua, tanggal, lokasi acara, kisah cinta,
              rekening kado, serta kelola RSVP dan link tamu langsung dari sini.
            </p>

            <div className="mt-6">
              <label htmlFor="admin-pin" className={LABEL_CLASS}>
                PIN Admin
              </label>
              <input
                id="admin-pin"
                type="password"
                inputMode="numeric"
                autoComplete="current-password"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Masukkan PIN..."
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-border bg-bg px-4 py-3 text-base tracking-widest text-ink focus:border-accent focus:outline-none"
              />
            </div>

            {pinError && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
              >
                {pinError}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingPin}
              className="mt-5 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-medium text-bg transition-colors hover:bg-accent-hover disabled:opacity-65"
            >
              {submittingPin ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <span>Masuk Dashboard</span>
              )}
            </button>
          </form>
        )}

        {/* Authenticated Dashboard */}
        {authStatus === "authenticated" && (
          <div className="space-y-6">
            {/* Supabase notice when still in mock mode */}
            {storageMode === "mock" && (
              <div className="rounded-2xl border border-border bg-surface/90 px-4 py-3.5 text-xs leading-relaxed text-muted sm:px-5">
                <strong className="text-ink">Mode Lokal (Mock):</strong>{" "}
                Variabel{" "}
                <code className="rounded bg-bg px-1 py-0.5 text-ink">
                  SUPABASE_URL
                </code>{" "}
                dan{" "}
                <code className="rounded bg-bg px-1 py-0.5 text-ink">
                  SUPABASE_SERVICE_ROLE_KEY
                </code>{" "}
                belum diisi. Perubahan tetap bisa diuji sekarang di memori lokal;
                isi keduanya dan jalankan{" "}
                <code className="rounded bg-bg px-1 py-0.5 text-ink">
                  supabase/schema.sql
                </code>{" "}
                agar tersimpan permanen di Supabase &amp; Vercel.
              </div>
            )}

            {/* Navigation Tabs */}
            <nav
              aria-label="Menu Admin"
              className="flex gap-2 overflow-x-auto pb-1"
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors sm:text-sm ${
                      active
                        ? "border-accent bg-accent text-bg"
                        : "border-border bg-paper text-muted hover:border-accent/60 hover:text-ink"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Feedback Banner */}
            {feedback && (
              <div
                role={feedback.type === "error" ? "alert" : "status"}
                className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs leading-relaxed sm:text-sm ${
                  feedback.type === "success"
                    ? "border-accent/30 bg-accent-soft text-accent"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
              >
                {feedback.type === "success" && (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {loadingSettings && isSettingsTab ? (
              <div className="flex items-center justify-center rounded-2xl border border-border bg-paper p-12 text-sm text-muted">
                <Loader2
                  className="mr-2 h-5 w-5 animate-spin text-accent"
                  aria-hidden="true"
                />
                Memuat pengaturan undangan...
              </div>
            ) : null}

            {/* TAB 1: MEMPELAI & UMUM */}
            {activeTab === "couple" && settings && (
              <div className="space-y-6">
                {/* Identitas Situs */}
                <section className="rounded-2xl border border-border bg-paper p-5 sm:p-7">
                  <h2 className="font-serif text-2xl text-ink">
                    Identitas Undangan &amp; Preview Link
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    Digunakan pada judul browser, sampul, monogram navigasi, dan
                    pratinjau link WhatsApp (Open Graph).
                  </p>

                  <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className={LABEL_CLASS}>Nama Panggilan Pasangan</label>
                      <input
                        type="text"
                        value={settings.site.coupleShortName}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            site: { ...prev.site, coupleShortName: e.target.value },
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Monogram Navbar</label>
                      <input
                        type="text"
                        value={settings.site.monogram}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            site: { ...prev.site, monogram: e.target.value },
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Judul Website (SEO / WA)</label>
                      <input
                        type="text"
                        value={settings.site.title}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            site: { ...prev.site, title: e.target.value },
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Kota Acara / Asal</label>
                      <input
                        type="text"
                        value={settings.site.city}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            site: { ...prev.site, city: e.target.value },
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={LABEL_CLASS}>Deskripsi Singkat (Preview WA)</label>
                      <textarea
                        rows={2}
                        value={settings.site.description}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            site: { ...prev.site, description: e.target.value },
                          }))
                        }
                        className={TEXTAREA_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Path / URL Musik Latar</label>
                      <input
                        type="text"
                        value={settings.site.audioSrc}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            site: { ...prev.site, audioSrc: e.target.value },
                          }))
                        }
                        placeholder="/audio/music.mp3"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Path / URL Foto Cover</label>
                      <input
                        type="text"
                        value={settings.cover.imageSrc}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            cover: { ...prev.cover, imageSrc: e.target.value },
                          }))
                        }
                        placeholder="/images/cover-editorial.svg atau https://..."
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </section>

                {/* Groom & Bride Cards */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {/* Mempelai Pria */}
                  <section className="rounded-2xl border border-border bg-paper p-5 sm:p-7">
                    <h2 className="font-serif text-2xl text-ink">Mempelai Pria</h2>
                    <div className="mt-4 space-y-4">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className={LABEL_CLASS}>Nama Lengkap</label>
                          <input
                            type="text"
                            value={settings.couple.groom.fullName}
                            onChange={(e) =>
                              updateSettings((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  groom: {
                                    ...prev.couple.groom,
                                    fullName: e.target.value,
                                  },
                                },
                              }))
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLASS}>Nama Panggilan</label>
                          <input
                            type="text"
                            value={settings.couple.groom.nickname}
                            onChange={(e) =>
                              updateSettings((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  groom: {
                                    ...prev.couple.groom,
                                    nickname: e.target.value,
                                  },
                                },
                              }))
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className={LABEL_CLASS}>Urutan Anak</label>
                          <input
                            type="text"
                            value={settings.couple.groom.childOrder}
                            onChange={(e) =>
                              updateSettings((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  groom: {
                                    ...prev.couple.groom,
                                    childOrder: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="Putra pertama dari"
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLASS}>Kota Asal</label>
                          <input
                            type="text"
                            value={settings.couple.groom.origin}
                            onChange={(e) =>
                              updateSettings((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  groom: {
                                    ...prev.couple.groom,
                                    origin: e.target.value,
                                  },
                                },
                              }))
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>Nama Kedua Orang Tua</label>
                        <input
                          type="text"
                          value={settings.couple.groom.parentsText}
                          onChange={(e) =>
                            updateSettings((prev) => ({
                              ...prev,
                              couple: {
                                ...prev.couple,
                                groom: {
                                  ...prev.couple.groom,
                                  parentsText: e.target.value,
                                },
                              },
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>Path / URL Foto</label>
                        <input
                          type="text"
                          value={settings.couple.groom.photo}
                          onChange={(e) =>
                            updateSettings((prev) => ({
                              ...prev,
                              couple: {
                                ...prev.couple,
                                groom: {
                                  ...prev.couple.groom,
                                  photo: e.target.value,
                                },
                              },
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className={LABEL_CLASS}>Instagram Handle</label>
                          <input
                            type="text"
                            value={settings.couple.groom.instagramHandle ?? ""}
                            onChange={(e) =>
                              updateSettings((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  groom: {
                                    ...prev.couple.groom,
                                    instagramHandle: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="@username (opsional)"
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLASS}>Instagram URL</label>
                          <input
                            type="url"
                            value={settings.couple.groom.instagramUrl ?? ""}
                            onChange={(e) =>
                              updateSettings((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  groom: {
                                    ...prev.couple.groom,
                                    instagramUrl: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="https://instagram.com/..."
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Mempelai Wanita */}
                  <section className="rounded-2xl border border-border bg-paper p-5 sm:p-7">
                    <h2 className="font-serif text-2xl text-ink">Mempelai Wanita</h2>
                    <div className="mt-4 space-y-4">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className={LABEL_CLASS}>Nama Lengkap</label>
                          <input
                            type="text"
                            value={settings.couple.bride.fullName}
                            onChange={(e) =>
                              updateSettings((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  bride: {
                                    ...prev.couple.bride,
                                    fullName: e.target.value,
                                  },
                                },
                              }))
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLASS}>Nama Panggilan</label>
                          <input
                            type="text"
                            value={settings.couple.bride.nickname}
                            onChange={(e) =>
                              updateSettings((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  bride: {
                                    ...prev.couple.bride,
                                    nickname: e.target.value,
                                  },
                                },
                              }))
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className={LABEL_CLASS}>Urutan Anak</label>
                          <input
                            type="text"
                            value={settings.couple.bride.childOrder}
                            onChange={(e) =>
                              updateSettings((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  bride: {
                                    ...prev.couple.bride,
                                    childOrder: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="Putri kedua dari"
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLASS}>Kota Asal</label>
                          <input
                            type="text"
                            value={settings.couple.bride.origin}
                            onChange={(e) =>
                              updateSettings((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  bride: {
                                    ...prev.couple.bride,
                                    origin: e.target.value,
                                  },
                                },
                              }))
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>Nama Kedua Orang Tua</label>
                        <input
                          type="text"
                          value={settings.couple.bride.parentsText}
                          onChange={(e) =>
                            updateSettings((prev) => ({
                              ...prev,
                              couple: {
                                ...prev.couple,
                                bride: {
                                  ...prev.couple.bride,
                                  parentsText: e.target.value,
                                },
                              },
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>Path / URL Foto</label>
                        <input
                          type="text"
                          value={settings.couple.bride.photo}
                          onChange={(e) =>
                            updateSettings((prev) => ({
                              ...prev,
                              couple: {
                                ...prev.couple,
                                bride: {
                                  ...prev.couple.bride,
                                  photo: e.target.value,
                                },
                              },
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className={LABEL_CLASS}>Instagram Handle</label>
                          <input
                            type="text"
                            value={settings.couple.bride.instagramHandle ?? ""}
                            onChange={(e) =>
                              updateSettings((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  bride: {
                                    ...prev.couple.bride,
                                    instagramHandle: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="@username (opsional)"
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLASS}>Instagram URL</label>
                          <input
                            type="url"
                            value={settings.couple.bride.instagramUrl ?? ""}
                            onChange={(e) =>
                              updateSettings((prev) => ({
                                ...prev,
                                couple: {
                                  ...prev.couple,
                                  bride: {
                                    ...prev.couple.bride,
                                    instagramUrl: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="https://instagram.com/..."
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                    </div>
                  </section>
                </div>

                {/* Hero, Kutipan & Footer */}
                <section className="rounded-2xl border border-border bg-paper p-5 sm:p-7">
                  <h2 className="font-serif text-2xl text-ink">
                    Hero, Kutipan Pembuka &amp; Penutup
                  </h2>

                  <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="md:col-span-2">
                      <label className={LABEL_CLASS}>Ringkasan Hero</label>
                      <textarea
                        rows={2}
                        value={settings.hero.summary}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            hero: { ...prev.hero, summary: e.target.value },
                          }))
                        }
                        className={TEXTAREA_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Path / URL Foto Hero</label>
                      <input
                        type="text"
                        value={settings.hero.imageSrc}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            hero: { ...prev.hero, imageSrc: e.target.value },
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Caption Foto Hero</label>
                      <input
                        type="text"
                        value={settings.hero.caption}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            hero: { ...prev.hero, caption: e.target.value },
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={LABEL_CLASS}>Kutipan / Doa Pembuka</label>
                      <textarea
                        rows={3}
                        value={settings.quote.text}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            quote: { ...prev.quote, text: e.target.value },
                          }))
                        }
                        className={TEXTAREA_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Sumber Kutipan</label>
                      <input
                        type="text"
                        value={settings.quote.source}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            quote: { ...prev.quote, source: e.target.value },
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Catatan Keluarga (Footer)</label>
                      <input
                        type="text"
                        value={settings.footer.familiesNote}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            footer: { ...prev.footer, familiesNote: e.target.value },
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={LABEL_CLASS}>Ucapan Terima Kasih (Footer)</label>
                      <textarea
                        rows={2}
                        value={settings.footer.closingText}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            footer: { ...prev.footer, closingText: e.target.value },
                          }))
                        }
                        className={TEXTAREA_CLASS}
                      />
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* TAB 2: TANGGAL & ACARA */}
            {activeTab === "events" && settings && (
              <div className="space-y-6">
                <section className="rounded-2xl border border-border bg-paper p-5 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-serif text-2xl text-ink">
                        Tanggal Utama &amp; Hitung Mundur
                      </h2>
                      <p className="mt-1 text-xs text-muted">
                        Menentukan timer hitung mundur, teks tanggal di cover,
                        hero, dan Open Graph.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className={LABEL_CLASS}>
                        Tanggal &amp; Jam Utama (WIB)
                      </label>
                      <input
                        type="datetime-local"
                        value={isoToDatetimeLocal(settings.date.primaryIso)}
                        onChange={(e) => {
                          const nextIso = datetimeLocalToWibIso(e.target.value);
                          const formatted = formatIndonesianDateParts(nextIso);
                          updateSettings((prev) => ({
                            ...prev,
                            date: {
                              ...prev.date,
                              primaryIso: nextIso || prev.date.primaryIso,
                              ...(formatted ?? {}),
                            },
                          }));
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Lokasi Singkat</label>
                      <input
                        type="text"
                        value={settings.date.locationShort}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            date: { ...prev.date, locationShort: e.target.value },
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Hari Tampil</label>
                      <input
                        type="text"
                        value={settings.date.displayDay}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            date: { ...prev.date, displayDay: e.target.value },
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Tanggal Tampil</label>
                      <input
                        type="text"
                        value={settings.date.displayDate}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            date: { ...prev.date, displayDate: e.target.value },
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Format Tanggal Singkat</label>
                      <input
                        type="text"
                        value={settings.date.displayShort}
                        onChange={(e) =>
                          updateSettings((prev) => ({
                            ...prev,
                            date: { ...prev.date, displayShort: e.target.value },
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </section>

                {/* Akad & Resepsi Cards */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {settings.events.items.map((eventItem, idx) => (
                    <section
                      key={`${eventItem.id}-${idx}`}
                      className="rounded-2xl border border-border bg-paper p-5 sm:p-7"
                    >
                      <h2 className="font-serif text-2xl text-ink">
                        Acara {idx + 1}: {eventItem.title}
                      </h2>

                      <div className="mt-4 space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label className={LABEL_CLASS}>Nama Acara</label>
                            <input
                              type="text"
                              value={eventItem.title}
                              onChange={(e) =>
                                updateSettings((prev) => {
                                  const items = [...prev.events.items];
                                  items[idx] = { ...eventItem, title: e.target.value };
                                  return {
                                    ...prev,
                                    events: { ...prev.events, items },
                                  };
                                })
                              }
                              className={INPUT_CLASS}
                            />
                          </div>
                          <div>
                            <label className={LABEL_CLASS}>Subjudul</label>
                            <input
                              type="text"
                              value={eventItem.subtitle}
                              onChange={(e) =>
                                updateSettings((prev) => {
                                  const items = [...prev.events.items];
                                  items[idx] = {
                                    ...eventItem,
                                    subtitle: e.target.value,
                                  };
                                  return {
                                    ...prev,
                                    events: { ...prev.events, items },
                                  };
                                })
                              }
                              className={INPUT_CLASS}
                            />
                          </div>
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>Teks Tanggal</label>
                          <input
                            type="text"
                            value={eventItem.dateLabel}
                            onChange={(e) =>
                              updateSettings((prev) => {
                                const items = [...prev.events.items];
                                items[idx] = {
                                  ...eventItem,
                                  dateLabel: e.target.value,
                                };
                                return {
                                  ...prev,
                                  events: { ...prev.events, items },
                                };
                              })
                            }
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className={LABEL_CLASS}>Teks Jam</label>
                            <input
                              type="text"
                              value={eventItem.timeLabel}
                              onChange={(e) =>
                                updateSettings((prev) => {
                                  const items = [...prev.events.items];
                                  items[idx] = {
                                    ...eventItem,
                                    timeLabel: e.target.value,
                                  };
                                  return {
                                    ...prev,
                                    events: { ...prev.events, items },
                                  };
                                })
                              }
                              placeholder="08.00 – 10.00"
                              className={INPUT_CLASS}
                            />
                          </div>
                          <div>
                            <label className={LABEL_CLASS}>Zona Waktu</label>
                            <input
                              type="text"
                              value={eventItem.timezoneLabel}
                              onChange={(e) =>
                                updateSettings((prev) => {
                                  const items = [...prev.events.items];
                                  items[idx] = {
                                    ...eventItem,
                                    timezoneLabel: e.target.value,
                                  };
                                  return {
                                    ...prev,
                                    events: { ...prev.events, items },
                                  };
                                })
                              }
                              className={INPUT_CLASS}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label className={LABEL_CLASS}>
                              Mulai (Kalender)
                            </label>
                            <input
                              type="datetime-local"
                              value={isoToDatetimeLocal(eventItem.startIso)}
                              onChange={(e) =>
                                updateSettings((prev) => {
                                  const items = [...prev.events.items];
                                  items[idx] = {
                                    ...eventItem,
                                    startIso:
                                      datetimeLocalToWibIso(e.target.value) ||
                                      eventItem.startIso,
                                  };
                                  return {
                                    ...prev,
                                    events: { ...prev.events, items },
                                  };
                                })
                              }
                              className={INPUT_CLASS}
                            />
                          </div>
                          <div>
                            <label className={LABEL_CLASS}>
                              Selesai (Kalender)
                            </label>
                            <input
                              type="datetime-local"
                              value={isoToDatetimeLocal(eventItem.endIso)}
                              onChange={(e) =>
                                updateSettings((prev) => {
                                  const items = [...prev.events.items];
                                  items[idx] = {
                                    ...eventItem,
                                    endIso:
                                      datetimeLocalToWibIso(e.target.value) ||
                                      eventItem.endIso,
                                  };
                                  return {
                                    ...prev,
                                    events: { ...prev.events, items },
                                  };
                                })
                              }
                              className={INPUT_CLASS}
                            />
                          </div>
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>Nama Tempat / Venue</label>
                          <input
                            type="text"
                            value={eventItem.venueName}
                            onChange={(e) =>
                              updateSettings((prev) => {
                                const items = [...prev.events.items];
                                items[idx] = {
                                  ...eventItem,
                                  venueName: e.target.value,
                                };
                                return {
                                  ...prev,
                                  events: { ...prev.events, items },
                                };
                              })
                            }
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>Alamat Lengkap</label>
                          <textarea
                            rows={2}
                            value={eventItem.address}
                            onChange={(e) =>
                              updateSettings((prev) => {
                                const items = [...prev.events.items];
                                items[idx] = {
                                  ...eventItem,
                                  address: e.target.value,
                                };
                                return {
                                  ...prev,
                                  events: { ...prev.events, items },
                                };
                              })
                            }
                            className={TEXTAREA_CLASS}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>Link Google Maps</label>
                          <input
                            type="url"
                            value={eventItem.mapsUrl}
                            onChange={(e) =>
                              updateSettings((prev) => {
                                const items = [...prev.events.items];
                                items[idx] = {
                                  ...eventItem,
                                  mapsUrl: e.target.value,
                                };
                                return {
                                  ...prev,
                                  events: { ...prev.events, items },
                                };
                              })
                            }
                            placeholder="https://maps.google.com/..."
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>Catatan Tambahan</label>
                          <input
                            type="text"
                            value={eventItem.notes ?? ""}
                            onChange={(e) =>
                              updateSettings((prev) => {
                                const items = [...prev.events.items];
                                items[idx] = {
                                  ...eventItem,
                                  notes: e.target.value,
                                };
                                return {
                                  ...prev,
                                  events: { ...prev.events, items },
                                };
                              })
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                    </section>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: KISAH CINTA */}
            {activeTab === "story" && settings && (
              <section className="space-y-5 rounded-2xl border border-border bg-paper p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl text-ink">Kisah Cinta</h2>
                    <p className="mt-1 text-xs text-muted">
                      Tambah, ubah, atau hapus tonggak perjalanan pada timeline.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings((prev) => ({
                        ...prev,
                        story: {
                          ...prev.story,
                          items: [
                            ...prev.story.items,
                            {
                              id: `story-${Date.now()}`,
                              period: "2027",
                              title: "Babak Baru",
                              description: "Tuliskan cerita momen ini...",
                            },
                          ],
                        },
                      }))
                    }
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-border bg-bg px-4 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Tambah Cerita</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Judul Bagian</label>
                    <input
                      type="text"
                      value={settings.story.heading}
                      onChange={(e) =>
                        updateSettings((prev) => ({
                          ...prev,
                          story: { ...prev.story, heading: e.target.value },
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Pengantar Singkat</label>
                    <input
                      type="text"
                      value={settings.story.intro}
                      onChange={(e) =>
                        updateSettings((prev) => ({
                          ...prev,
                          story: { ...prev.story, intro: e.target.value },
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  {settings.story.items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-border bg-bg p-4 sm:p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium uppercase tracking-wider text-accent">
                          Momen #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateSettings((prev) => ({
                              ...prev,
                              story: {
                                ...prev.story,
                                items: prev.story.items.filter(
                                  (_, i) => i !== idx
                                ),
                              },
                            }))
                          }
                          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-full px-3 text-xs text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Hapus</span>
                        </button>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                          <label className={LABEL_CLASS}>Tahun / Periode</label>
                          <input
                            type="text"
                            value={item.period}
                            onChange={(e) =>
                              updateSettings((prev) => {
                                const items = [...prev.story.items];
                                items[idx] = { ...item, period: e.target.value };
                                return {
                                  ...prev,
                                  story: { ...prev.story, items },
                                };
                              })
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={LABEL_CLASS}>Judul Momen</label>
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) =>
                              updateSettings((prev) => {
                                const items = [...prev.story.items];
                                items[idx] = { ...item, title: e.target.value };
                                return {
                                  ...prev,
                                  story: { ...prev.story, items },
                                };
                              })
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>

                      <div className="mt-3">
                        <label className={LABEL_CLASS}>Cerita</label>
                        <textarea
                          rows={2}
                          value={item.description}
                          onChange={(e) =>
                            updateSettings((prev) => {
                              const items = [...prev.story.items];
                              items[idx] = { ...item, description: e.target.value };
                              return {
                                ...prev,
                                story: { ...prev.story, items },
                              };
                            })
                          }
                          className={TEXTAREA_CLASS}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* TAB 4: AMPLOP & KADO */}
            {activeTab === "gift" && settings && (
              <div className="space-y-6">
                {/* Rekening Bank */}
                <section className="space-y-5 rounded-2xl border border-border bg-paper p-5 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-serif text-2xl text-ink">
                        Rekening Amplop Digital
                      </h2>
                      <p className="mt-1 text-xs text-muted">
                        Kelola daftar rekening bank untuk tombol Salin Nomor.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateSettings((prev) => ({
                          ...prev,
                          gift: {
                            ...prev.gift,
                            accounts: [
                              ...prev.gift.accounts,
                              {
                                id: `bank-${Date.now()}`,
                                bankName: "Bank Mandiri",
                                accountNumber: "0000000000",
                                accountHolder: prev.couple.groom.fullName,
                              },
                            ],
                          },
                        }))
                      }
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-border bg-bg px-4 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Tambah Rekening</span>
                    </button>
                  </div>

                  <div className="space-y-4">
                    {settings.gift.accounts.map((account, idx) => (
                      <div
                        key={account.id}
                        className="rounded-xl border border-border bg-bg p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium uppercase tracking-wider text-accent">
                            Rekening #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateSettings((prev) => ({
                                ...prev,
                                gift: {
                                  ...prev.gift,
                                  accounts: prev.gift.accounts.filter(
                                    (_, i) => i !== idx
                                  ),
                                },
                              }))
                            }
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-full px-3 text-xs text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
                          <div>
                            <label className={LABEL_CLASS}>Nama Bank / E-Wallet</label>
                            <input
                              type="text"
                              value={account.bankName}
                              onChange={(e) =>
                                updateSettings((prev) => {
                                  const accounts = [...prev.gift.accounts];
                                  accounts[idx] = {
                                    ...account,
                                    bankName: e.target.value,
                                  };
                                  return {
                                    ...prev,
                                    gift: { ...prev.gift, accounts },
                                  };
                                })
                              }
                              className={INPUT_CLASS}
                            />
                          </div>
                          <div>
                            <label className={LABEL_CLASS}>Nomor Rekening</label>
                            <input
                              type="text"
                              value={account.accountNumber}
                              onChange={(e) =>
                                updateSettings((prev) => {
                                  const accounts = [...prev.gift.accounts];
                                  accounts[idx] = {
                                    ...account,
                                    accountNumber: e.target.value,
                                  };
                                  return {
                                    ...prev,
                                    gift: { ...prev.gift, accounts },
                                  };
                                })
                              }
                              className={INPUT_CLASS}
                            />
                          </div>
                          <div>
                            <label className={LABEL_CLASS}>Atas Nama</label>
                            <input
                              type="text"
                              value={account.accountHolder}
                              onChange={(e) =>
                                updateSettings((prev) => {
                                  const accounts = [...prev.gift.accounts];
                                  accounts[idx] = {
                                    ...account,
                                    accountHolder: e.target.value,
                                  };
                                  return {
                                    ...prev,
                                    gift: { ...prev.gift, accounts },
                                  };
                                })
                              }
                              className={INPUT_CLASS}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* QRIS & Physical Address */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <section className="rounded-2xl border border-border bg-paper p-5 sm:p-7">
                    <h2 className="font-serif text-2xl text-ink">QRIS</h2>
                    <div className="mt-4 space-y-4">
                      <div>
                        <label className={LABEL_CLASS}>Nama Merchant</label>
                        <input
                          type="text"
                          value={settings.gift.qris.merchantName}
                          onChange={(e) =>
                            updateSettings((prev) => ({
                              ...prev,
                              gift: {
                                ...prev.gift,
                                qris: {
                                  ...prev.gift.qris,
                                  merchantName: e.target.value,
                                },
                              },
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Path / URL Gambar QRIS</label>
                        <input
                          type="text"
                          value={settings.gift.qris.imageSrc}
                          onChange={(e) =>
                            updateSettings((prev) => ({
                              ...prev,
                              gift: {
                                ...prev.gift,
                                qris: {
                                  ...prev.gift.qris,
                                  imageSrc: e.target.value,
                                },
                              },
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Catatan QRIS</label>
                        <textarea
                          rows={2}
                          value={settings.gift.qris.note}
                          onChange={(e) =>
                            updateSettings((prev) => ({
                              ...prev,
                              gift: {
                                ...prev.gift,
                                qris: { ...prev.gift.qris, note: e.target.value },
                              },
                            }))
                          }
                          className={TEXTAREA_CLASS}
                        />
                      </div>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-border bg-paper p-5 sm:p-7">
                    <h2 className="font-serif text-2xl text-ink">
                      Alamat Kado Fisik
                    </h2>
                    <div className="mt-4 space-y-4">
                      <div>
                        <label className={LABEL_CLASS}>Nama Penerima</label>
                        <input
                          type="text"
                          value={settings.gift.physicalAddress.recipient}
                          onChange={(e) =>
                            updateSettings((prev) => ({
                              ...prev,
                              gift: {
                                ...prev.gift,
                                physicalAddress: {
                                  ...prev.gift.physicalAddress,
                                  recipient: e.target.value,
                                },
                              },
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>No. Telepon</label>
                        <input
                          type="text"
                          value={settings.gift.physicalAddress.phone}
                          onChange={(e) =>
                            updateSettings((prev) => ({
                              ...prev,
                              gift: {
                                ...prev.gift,
                                physicalAddress: {
                                  ...prev.gift.physicalAddress,
                                  phone: e.target.value,
                                },
                              },
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Alamat Pengiriman</label>
                        <textarea
                          rows={3}
                          value={settings.gift.physicalAddress.address}
                          onChange={(e) =>
                            updateSettings((prev) => ({
                              ...prev,
                              gift: {
                                ...prev.gift,
                                physicalAddress: {
                                  ...prev.gift.physicalAddress,
                                  address: e.target.value,
                                },
                              },
                            }))
                          }
                          className={TEXTAREA_CLASS}
                        />
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            )}

            {/* Sticky Bottom Bar for Settings Tabs */}
            {isSettingsTab && settings && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-paper p-4 sm:px-6">
                <div>
                  {confirmReset ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-red-700">
                        Kembalikan semua ke data bawaan?
                      </span>
                      <button
                        type="button"
                        onClick={handleResetDefault}
                        disabled={resetting}
                        className="min-h-[38px] cursor-pointer rounded-full bg-red-600 px-3.5 text-xs font-medium text-white hover:bg-red-700"
                      >
                        {resetting ? "Mereset..." : "Ya, Reset"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="min-h-[38px] cursor-pointer rounded-full border border-border px-3.5 text-xs text-muted hover:text-ink"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-border bg-bg px-4 text-xs font-medium text-muted transition-colors hover:border-red-300 hover:text-red-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset ke Default</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-full bg-accent px-7 text-sm font-medium text-bg transition-colors hover:bg-accent-hover disabled:opacity-65"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{saving ? "Menyimpan..." : "Simpan Semua Perubahan"}</span>
                </button>
              </div>
            )}

            {/* TAB 5: RSVP & BUKU TAMU */}
            {activeTab === "rsvp" && (
              <section className="space-y-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl border border-border bg-paper p-4">
                    <p className="text-xs uppercase tracking-wider text-muted">
                      Total Ucapan
                    </p>
                    <p className="mt-1 font-serif text-3xl text-ink">
                      {rsvpSummary.totalEntries}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border bg-paper p-4">
                    <p className="text-xs uppercase tracking-wider text-muted">
                      Hadir
                    </p>
                    <p className="mt-1 font-serif text-3xl text-accent">
                      {rsvpSummary.attendingCount}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border bg-paper p-4">
                    <p className="text-xs uppercase tracking-wider text-muted">
                      Estimasi Tamu
                    </p>
                    <p className="mt-1 font-serif text-3xl text-ink">
                      {rsvpSummary.totalGuests}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border bg-paper p-4">
                    <p className="text-xs uppercase tracking-wider text-muted">
                      Penyimpanan
                    </p>
                    <p className="mt-1 font-serif text-2xl capitalize text-ink">
                      {rsvpMode}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 rounded-2xl border border-border bg-paper p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={rsvpSearch}
                      onChange={(e) => setRsvpSearch(e.target.value)}
                      placeholder="Cari nama tamu atau isi ucapan..."
                      className="min-h-[44px] w-full rounded-xl border border-border bg-bg py-2 pr-3.5 pl-10 text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={rsvpFilter}
                      onChange={(e) =>
                        setRsvpFilter(e.target.value as "ALL" | AttendanceStatus)
                      }
                      aria-label="Filter status kehadiran"
                      className="min-h-[44px] rounded-xl border border-border bg-bg px-3.5 text-xs font-medium text-ink focus:border-accent focus:outline-none"
                    >
                      <option value="ALL">Semua Status</option>
                      {ATTENDANCE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => void loadRsvps()}
                      disabled={loadingRsvps}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-bg px-4 text-xs font-medium text-ink hover:border-accent hover:text-accent"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${loadingRsvps ? "animate-spin" : ""}`}
                        aria-hidden="true"
                      />
                      <span>Muat Ulang</span>
                    </button>
                  </div>
                </div>

                {rsvpError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
                  >
                    {rsvpError}
                  </p>
                )}

                {loadingRsvps ? (
                  <div className="rounded-2xl border border-border bg-paper p-8 text-center text-sm text-muted">
                    Memuat data RSVP...
                  </div>
                ) : filteredRsvps.length === 0 ? (
                  <div className="rounded-2xl border border-border bg-paper p-8 text-center text-sm text-muted">
                    Tidak ada data RSVP yang cocok.
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {filteredRsvps.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-paper p-5 sm:flex-row sm:items-start"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-ink">{entry.name}</p>
                            <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] text-ink">
                              {entry.attendance}
                            </span>
                            {entry.guests > 0 && (
                              <span className="inline-flex items-center gap-1 text-xs text-muted">
                                <Users className="h-3 w-3" aria-hidden="true" />
                                {entry.guests} orang
                              </span>
                            )}
                          </div>
                          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/90">
                            {entry.message}
                          </p>
                          <p className="mt-2 text-xs text-muted">
                            {formatTimestamp(entry.createdAt)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleDeleteRsvp(entry.id)}
                          disabled={deletingId === entry.id}
                          className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-border bg-bg px-3.5 text-xs font-medium text-muted transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                        >
                          {deletingId === entry.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>Hapus</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {/* TAB 6: GENERATOR LINK TAMU */}
            {activeTab === "generator" && (
              <GeneratorClient
                baseSiteUrl={baseSiteUrl}
                config={liveMergedConfig}
                embedded
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
