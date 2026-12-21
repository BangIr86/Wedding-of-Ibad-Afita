"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Copy, Gift, Landmark, QrCode } from "lucide-react";
import type { WeddingConfig } from "@/config/wedding";

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
    return true;
  } catch {
    return false;
  }
}

export function GiftSection({ config }: { config: WeddingConfig }) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showQris, setShowQris] = useState(false);

  async function handleCopy(id: string, value: string) {
    const ok = await copyToClipboard(value);
    if (!ok) return;
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current));
    }, 2200);
  }

  const physicalFullText = `${config.gift.physicalAddress.recipient}\n${config.gift.physicalAddress.phone}\n${config.gift.physicalAddress.address}`;

  return (
    <section
      id="kado"
      className="scroll-mt-20 border-t border-border bg-surface/65 py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs uppercase tracking-[0.28em] text-accent">
            {config.gift.eyebrow}
          </p>
          <h2 className="mt-3 font-serif text-3xl font-normal text-ink sm:text-4xl lg:text-5xl">
            {config.gift.heading}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
            {config.gift.description}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:mt-14 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
          {config.gift.accounts.map((account) => {
            const isCopied = copiedId === account.id;
            return (
              <article
                key={account.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-paper p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-[0.2em] text-accent">
                      Transfer Bank
                    </span>
                    <Landmark
                      className="h-4 w-4 text-muted"
                      aria-hidden="true"
                    />
                  </div>

                  <h3 className="mt-3 font-serif text-2xl text-ink">
                    {account.bankName}
                  </h3>

                  <p className="mt-4 font-mono text-lg tracking-wider text-ink sm:text-xl">
                    {account.accountNumber}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    a.n. {account.accountHolder}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(account.id, account.accountNumber)}
                  className={`mt-6 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition-colors ${
                    isCopied
                      ? "border-accent bg-accent text-bg"
                      : "border-border bg-bg text-ink hover:border-accent hover:text-accent"
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Salin Nomor</span>
                    </>
                  )}
                </button>
              </article>
            );
          })}

          <article className="flex flex-col justify-between rounded-2xl border border-border bg-paper p-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.2em] text-accent">
                  Kado Fisik
                </span>
                <Gift className="h-4 w-4 text-muted" aria-hidden="true" />
              </div>

              <h3 className="mt-3 font-serif text-2xl text-ink">
                Alamat Pengiriman
              </h3>

              <p className="mt-3 text-sm font-medium text-ink">
                {config.gift.physicalAddress.recipient}
              </p>
              {config.gift.physicalAddress.phone && (
                <p className="mt-1 text-xs text-muted">
                  {config.gift.physicalAddress.phone}
                </p>
              )}
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {config.gift.physicalAddress.address}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleCopy("physical-address", physicalFullText)}
              className={`mt-6 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition-colors ${
                copiedId === "physical-address"
                  ? "border-accent bg-accent text-bg"
                  : "border-border bg-bg text-ink hover:border-accent hover:text-accent"
              }`}
            >
              {copiedId === "physical-address" ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Salin Alamat</span>
                </>
              )}
            </button>
          </article>

          <article className="flex flex-col justify-between rounded-2xl border border-border bg-paper p-6 md:col-span-2 lg:col-span-3">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-accent">
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                  <span>{config.gift.qris.label}</span>
                </div>
                <p className="mt-2 text-sm text-muted">
                  {config.gift.qris.note}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowQris((prev) => !prev)}
                aria-expanded={showQris}
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-border bg-bg px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
              >
                <QrCode className="h-4 w-4" aria-hidden="true" />
                <span>{showQris ? "Sembunyikan QRIS" : "Tampilkan QRIS"}</span>
              </button>
            </div>

            {showQris && (
              <div className="mt-6 flex flex-col items-center border-t border-border pt-6 text-center">
                <div className="relative h-64 w-64 overflow-hidden rounded-2xl border border-border bg-bg sm:h-72 sm:w-72">
                  <Image
                    src={config.gift.qris.imageSrc}
                    alt={`Kode QRIS ${config.gift.qris.merchantName}`}
                    fill
                    sizes="(min-width: 640px) 288px, 256px"
                    className="object-contain p-2"
                  />
                </div>
                <p className="mt-3 text-sm font-medium text-ink">
                  {config.gift.qris.merchantName}
                </p>
              </div>
            )}
          </article>
        </div>
      </div>
    </section>
  );
}
