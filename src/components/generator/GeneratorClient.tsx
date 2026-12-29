"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  RotateCcw,
  Settings,
  Users,
} from "lucide-react";
import {
  WEDDING_CONFIG,
  type InvitationSide,
  type WeddingConfig,
} from "@/config/wedding";
import type { AdminRole } from "@/lib/admin-auth";
import {
  getReceptionForSide,
  getSideQueryValue,
} from "@/lib/invitation-side";

interface GeneratorClientProps {
  baseSiteUrl: string;
  config?: WeddingConfig;
  embedded?: boolean;
  lockedSide?: InvitationSide;
}

interface GeneratedGuest {
  id: string;
  rawName: string;
  displayTarget: string;
  url: string;
  whatsappMessage: string;
  whatsappUrl: string;
}

function buildDefaultTemplate(config: WeddingConfig): string {
  return `Kepada Yth.
{sapaan_lengkap}

Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami:

*${config.couple.groom.fullName}*
&
*${config.couple.bride.fullName}*

Informasi lengkap rangkaian acara, peta lokasi, serta konfirmasi kehadiran dapat diakses melalui tautan berikut:
{link}

Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.

Terima kasih.
Hormat kami,
*${config.site.coupleShortName}*`;
}

async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const area = document.createElement("textarea");
    area.value = value;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    document.body.removeChild(area);
    return true;
  } catch {
    return false;
  }
}

