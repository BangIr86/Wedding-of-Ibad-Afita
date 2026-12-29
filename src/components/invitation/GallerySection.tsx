"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { WeddingConfig } from "@/config/wedding";
import {
  getPhotoImageStyle,
  getPhotoVignetteStyle,
} from "@/lib/photo-filter";

export function GallerySection({ config }: { config: WeddingConfig }) {
  const photos = config.gallery.photos;
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const imageStyle = getPhotoImageStyle(
    config.photoFilter,
    config.photoFilter.applyToGallery
  );
  const vignetteStyle = getPhotoVignetteStyle(
    config.photoFilter,
    config.photoFilter.applyToGallery
  );

  const closeModal = useCallback(() => setSelectedIndex(null), []);

  const showPrev = useCallback(() => {
    setSelectedIndex((prev) => {
      if (prev === null) return null;
      return (prev - 1 + photos.length) % photos.length;
    });
  }, [photos.length]);

  const showNext = useCallback(() => {
    setSelectedIndex((prev) => {
      if (prev === null) return null;
      return (prev + 1) % photos.length;
    });
  }, [photos.length]);

  useEffect(() => {
    if (selectedIndex === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
      if (event.key === "ArrowLeft") showPrev();
      if (event.key === "ArrowRight") showNext();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedIndex, closeModal, showPrev, showNext]);

  const activePhoto = selectedIndex !== null ? photos[selectedIndex] : null;

  return (
    <section
      id="galeri"
      className="scroll-mt-20 border-y border-border bg-surface/65 py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs uppercase tracking-[0.28em] text-accent">
            {config.gallery.eyebrow}
          </p>
          <h2 className="mt-3 font-serif text-3xl font-normal text-ink sm:text-4xl lg:text-5xl">
            {config.gallery.heading}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
            {config.gallery.intro}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-3 sm:mt-14 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {photos.map((photo, index) => (
            <motion.button
              key={photo.id}
              type="button"
              onClick={() => setSelectedIndex(index)}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: (index % 4) * 0.04 }}
              aria-label={`Lihat foto ${index + 1}: ${photo.caption}`}
              className="group relative aspect-[3/4] min-h-[44px] w-full cursor-pointer overflow-hidden rounded-xl border border-border bg-paper text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                loading="lazy"
                sizes="(min-width: 1024px) 24vw, (min-width: 768px) 32vw, 48vw"
                style={imageStyle}
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              {vignetteStyle && (
                <div
                  aria-hidden="true"
                  style={vignetteStyle}
                  className="pointer-events-none absolute inset-0"
                />
              )}
              <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/60 via-ink/15 to-transparent px-3 pt-8 pb-3 text-xs text-paper opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                {photo.caption}
              </span>
            </motion.button>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {activePhoto && selectedIndex !== null && (
          <motion.div
            key="gallery-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={`Pratinjau foto ${selectedIndex + 1} dari ${photos.length}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeModal}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-4 sm:p-8"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex w-full max-w-4xl flex-col items-center"
            >
              <div className="mb-3 flex w-full items-center justify-between text-xs tracking-wider text-paper/80">
                <span>
                  {selectedIndex + 1} / {photos.length}
                </span>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Tutup galeri"
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-paper/20 bg-ink/50 text-paper transition-colors hover:bg-paper/15 focus-visible:outline-2 focus-visible:outline-paper"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="relative flex w-full items-center justify-center">
                <button
                  type="button"
                  onClick={showPrev}
                  aria-label="Foto sebelumnya"
                  className="absolute left-2 z-10 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-paper/25 bg-ink/60 text-paper transition-colors hover:bg-ink/85 sm:left-4"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>

                <div className="relative aspect-[3/4] max-h-[75dvh] w-full max-w-lg overflow-hidden rounded-xl border border-paper/15 bg-surface">
                  <Image
                    src={activePhoto.src}
                    alt={activePhoto.alt}
                    fill
                    sizes="(min-width: 768px) 512px, 92vw"
                    style={imageStyle}
                    className="object-contain"
                  />
                  {vignetteStyle && (
                    <div
                      aria-hidden="true"
                      style={vignetteStyle}
                      className="pointer-events-none absolute inset-0"
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={showNext}
                  aria-label="Foto berikutnya"
                  className="absolute right-2 z-10 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-paper/25 bg-ink/60 text-paper transition-colors hover:bg-ink/85 sm:right-4"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-4 max-w-xl text-center text-sm text-paper/90">
                {activePhoto.caption}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
