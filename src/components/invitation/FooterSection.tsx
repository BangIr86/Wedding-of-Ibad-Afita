import type { WeddingConfig } from "@/config/wedding";

export function FooterSection({ config }: { config: WeddingConfig }) {
  return (
    <footer className="w-full border-t border-border bg-bg pt-16 pb-24 text-center md:pb-12">
      <div className="mx-auto w-full max-w-2xl px-5 sm:px-8">
        <p className="font-serif text-3xl tracking-[0.18em] text-accent">
          {config.site.monogram}
        </p>

        <p className="mt-5 text-sm leading-relaxed text-muted sm:text-base">
          {config.footer.closingText}
        </p>

        <p className="mt-8 text-xs uppercase tracking-[0.22em] text-muted">
          {config.footer.signaturePrefix}
        </p>

        <p className="mt-2 font-serif text-3xl font-normal text-ink sm:text-4xl">
          {config.site.coupleShortName}
        </p>

        <div className="mx-auto my-6 h-px w-16 bg-border" aria-hidden="true" />

        <p className="text-xs text-muted">{config.footer.familiesNote}</p>
      </div>
    </footer>
  );
}
