"use client";

import { motion } from "motion/react";
import type { WeddingConfig } from "@/config/wedding";

export function LoveStorySection({ config }: { config: WeddingConfig }) {
  if (config.story.items.length === 0) return null;

  return (
    <section id="kisah" className="scroll-mt-20 py-16 sm:py-24 lg:py-28">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs uppercase tracking-[0.28em] text-accent">
            {config.story.eyebrow}
          </p>
          <h2 className="mt-3 font-serif text-3xl font-normal text-ink sm:text-4xl lg:text-5xl">
            {config.story.heading}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
            {config.story.intro}
          </p>
        </div>

        <div className="relative mx-auto mt-12 max-w-4xl md:mt-16">
          <div
            aria-hidden="true"
            className="absolute top-2 bottom-2 left-4 w-px bg-border md:left-1/2 md:-translate-x-1/2"
          />

          <ol className="space-y-8 md:space-y-12">
            {config.story.items.map((item, index) => {
              const isLeftOnDesktop = index % 2 === 0;
              return (
                <motion.li
                  key={item.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.55, delay: index * 0.05 }}
                  className="relative grid grid-cols-1 md:grid-cols-2 md:gap-12"
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-6 left-4 z-10 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-accent bg-bg md:left-1/2"
                  />

                  <div
                    className={`pl-11 md:pl-0 ${
                      isLeftOnDesktop
                        ? "md:col-start-1 md:pr-8 md:text-right"
                        : "md:col-start-2 md:pl-8 md:text-left"
                    }`}
                  >
                    <div className="rounded-2xl border border-border bg-paper p-5 sm:p-6">
                      <span className="inline-block rounded-full bg-accent-soft px-3 py-1 text-xs font-medium tracking-wider text-accent">
                        {item.period}
                      </span>
                      <h3 className="mt-3 font-serif text-2xl font-normal text-ink">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
