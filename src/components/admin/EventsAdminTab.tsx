"use client";

import Link from "next/link";
import { ExternalLink, ShieldCheck, Users } from "lucide-react";
import { WEDDING_CONFIG, type InvitationSide } from "@/config/wedding";
import type { AdminRole } from "@/lib/admin-auth";
import type { EditableWeddingSettings } from "@/lib/settings-validation";

type EditableEventItem = EditableWeddingSettings["events"]["items"][number];

function toEditableEvent(
  item: {
    id: "akad" | "resepsi";
    title: string;
    subtitle: string;
    dateLabel: string;
    timeLabel: string;
    timezoneLabel: string;
    startIso: string;
    endIso: string;
    venueName: string;
    address: string;
    mapsUrl: string;
    notes?: string;
  }
): EditableEventItem {
  return {
    ...item,
    notes: item.notes ?? "",
  };
}

interface EventsAdminTabProps {
  role: AdminRole;
  settings: EditableWeddingSettings;
  updateSettings: (
    updater: (prev: EditableWeddingSettings) => EditableWeddingSettings
  ) => void;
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

function EventEditorCard({
  heading,
  badge,
  eventItem,
  onChange,
}: {
  heading: string;
  badge: string;
  eventItem: EditableEventItem;
  onChange: (next: EditableEventItem) => void;
}) {
  return (
    <section className="rounded-2xl border border-border bg-paper p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <h2 className="font-serif text-2xl text-ink">{heading}</h2>
        <span className="rounded-full border border-accent/30 bg-accent-soft px-3 py-1 font-mono text-[11px] text-accent">
          {badge}
        </span>
      </div>

      <div className="mt-4 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Nama Acara</label>
            <input
              type="text"
              value={eventItem.title}
              onChange={(e) => onChange({ ...eventItem, title: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Subjudul</label>
            <input
              type="text"
              value={eventItem.subtitle}
              onChange={(e) =>
                onChange({ ...eventItem, subtitle: e.target.value })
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
              onChange({ ...eventItem, dateLabel: e.target.value })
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
                onChange({ ...eventItem, timeLabel: e.target.value })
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
                onChange({ ...eventItem, timezoneLabel: e.target.value })
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Mulai (Kalender)</label>
            <input
              type="datetime-local"
              value={isoToDatetimeLocal(eventItem.startIso)}
              onChange={(e) =>
                onChange({
                  ...eventItem,
                  startIso:
                    datetimeLocalToWibIso(e.target.value) || eventItem.startIso,
                })
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Selesai (Kalender)</label>
            <input
              type="datetime-local"
              value={isoToDatetimeLocal(eventItem.endIso)}
              onChange={(e) =>
                onChange({
                  ...eventItem,
                  endIso:
                    datetimeLocalToWibIso(e.target.value) || eventItem.endIso,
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
              onChange({ ...eventItem, venueName: e.target.value })
            }
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>Alamat Lengkap</label>
          <textarea
            rows={2}
            value={eventItem.address}
            onChange={(e) => onChange({ ...eventItem, address: e.target.value })}
            className={TEXTAREA_CLASS}
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>Link Google Maps</label>
          <input
            type="url"
            value={eventItem.mapsUrl}
            onChange={(e) => onChange({ ...eventItem, mapsUrl: e.target.value })}
            placeholder="https://maps.google.com/..."
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>Catatan Tambahan</label>
          <input
            type="text"
            value={eventItem.notes ?? ""}
            onChange={(e) => onChange({ ...eventItem, notes: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
      </div>
    </section>
  );
}

export function EventsAdminTab({
  role,
  settings,
  updateSettings,
}: EventsAdminTabProps) {
  const akadEvent = toEditableEvent(
    settings.events.items[0] ?? WEDDING_CONFIG.events.items[0]!
  );
  const brideReception = toEditableEvent(
    settings.events.items[1] ?? WEDDING_CONFIG.events.items[1]!
  );
  const groomReception = toEditableEvent(
    settings.events.groomReception ?? WEDDING_CONFIG.events.groomReception
  );

  const defaultSide: InvitationSide = settings.events.defaultSide ?? "bride";
  const showAkadForBride = settings.events.showAkadForBride ?? true;
  const showAkadForGroom = settings.events.showAkadForGroom ?? true;

  // Mode khusus Admin Pihak Pria: hanya kelola Resepsi Pihak Pria
  if (role === "groom") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/25 bg-accent-soft/70 px-5 py-4">
          <div className="flex items-start gap-2.5 text-xs leading-relaxed text-ink">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-accent"
              aria-hidden="true"
            />
            <p>
              <strong>Admin Pihak {settings.couple.groom.nickname} (Pria):</strong>{" "}
              Anda dapat memperbarui jadwal, nama tempat, alamat, dan link Google
              Maps khusus Resepsi Pihak Pria (
              <code className="rounded bg-bg px-1 py-0.5">?side=pria</code>).
            </p>
          </div>
          <Link
            href="/?side=pria"
            target="_blank"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-accent/40 bg-paper px-4 text-xs font-medium text-accent hover:bg-accent hover:text-bg"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pratinjau Undangan Pria</span>
          </Link>
        </div>

        <EventEditorCard
          heading={`Resepsi Pihak ${settings.couple.groom.nickname} (Pria)`}
          badge="?side=pria"
          eventItem={groomReception}
          onChange={(next) =>
            updateSettings((prev) => ({
              ...prev,
              events: {
                ...prev.events,
                groomReception: next,
              },
            }))
          }
        />
      </div>
    );
  }

  // Mode khusus Admin Pihak Wanita: hanya kelola Resepsi Pihak Wanita
  if (role === "bride") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/25 bg-accent-soft/70 px-5 py-4">
          <div className="flex items-start gap-2.5 text-xs leading-relaxed text-ink">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-accent"
              aria-hidden="true"
            />
            <p>
              <strong>Admin Pihak {settings.couple.bride.nickname} (Wanita):</strong>{" "}
              Anda dapat memperbarui jadwal, nama tempat, alamat, dan link Google
              Maps khusus Resepsi Pihak Wanita (
              <code className="rounded bg-bg px-1 py-0.5">?side=wanita</code>).
            </p>
          </div>
          <Link
            href="/?side=wanita"
            target="_blank"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-accent/40 bg-paper px-4 text-xs font-medium text-accent hover:bg-accent hover:text-bg"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pratinjau Undangan Wanita</span>
          </Link>
        </div>

        <EventEditorCard
          heading={`Resepsi Pihak ${settings.couple.bride.nickname} (Wanita)`}
          badge="?side=wanita"
          eventItem={brideReception}
          onChange={(next) =>
            updateSettings((prev) => ({
              ...prev,
              events: {
                ...prev.events,
                items: [prev.events.items[0] ?? akadEvent, next],
              },
            }))
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tanggal Utama */}
      <section className="rounded-2xl border border-border bg-paper p-5 sm:p-7">
        <h2 className="font-serif text-2xl text-ink">
          Tanggal Utama &amp; Hitung Mundur
        </h2>
        <p className="mt-1 text-xs text-muted">
          Menentukan timer hitung mundur, teks tanggal di sampul, hero, dan
          Open Graph.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Tanggal &amp; Jam Utama (WIB)</label>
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

      {/* Pengaturan 2 Lokasi Resepsi (Pihak Pria vs Wanita) */}
      <section className="rounded-2xl border border-border bg-paper p-5 sm:p-7">
        <div className="flex items-center gap-2 text-accent">
          <Users className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-serif text-2xl text-ink">
            Pengaturan 2 Lokasi Resepsi (Pihak Pria &amp; Wanita)
          </h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Di undangan, tamu hanya melihat <strong>1 lokasi resepsi</strong>{" "}
          sesuai pihak pengundang:{" "}
          <code className="rounded bg-surface px-1 py-0.5 text-ink">
            ?side=wanita
          </code>{" "}
          untuk tamu pihak {settings.couple.bride.nickname} dan{" "}
          <code className="rounded bg-surface px-1 py-0.5 text-ink">
            ?side=pria
          </code>{" "}
          untuk tamu pihak {settings.couple.groom.nickname}.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <p className={LABEL_CLASS}>Default Jika Tanpa Parameter ?side=</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    events: { ...prev.events, defaultSide: "bride" },
                  }))
                }
                className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-medium transition-colors ${
                  defaultSide === "bride"
                    ? "border-accent bg-accent text-bg"
                    : "border-border bg-bg text-ink hover:border-accent/60"
                }`}
              >
                Pihak {settings.couple.bride.nickname} (Wanita)
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    events: { ...prev.events, defaultSide: "groom" },
                  }))
                }
                className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-xs font-medium transition-colors ${
                  defaultSide === "groom"
                    ? "border-accent bg-accent text-bg"
                    : "border-border bg-bg text-ink hover:border-accent/60"
                }`}
              >
                Pihak {settings.couple.groom.nickname} (Pria)
              </button>
            </div>
          </div>

          <div>
            <p className={LABEL_CLASS}>Tampilkan Kartu Akad Nikah Untuk</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                role="switch"
                aria-checked={showAkadForBride}
                onClick={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    events: {
                      ...prev.events,
                      showAkadForBride: !showAkadForBride,
                    },
                  }))
                }
                className={`min-h-[44px] cursor-pointer rounded-xl border px-3.5 text-xs font-medium transition-colors ${
                  showAkadForBride
                    ? "border-accent/50 bg-accent-soft text-accent"
                    : "border-border bg-bg text-muted"
                }`}
              >
                {showAkadForBride ? "✓ " : ""}Tamu Pihak{" "}
                {settings.couple.bride.nickname}
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={showAkadForGroom}
                onClick={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    events: {
                      ...prev.events,
                      showAkadForGroom: !showAkadForGroom,
                    },
                  }))
                }
                className={`min-h-[44px] cursor-pointer rounded-xl border px-3.5 text-xs font-medium transition-colors ${
                  showAkadForGroom
                    ? "border-accent/50 bg-accent-soft text-accent"
                    : "border-border bg-bg text-muted"
                }`}
              >
                {showAkadForGroom ? "✓ " : ""}Tamu Pihak{" "}
                {settings.couple.groom.nickname}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
          <Link
            href="/?side=wanita"
            target="_blank"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-border bg-bg px-4 text-xs font-medium text-ink hover:border-accent hover:text-accent"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pratinjau Tamu {settings.couple.bride.nickname}</span>
          </Link>
          <Link
            href="/?side=pria"
            target="_blank"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-border bg-bg px-4 text-xs font-medium text-ink hover:border-accent hover:text-accent"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pratinjau Tamu {settings.couple.groom.nickname}</span>
          </Link>
        </div>
      </section>

      {/* Akad Nikah */}
      <EventEditorCard
        heading="Akad Nikah"
        badge="Akad Utama"
        eventItem={akadEvent}
        onChange={(next) =>
          updateSettings((prev) => ({
            ...prev,
            events: {
              ...prev.events,
              items: [next, prev.events.items[1] ?? brideReception],
            },
          }))
        }
      />

      {/* 2 Lokasi Resepsi Berdampingan */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EventEditorCard
          heading={`Resepsi Pihak ${settings.couple.bride.nickname} (Wanita)`}
          badge="?side=wanita"
          eventItem={brideReception}
          onChange={(next) =>
            updateSettings((prev) => ({
              ...prev,
              events: {
                ...prev.events,
                items: [prev.events.items[0] ?? akadEvent, next],
              },
            }))
          }
        />

        <EventEditorCard
          heading={`Resepsi Pihak ${settings.couple.groom.nickname} (Pria)`}
          badge="?side=pria"
          eventItem={groomReception}
          onChange={(next) =>
            updateSettings((prev) => ({
              ...prev,
              events: {
                ...prev.events,
                groomReception: next,
              },
            }))
          }
        />
      </div>
    </div>
  );
}
