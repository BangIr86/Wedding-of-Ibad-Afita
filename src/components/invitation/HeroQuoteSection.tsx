"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { Calendar, MapPin } from "lucide-react";
import type { WeddingConfig } from "@/config/wedding";
import {
  getPhotoImageStyle,
  getPhotoVignetteStyle,
} from "@/lib/photo-filter";

interface HeroQuoteSectionProps {
  config: WeddingConfig;
  guestName: string;
}

export function HeroQuoteSection({ config, guestName }: HeroQuoteSectionProps) {
  const imageStyle = getPhotoImageStyle(
    config.photoFilter,
    config.photoFilter.applyToHero
  );
  const vignetteStyle = getPhotoVignetteStyle(
    config.photoFilter,
    config.photoFilter.applyToHero
  );

  return (
    <section id="beranda" className="scroll-mt-20">
      <div className="mx-auto w-full max-w-6xl px-5 pt-10 pb-14 sm:px-8 sm:pt-14 sm:pb-20 lg:px-12 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="text-center lg:col-span-5 lg:text-left"
          >
            <p className="text-xs uppercase tracking-[0.28em] text-accent">
              {config.hero.eyebrow}
            </p>

            <h1 className="mt-4 font-serif text-4xl font-normal leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-7xl">
              {config.couple.groom.nickname}
              <span className="mx-2 font-light italic text-accent sm:mx-3">&amp;</span>
              {config.couple.bride.nickname}
            </h1>

            <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-y border-border py-3 text-sm text-muted lg:justify-start">
              <span className="inline-flex items-center gap-2">
                <Calendar className="h-4 w-4 text-accent" aria-hidden="true" />
                {config.date.displayDay}, {config.date.displayDate}
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
                {config.site.city}
              </span>
            </div>

            <p className="mt-6 text-sm leading-relaxed text-muted sm:text-base lg:max-w-md">
              {config.hero.summary}
            </p>

            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-paper px-4 py-2 text-xs text-muted">
              <span>Untuk:</span>
              <span className="font-medium text-ink">{guestName}</span>
            </div>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <a
                href="#acara"
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-accent px-6 py-2.5 text-sm font-medium text-bg transition-colors hover:bg-accent-hover"
              >
                Lihat Jadwal Acara
              </a>
              <a
                href="#rsvp"
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-border bg-paper px-6 py-2.5 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
              >
                Konfirmasi Kehadiran
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.75, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7"
          >
            <figure className="mx-auto max-w-xl lg:max-w-none">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-border bg-surface sm:aspect-[5/6] lg:aspect-[6/5]">
                <Image
                  src={config.hero.imageSrc}
                  alt={config.hero.imageAlt}
                  fill
                  priority
                  sizes="(min-width: 1024px) 58vw, (min-width: 640px) 80vw, 100vw"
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
              <figcaption className="mt-3 flex items-center justify-between text-xs tracking-wide text-muted">
                <span>{config.hero.caption}</span>
                <span>{config.date.displayShort}</span>
              </figcaption>
            </figure>
          </motion.div>
        </div>
      </div>

      <div className="w-full border-y border-border bg-surface/80 py-14 sm:py-20">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65 }}
          className="mx-auto max-w-2xl px-5 text-center sm:px-8"
        >
          <span
            aria-hidden="true"
            className="font-serif text-4xl leading-none text-accent/60"
          >
            &ldquo;
          </span>
          <blockquote className="mt-2 font-serif text-2xl font-normal italic leading-relaxed text-ink sm:text-3xl">
            {config.quote.text}
          </blockquote>
          {config.quote.source && (
            <p className="mt-5 text-xs uppercase tracking-[0.24em] text-muted">
              — {config.quote.source} —
            </p>
          )}
        </motion.div>
      </div>
    </section>
  );
}
