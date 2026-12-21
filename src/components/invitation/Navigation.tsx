"use client";

import { useEffect, useState } from "react";
import {
  CalendarHeart,
  Heart,
  Home,
  Images,
  MessageSquareHeart,
  Pause,
  Play,
  VolumeX,
} from "lucide-react";
import type { WeddingConfig } from "@/config/wedding";

interface NavigationProps {
  config: WeddingConfig;
  activeSection: string;
  isPlaying: boolean;
  audioUnavailable: boolean;
  onToggleAudio: () => void;
}

const NAV_ICONS = {
  beranda: Home,
  mempelai: Heart,
  acara: CalendarHeart,
  galeri: Images,
  rsvp: MessageSquareHeart,
} as const;

export function Navigation({
  config,
  activeSection,
  isPlaying,
  audioUnavailable,
  onToggleAudio,
}: NavigationProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const audioLabel = audioUnavailable
    ? "Musik belum tersedia"
    : isPlaying
      ? "Jeda musik latar"
      : "Putar musik latar";

  return (
    <>
      <header
        className={`sticky top-0 z-30 hidden w-full transition-colors duration-300 md:flex ${
          scrolled
            ? "border-b border-border bg-bg/95 backdrop-blur-sm"
            : "border-b border-transparent bg-bg/80 backdrop-blur-[2px]"
        }`}
      >
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8 lg:px-12">
          <a
            href="#beranda"
            className="inline-flex min-h-[44px] items-center font-serif text-xl tracking-[0.16em] text-ink transition-colors hover:text-accent"
          >
            {config.site.monogram}
          </a>

          <nav aria-label="Navigasi utama" className="flex items-center gap-1 lg:gap-2">
            {config.navigation.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={isActive ? "location" : undefined}
                  className={`inline-flex min-h-[44px] items-center rounded-full px-4 text-sm transition-colors ${
                    isActive
                      ? "bg-accent-soft font-medium text-accent"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onToggleAudio}
            disabled={audioUnavailable}
            aria-label={audioLabel}
            title={audioLabel}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border px-4 text-xs font-medium tracking-wide transition-colors ${
              audioUnavailable
                ? "cursor-not-allowed bg-surface text-muted/70"
                : isPlaying
                  ? "cursor-pointer border-accent/40 bg-accent-soft text-accent hover:bg-accent hover:text-bg"
                  : "cursor-pointer bg-paper text-ink hover:border-accent hover:text-accent"
            }`}
          >
            {audioUnavailable ? (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            ) : isPlaying ? (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{audioUnavailable ? "Audio" : isPlaying ? "Jeda" : "Musik"}</span>
          </button>
        </div>
      </header>

      <button
        type="button"
        onClick={onToggleAudio}
        disabled={audioUnavailable}
        aria-label={audioLabel}
        title={audioLabel}
        className={`fixed right-4 bottom-20 z-30 flex h-11 w-11 items-center justify-center rounded-full border shadow-sm transition-colors md:hidden ${
          audioUnavailable
            ? "cursor-not-allowed border-border bg-surface text-muted/70"
            : isPlaying
              ? "cursor-pointer border-accent bg-accent text-bg"
              : "cursor-pointer border-border bg-paper/95 text-ink hover:border-accent"
        }`}
      >
        {audioUnavailable ? (
          <VolumeX className="h-4 w-4" aria-hidden="true" />
        ) : isPlaying ? (
          <Pause className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Play className="h-4 w-4 translate-x-[1px]" aria-hidden="true" />
        )}
      </button>

      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg/95 px-2 pt-1.5 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {config.navigation.map((item) => {
            const Icon = NAV_ICONS[item.id];
            const isActive = activeSection === item.id;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={isActive ? "location" : undefined}
                  className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] transition-colors ${
                    isActive
                      ? "bg-accent-soft font-medium text-accent"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="leading-none">{item.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
