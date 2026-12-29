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

            {/* Right Panel (Desktop) / Full Column (Mobile): Warm Ivory Paper */}
            <div className="relative flex min-h-dvh flex-col justify-between bg-bg px-6 py-8 sm:px-10 sm:py-12 lg:px-16 lg:py-14">
              <div className="flex items-center justify-between border-b border-border pb-4 text-[11px] uppercase tracking-[0.24em] text-muted">
                <span>{config.cover.eyebrow}</span>
                <span className="font-serif text-sm tracking-[0.18em] text-ink">
                  {config.site.monogram}
                </span>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="my-auto flex flex-col items-center py-8 text-center md:items-start md:text-left"
              >
                <div className="relative mb-7 h-44 w-36 overflow-hidden rounded-t-full border border-border bg-surface md:hidden">
                  <Image
                    src={config.cover.imageSrc}
                    alt={config.cover.imageAlt}
                    fill
                    priority
                    sizes="144px"
                    style={imageStyle}
                    className="object-cover"
                  />
                  {vignetteStyle && (
                    <div
                      aria-hidden="true"
                      style={vignetteStyle}
                      className="pointer-events-none absolute inset-0"
                    />
                  )}
                </div>

                <p className="text-xs uppercase tracking-[0.28em] text-accent">
                  {config.date.displayDay}, {config.date.displayDate}
                </p>

                <h1 className="mt-4 font-serif text-5xl font-normal leading-[1.02] tracking-tight text-ink sm:text-6xl lg:text-7xl">
                  {config.couple.groom.nickname}{" "}
                  <span className="font-light italic text-accent">&amp;</span>{" "}
                  {config.couple.bride.nickname}
                </h1>

                <p className="mt-3 text-sm text-muted sm:text-base">
                  {config.date.locationShort}
                </p>

                <div className="mt-8 w-full max-w-md border-y border-border py-5 md:mt-10">
                  <p className="text-xs uppercase tracking-[0.18em] text-muted">
                    {config.cover.guestPrefix}
                  </p>
                  <p className="mt-2 break-words font-serif text-2xl font-medium text-ink sm:text-3xl">
                    {guestName}
                  </p>
                  {config.cover.note && (
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      {config.cover.note}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onOpen}
                  className="group mt-8 inline-flex min-h-[48px] w-full max-w-xs cursor-pointer items-center justify-center gap-3 rounded-full bg-accent px-8 py-3.5 text-sm font-medium tracking-wide text-bg transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:w-auto"
                >
                  <MailOpen className="h-4 w-4" aria-hidden="true" />
                  <span>{config.cover.openButtonLabel}</span>
                  <ArrowDownRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                    aria-hidden="true"
                  />
                </button>
              </motion.div>

              <div className="flex items-center justify-between border-t border-border pt-4 text-[11px] uppercase tracking-[0.16em] text-muted">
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
