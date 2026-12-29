"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { Instagram, MapPin } from "lucide-react";
import type { CouplePerson, WeddingConfig } from "@/config/wedding";
import {
  getPhotoImageStyle,
  getPhotoVignetteStyle,
} from "@/lib/photo-filter";

function PersonCard({
  person,
  delay,
  imageStyle,
  vignetteStyle,
}: {
  person: CouplePerson;
  delay: number;
  imageStyle?: CSSProperties;
  vignetteStyle?: CSSProperties;
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center rounded-2xl border border-border bg-paper p-6 text-center sm:p-8 lg:p-10"
    >
      <div className="relative aspect-[4/5] w-full max-w-[260px] overflow-hidden rounded-t-full border border-border bg-surface sm:max-w-[280px]">
        <Image
          src={person.photo}
          alt={person.photoAlt || person.fullName}
          fill
          sizes="(min-width: 768px) 280px, 260px"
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

      <p className="mt-6 text-xs uppercase tracking-[0.24em] text-accent">
        {person.roleLabel}
      </p>

      <h3 className="mt-2 font-serif text-3xl font-normal text-ink sm:text-4xl">
        {person.fullName}
      </h3>

      <div className="my-4 h-px w-12 bg-border" aria-hidden="true" />

      <p className="text-xs uppercase tracking-[0.16em] text-muted">
        {person.childOrder}
      </p>
      <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-ink sm:text-base">
        {person.parentsText}
      </p>

      <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted">
        <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
        <span>{person.origin}</span>
      </p>

      {person.instagramHandle && person.instagramUrl && (
        <a
          href={person.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-medium text-muted transition-colors hover:border-accent hover:text-accent"
        >
          <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{person.instagramHandle}</span>
        </a>
      )}
    </motion.article>
  );
}

export function CoupleSection({ config }: { config: WeddingConfig }) {
  const imageStyle = getPhotoImageStyle(
    config.photoFilter,
    config.photoFilter.applyToCouple
  );
  const vignetteStyle = getPhotoVignetteStyle(
    config.photoFilter,
    config.photoFilter.applyToCouple
  );

  return (
    <section id="mempelai" className="scroll-mt-20 py-16 sm:py-24 lg:py-28">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs uppercase tracking-[0.28em] text-accent">
            {config.couple.eyebrow}
          </p>
          <h2 className="mt-3 font-serif text-3xl font-normal text-ink sm:text-4xl lg:text-5xl">
            {config.couple.heading}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
            {config.couple.intro}
          </p>
        </div>

        <div className="relative mt-12 grid grid-cols-1 gap-8 md:mt-16 md:grid-cols-2 md:gap-12 lg:gap-16">
          <PersonCard
            person={config.couple.groom}
            delay={0}
            imageStyle={imageStyle}
            vignetteStyle={vignetteStyle}
          />

          <div
            className="flex items-center justify-center gap-4 md:hidden"
            aria-hidden="true"
          >
            <span className="h-px w-16 bg-border" />
            <span className="font-serif text-3xl italic text-accent">&amp;</span>
            <span className="h-px w-16 bg-border" />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 z-10 hidden h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-bg font-serif text-2xl italic text-accent md:flex"
          >
            &amp;
          </div>

          <PersonCard
            person={config.couple.bride}
            delay={0.08}
            imageStyle={imageStyle}
            vignetteStyle={vignetteStyle}
          />
        </div>
      </div>
    </section>
  );
}