export function GeneratorClient({
  baseSiteUrl,
  config = WEDDING_CONFIG,
  embedded = false,
  lockedSide,
}: GeneratorClientProps) {
  const [authStatus, setAuthStatus] = useState<
    "checking" | "unauthenticated" | "unconfigured" | "authenticated"
  >(embedded ? "authenticated" : "checking");
  const [sessionRole, setSessionRole] = useState<AdminRole>("super");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [submittingPin, setSubmittingPin] = useState(false);

  const [siteOrigin, setSiteOrigin] = useState(baseSiteUrl);
  const [selectedSide, setSelectedSide] = useState<InvitationSide>(
    lockedSide ?? config.events.defaultSide
  );
  const [guestInput, setGuestInput] = useState(
    "Budi Santoso\nRina Wulandari & Keluarga\nDimas Pratama"
  );
  const [greeting, setGreeting] = useState<string>(
    config.generator.defaultGreeting
  );
  const [template, setTemplate] = useState<string>(() =>
    buildDefaultTemplate(config)
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (embedded) return;
    let active = true;

    async function checkSession() {
      try {
        const res = await fetch("/api/generator-auth", { cache: "no-store" });
        const data = (await res.json()) as {
          configured?: boolean;
          authenticated?: boolean;
          role?: AdminRole | null;
        };
        if (!active) return;

        if (data.configured === false) {
          setAuthStatus("unconfigured");
        } else if (data.authenticated) {
          setSessionRole(data.role ?? "super");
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
  }, [embedded]);

  async function handlePinSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingPin) return;

    setSubmittingPin(true);
    setPinError(null);

    try {
      const res = await fetch("/api/generator-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        configured?: boolean;
        role?: AdminRole | null;
        error?: string;
      };

      if (data.configured === false) {
        setAuthStatus("unconfigured");
        setPinError(data.error || "GENERATOR_PIN belum dikonfigurasi.");
        return;
      }

      if (!res.ok || data.ok === false) {
        setPinError(data.error || "PIN tidak sesuai.");
        return;
      }

      setPin("");
      setSessionRole(data.role ?? "super");
      setAuthStatus("authenticated");
    } catch {
      setPinError("Gagal terhubung ke server autentikasi.");
    } finally {
      setSubmittingPin(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/generator-auth", { method: "DELETE" });
    setAuthStatus("unauthenticated");
  }

  const normalizedBaseUrl = useMemo(() => {
    const cleaned = siteOrigin.trim().replace(/\/+$/, "");
    return cleaned || baseSiteUrl;
  }, [siteOrigin, baseSiteUrl]);

  const effectiveLockedSide: InvitationSide | null =
    lockedSide ??
    (sessionRole === "groom"
      ? "groom"
      : sessionRole === "bride"
        ? "bride"
        : null);

  const activeSide: InvitationSide = effectiveLockedSide ?? selectedSide;

  const generatedGuests = useMemo<GeneratedGuest[]>(() => {
    const lines = guestInput
      .split(/\r?\n/)
      .map((line) => line.replace(/\s+/g, " ").trim())
      .filter((line) => line.length > 0);

    const cleanGreeting = greeting.trim();
    const sideParam = getSideQueryValue(activeSide);

    return lines.map((rawName, index) => {
      const displayTarget = cleanGreeting
        ? `${cleanGreeting} ${rawName}`
        : rawName;

      const encodedName = encodeURIComponent(rawName).replace(/%20/g, "+");
      const url = `${normalizedBaseUrl}/?to=${encodedName}&side=${sideParam}`;

      const whatsappMessage = template
        .replace(/\{sapaan_lengkap\}/g, displayTarget)
        .replace(/\{sapaan\}/g, cleanGreeting)
        .replace(/\{nama\}/g, rawName)
        .replace(/\{link\}/g, url);

      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;

      return {
        id: `${index}-${rawName}`,
        rawName,
        displayTarget,
        url,
        whatsappMessage,
        whatsappUrl,
      };
    });
  }, [guestInput, greeting, normalizedBaseUrl, activeSide, template]);

  const activeReception = getReceptionForSide(config, activeSide);

  async function handleCopy(key: string, text: string) {
    const ok = await copyText(text);
    if (!ok) return;
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((current) => (current === key ? null : current));
    }, 2000);
  }

  const generatorGrid = (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
      <section className="space-y-5 rounded-2xl border border-border bg-paper p-5 sm:p-7 lg:sticky lg:top-24 lg:col-span-5">
        <div>
          <h2 className="font-serif text-2xl font-normal text-ink">
            Pengaturan Tamu &amp; Pesan
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Tulis satu nama per baris untuk membuat banyak tautan sekaligus.
          </p>
        </div>

        <div>
          <span className="block text-xs font-medium uppercase tracking-wider text-muted">
            Pihak Pengundang (Lokasi Resepsi)
          </span>
          {effectiveLockedSide ? (
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-accent/35 bg-accent-soft px-3.5 py-2.5 text-xs font-medium text-accent">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {effectiveLockedSide === "groom"
                  ? `Terkunci otomatis: Pihak ${config.couple.groom.nickname} (Pria · ?side=pria)`
                  : `Terkunci otomatis: Pihak ${config.couple.bride.nickname} (Wanita · ?side=wanita)`}
              </span>
            </div>
          ) : (
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSelectedSide("bride")}
                className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-medium transition-colors ${
                  activeSide === "bride"
                    ? "border-accent bg-accent text-bg"
                    : "border-border bg-bg text-ink hover:border-accent/60"
                }`}
              >
                Pihak {config.couple.bride.nickname} (Wanita)
              </button>
              <button
                type="button"
                onClick={() => setSelectedSide("groom")}
                className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-medium transition-colors ${
                  activeSide === "groom"
                    ? "border-accent bg-accent text-bg"
                    : "border-border bg-bg text-ink hover:border-accent/60"
                }`}
              >
                Pihak {config.couple.groom.nickname} (Pria)
              </button>
            </div>
          )}
          {activeReception && (
            <p className="mt-2 rounded-xl border border-border bg-bg px-3 py-2 text-[11px] leading-relaxed text-muted">
              Resepsi yang tampil:{" "}
              <strong className="text-ink">{activeReception.venueName}</strong> (
              {activeReception.dateLabel}, {activeReception.timeLabel}{" "}
              {activeReception.timezoneLabel})
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="gen-domain"
            className="block text-xs font-medium uppercase tracking-wider text-muted"
          >
            Domain Undangan
          </label>
          <input
            id="gen-domain"
            type="url"
            value={siteOrigin}
            onChange={(e) => setSiteOrigin(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="gen-greeting"
            className="block text-xs font-medium uppercase tracking-wider text-muted"
          >
            Kategori Sapaan (Opsional)
          </label>
          <input
            id="gen-greeting"
            type="text"
            value={greeting}
            onChange={(e) => setGreeting(e.target.value)}
            placeholder="Kosongkan jika tidak perlu sapaan"
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {config.generator.greetingPresets.map((preset) => (
              <button
                key={preset || "tanpa-sapaan"}
                type="button"
                onClick={() => setGreeting(preset)}
                className={`min-h-[36px] cursor-pointer rounded-full border px-3 py-1 text-xs transition-colors ${
                  greeting === preset
                    ? "border-accent bg-accent-soft font-medium text-accent"
                    : "border-border bg-bg text-muted hover:border-accent/60 hover:text-ink"
                }`}
              >
                {preset || "Tanpa Sapaan"}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="gen-guests"
            className="block text-xs font-medium uppercase tracking-wider text-muted"
          >
            Daftar Nama Tamu (1 Nama per Baris)
          </label>
          <textarea
            id="gen-guests"
            rows={5}
            value={guestInput}
            onChange={(e) => setGuestInput(e.target.value)}
            placeholder={"Budi Santoso\nRina Wulandari & Keluarga\nDimas Pratama"}
            className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-3 text-sm leading-relaxed text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="gen-template"
              className="block text-xs font-medium uppercase tracking-wider text-muted"
            >
              Template Pesan WhatsApp
            </label>
            <button
              type="button"
              onClick={() => setTemplate(buildDefaultTemplate(config))}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 text-xs text-accent hover:underline"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
          <textarea
            id="gen-template"
            rows={9}
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-3 font-mono text-xs leading-relaxed text-ink focus:border-accent focus:outline-none"
          />
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
            Placeholder:{" "}
            <code className="rounded bg-surface px-1 py-0.5 text-ink">
              {"{sapaan_lengkap}"}
            </code>
            ,{" "}
            <code className="rounded bg-surface px-1 py-0.5 text-ink">
              {"{sapaan}"}
            </code>
            ,{" "}
            <code className="rounded bg-surface px-1 py-0.5 text-ink">
              {"{nama}"}
            </code>
            ,{" "}
            <code className="rounded bg-surface px-1 py-0.5 text-ink">
              {"{link}"}
            </code>
          </p>
        </div>
      </section>

      <section className="lg:col-span-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="font-serif text-2xl font-normal text-ink">
              Hasil Tautan ({generatedGuests.length})
            </h2>
          </div>

          {generatedGuests.length > 0 && (
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  "all-links",
                  generatedGuests.map((g) => `${g.rawName}: ${g.url}`).join("\n")
                )
              }
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-border bg-paper px-4 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
            >
              {copiedKey === "all-links" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>Semua Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salin Semua Link</span>
                </>
              )}
            </button>
          )}
        </div>

        {generatedGuests.length === 0 ? (
          <div className="rounded-2xl border border-border bg-paper p-8 text-center text-sm text-muted">
            Masukkan minimal satu nama tamu di kolom sebelah kiri untuk menghasilkan tautan.
          </div>
        ) : (
          <ul className="space-y-4">
            {generatedGuests.map((guest) => {
              const linkKey = `link-${guest.id}`;
              const msgKey = `msg-${guest.id}`;
              return (
                <li
                  key={guest.id}
                  className="rounded-2xl border border-border bg-paper p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-serif text-xl text-ink">
                        {guest.displayTarget}
                      </p>
                      <p className="mt-1 break-all font-mono text-xs text-muted">
                        {guest.url}
                      </p>
                    </div>

                    <a
                      href={guest.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Buka pratinjau undangan untuk ${guest.rawName}`}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-bg px-3.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pratinjau</span>
                    </a>
                  </div>

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleCopy(linkKey, guest.url)}
                      className={`inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
                        copiedKey === linkKey
                          ? "border-accent bg-accent text-bg"
                          : "border-border bg-bg text-ink hover:border-accent hover:text-accent"
                      }`}
                    >
                      {copiedKey === linkKey ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Link Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Salin Link</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(msgKey, guest.whatsappMessage)}
                      className={`inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
                        copiedKey === msgKey
                          ? "border-accent bg-accent text-bg"
                          : "border-border bg-bg text-ink hover:border-accent hover:text-accent"
                      }`}
                    >
                      {copiedKey === msgKey ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Pesan Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Salin Pesan</span>
                        </>
                      )}
                    </button>

                    <a
                      href={guest.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-medium text-bg transition-colors hover:bg-accent-hover"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Kirim via WhatsApp</span>
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );

  if (embedded) {
    return generatorGrid;
  }

  return (
    <div className="min-h-dvh w-full bg-bg text-ink overflow-x-clip">
      <header className="sticky top-0 z-20 border-b border-border bg-bg/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8 lg:px-12">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-paper px-4 text-xs font-medium text-muted transition-colors hover:border-accent hover:text-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Undangan</span>
            </Link>
            <h1 className="font-serif text-xl text-ink sm:text-2xl">
              Generator Link Tamu
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {authStatus === "authenticated" && (
              <>
                <Link
                  href="/admin"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-paper px-4 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                >
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Admin</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-border bg-paper px-4 text-xs font-medium text-muted transition-colors hover:border-accent hover:text-accent"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
        {authStatus === "checking" && (
          <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-2xl border border-border bg-paper p-10 text-center">
            <Loader2
              className="h-6 w-6 animate-spin text-accent"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm text-muted">Memeriksa sesi...</p>
          </div>
        )}

        {authStatus === "unconfigured" && (
          <div className="mx-auto max-w-lg rounded-2xl border border-border bg-paper p-6 sm:p-8">
            <div className="flex items-center gap-2 text-accent">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-serif text-2xl text-ink">
                PIN Belum Dikonfigurasi
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Variabel{" "}
              <code className="rounded bg-surface px-1.5 py-0.5 text-xs text-ink">
                ADMIN_PIN
              </code>{" "}
              atau{" "}
              <code className="rounded bg-surface px-1.5 py-0.5 text-xs text-ink">
                GENERATOR_PIN
              </code>{" "}
              belum diatur di{" "}
              <code className="rounded bg-surface px-1.5 py-0.5 text-xs text-ink">
                .env.local
              </code>{" "}
              / Vercel Environment Variables.
            </p>
          </div>
        )}

        {authStatus === "unauthenticated" && (
          <form
            onSubmit={handlePinSubmit}
            className="mx-auto max-w-md rounded-2xl border border-border bg-paper p-6 sm:p-8"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>

            <h2 className="mt-4 font-serif text-3xl font-normal text-ink">
              Akses Mempelai
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Masukkan PIN untuk membuat tautan undangan personal dan pesan WhatsApp bagi tamu{" "}
              {config.site.coupleShortName}.
            </p>

            <div className="mt-6">
              <label
                htmlFor="generator-pin"
                className="block text-xs font-medium uppercase tracking-wider text-muted"
              >
                PIN Admin / Generator
              </label>
              <input
                id="generator-pin"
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
                <span>Masuk Generator</span>
              )}
            </button>
          </form>
        )}

        {authStatus === "authenticated" && generatorGrid}
      </main>
    </div>
  );
}
