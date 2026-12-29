"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  CalendarPlus,
  Clock,
  Download,
  ExternalLink,
  MapPin,
} from "lucide-react";
import type { InvitationSide, WeddingConfig } from "@/config/wedding";
import { buildGoogleCalendarUrl, downloadEventIcs } from "@/lib/calendar";
import {
  getCountdownTargetIsoForSide,
  getVisibleEventsForSide,
} from "@/lib/invitation-side";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function calculateTimeLeft(targetIso: string): TimeLeft {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, isPast: false };
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function EventCountdownSection({
  config,
  invitationSide,
}: {
  config: WeddingConfig;
  invitationSide: InvitationSide;
}) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);
  const visibleEvents = getVisibleEventsForSide(config, invitationSide);
  const countdownTargetIso = getCountdownTargetIsoForSide(
    config,
    invitationSide
  );

  useEffect(() => {
    const update = () => {
      setTimeLeft(calculateTimeLeft(countdownTargetIso));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [countdownTargetIso]);

  const units = [
    { label: "Hari", value: timeLeft ? String(timeLeft.days) : "--" },
    { label: "Jam", value: timeLeft ? pad(timeLeft.hours) : "--" },
    { label: "Menit", value: timeLeft ? pad(timeLeft.minutes) : "--" },
    { label: "Detik", value: timeLeft ? pad(timeLeft.seconds) : "--" },
  ];

  return (
    <section
      id="acara"
      className="scroll-mt-20 border-y border-border bg-surface/65 py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs uppercase tracking-[0.28em] text-accent">
            {config.events.eyebrow}
          </p>
          <h2 className="mt-3 font-serif text-3xl font-normal text-ink sm:text-4xl lg:text-5xl">
            {config.events.heading}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
            {config.events.intro}
          </p>
        </div>

        <div className="mx-auto mt-10 max-w-2xl">
          <div className="grid grid-cols-4 gap-2.5 sm:gap-4" aria-live="off">
            {units.map((unit) => (
              <div
                key={unit.label}
                className="flex flex-col items-center justify-center rounded-2xl border border-border bg-paper px-2 py-4 text-center sm:px-4 sm:py-6"
              >
                <span className="font-serif text-3xl font-normal tabular-nums text-ink sm:text-4xl lg:text-5xl">
                  {unit.value}
                </span>
                <span className="mt-1.5 text-[11px] uppercase tracking-[0.18em] text-muted sm:text-xs">
                  {unit.label}
                </span>
              </div>
            ))}
          </div>
          {timeLeft?.isPast && (
            <p className="mt-4 text-center text-sm italic text-accent">
              Hari bahagia telah tiba. Terima kasih atas doa restu Anda.
            </p>
          )}
        </div>

        <div
          className={`mt-12 grid grid-cols-1 gap-6 lg:gap-8 ${
            visibleEvents.length === 1
              ? "mx-auto max-w-xl"
              : "md:grid-cols-2"
          }`}
        >
          {visibleEvents.map((event, index) => (
            <motion.article
              key={`${event.id}-${invitationSide}-${index}`}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: index * 0.08 }}
              className="flex flex-col justify-between rounded-2xl border border-border bg-paper p-6 sm:p-8 lg:p-10"
            >
              <div>
                <div className="flex items-start justify-between gap-4 border-b border-border pb-5">
                  <div>
                    <p className="text-xs uppercase tracking-[0.22em] text-accent">
                      {event.subtitle}
                    </p>
                    <h3 className="mt-1.5 font-serif text-3xl font-normal text-ink sm:text-4xl">
                      {event.title}
                    </h3>
                  </div>
                  <span className="font-serif text-2xl italic text-border">
                    0{index + 1}
                  </span>
                </div>

                <dl className="mt-6 space-y-4 text-sm text-ink sm:text-base">
                  <div className="flex items-start gap-3">
                    <Clock
                      className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="sr-only">Tanggal dan Waktu</dt>
                      <dd className="font-medium">{event.dateLabel}</dd>
                      <dd className="mt-0.5 text-muted">
                        Pukul {event.timeLabel} {event.timezoneLabel}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MapPin
                      className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="sr-only">Lokasi</dt>
                      <dd className="font-medium">{event.venueName}</dd>
                      <dd className="mt-0.5 leading-relaxed text-muted">
                        {event.address}
                      </dd>
                    </div>
                  </div>
                </dl>

                {event.notes && (
                  <p className="mt-5 rounded-xl bg-surface/80 px-4 py-3 text-xs leading-relaxed text-muted">
                    {event.notes}
                  </p>
                )}
              </div>

              <div className="mt-7 flex flex-col gap-2.5 border-t border-border pt-6 sm:flex-row sm:flex-wrap">
                {event.mapsUrl && (
                  <a
                    href={event.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-bg transition-colors hover:bg-accent-hover"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    <span>Google Maps</span>
                  </a>
                )}

                <a
                  href={buildGoogleCalendarUrl(event, config)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full border border-border bg-bg px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                >
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Google Calendar</span>
                </a>

                <button
                  type="button"
                  onClick={() => downloadEventIcs(event, config)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full border border-border bg-bg px-4 py-2.5 text-sm font-medium text-muted transition-colors hover:border-accent hover:text-accent sm:w-full"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Unduh Kalender (.ics)</span>
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
