"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDownRight, MailOpen } from "lucide-react";
import type { WeddingConfig } from "@/config/wedding";
import {
  getPhotoImageStyle,
  getPhotoVignetteStyle,
} from "@/lib/photo-filter";

interface CoverSectionProps {
  config: WeddingConfig;
  guestName: string;
  isOpen: boolean;
  onOpen: () => void;
}

export function CoverSection({
  config,
  guestName,
  isOpen,
  onOpen,
}: CoverSectionProps) {
  const imageStyle = getPhotoImageStyle(
    config.photoFilter,
    config.photoFilter.applyToCover
  );
  const vignetteStyle = getPhotoVignetteStyle(
    config.photoFilter,
    config.photoFilter.applyToCover
  );

  return (
    <AnimatePresence>
      {!isOpen && (
        <motion.div
          key="wedding-cover"
          role="dialog"
          aria-modal="true"
          aria-label="Sampul Undangan Pernikahan"
          initial={{ opacity: 1, y: 0 }}
          exit={{
            opacity: 0,
            y: "-100%",
            transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] },
          }}
          className="fixed inset-0 z-50 min-h-dvh w-full bg-bg text-ink"
        >
          <div className="grid min-h-dvh w-full grid-cols-1 md:grid-cols-2">
            {/* Desktop Left Panel: Full-bleed Editorial Photo */}
            <div className="relative hidden overflow-hidden border-r border-border bg-surface md:block md:min-h-dvh">
              <Image
                src={config.cover.imageSrc}
                alt={config.cover.imageAlt}
                fill
                priority
                sizes="(min-width: 768px) 50vw, 100vw"
                style={imageStyle}
                className="object-cover object-center"
              />
              {vignetteStyle && (
                <div
                  aria-hidden="true"
                  style={vignetteStyle}
                  className="pointer-events-none absolute inset-0"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent" />
              <div className="absolute right-8 bottom-8 left-8 flex items-center justify-between text-xs uppercase tracking-[0.22em] text-paper/90">
                <span>{config.date.displayShort}</span>
                <span>{config.site.city}</span>
              </div>
            </div>

            {/* Right Panel (Desktop) / Full-bleed Photo Background (Mobile) */}
            <div className="relative flex min-h-dvh flex-col justify-between overflow-hidden bg-ink px-6 py-8 sm:px-10 sm:py-12 md:bg-bg lg:px-16 lg:py-14">
              {/* Mobile Full-bleed Cover Background (< 768px) */}
              <div aria-hidden="true" className="absolute inset-0 z-0 md:hidden">
                <Image
                  src={config.cover.imageSrc}
                  alt={config.cover.imageAlt}
                  fill
                  priority
                  sizes="100vw"
                  style={imageStyle}
                  className="object-cover object-center"
                />
                {vignetteStyle && (
                  <div
                    style={vignetteStyle}
                    className="pointer-events-none absolute inset-0"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-b from-ink/45 via-ink/20 to-ink/85" />
              </div>

              <div className="relative z-10 flex items-center justify-between border-b border-paper/25 pb-4 text-[11px] uppercase tracking-[0.24em] text-paper/85 md:border-border md:text-muted">
                <span>{config.cover.eyebrow}</span>
                <span className="font-serif text-sm tracking-[0.18em] text-paper md:text-ink">
                  {config.site.monogram}
                </span>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 mt-auto flex flex-col items-center pt-16 pb-6 text-center md:my-auto md:items-start md:py-8 md:text-left"
              >
                <p className="text-xs uppercase tracking-[0.28em] text-paper/85 md:text-accent">
                  {config.date.displayDay}, {config.date.displayDate}
                </p>

                <h1 className="mt-4 font-serif text-5xl font-normal leading-[1.02] tracking-tight text-paper sm:text-6xl md:text-ink lg:text-7xl">
                  {config.couple.groom.nickname}{" "}
                  <span className="font-light italic text-paper/85 md:text-accent">
                    &amp;
                  </span>{" "}
                  {config.couple.bride.nickname}
                </h1>

                <p className="mt-3 text-sm text-paper/85 sm:text-base md:text-muted">
                  {config.date.locationShort}
                </p>

                <div className="mt-7 w-full max-w-md border-y border-paper/25 py-5 md:mt-10 md:border-border">
                  <p className="text-xs uppercase tracking-[0.18em] text-paper/80 md:text-muted">
                    {config.cover.guestPrefix}
                  </p>
                  <p className="mt-2 break-words font-serif text-2xl font-medium text-paper sm:text-3xl md:text-ink">
                    {guestName}
                  </p>
                  {config.cover.note && (
                    <p className="mt-2 text-xs leading-relaxed text-paper/75 md:text-muted">
                      {config.cover.note}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onOpen}
                  className="group mt-7 inline-flex min-h-[48px] w-full max-w-xs cursor-pointer items-center justify-center gap-3 rounded-full bg-paper px-8 py-3.5 text-sm font-medium tracking-wide text-ink transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper sm:w-auto md:mt-8 md:bg-accent md:text-bg md:hover:bg-accent-hover md:focus-visible:outline-accent"
                >
                  <MailOpen className="h-4 w-4" aria-hidden="true" />
                  <span>{config.cover.openButtonLabel}</span>
                  <ArrowDownRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                    aria-hidden="true"
                  />
                </button>
              </motion.div>

              <div className="relative z-10 flex items-center justify-between border-t border-paper/25 pt-4 text-[11px] uppercase tracking-[0.16em] text-paper/80 md:border-border md:text-muted">
                <span>{config.site.coupleShortName}</span>
                <span>{config.date.displayShort}</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
