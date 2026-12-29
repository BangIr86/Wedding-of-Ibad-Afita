"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MotionConfig } from "motion/react";
import type { InvitationSide, WeddingConfig } from "@/config/wedding";
import { CoverSection } from "@/components/invitation/CoverSection";
import { Navigation } from "@/components/invitation/Navigation";
import { HeroQuoteSection } from "@/components/invitation/HeroQuoteSection";
import { CoupleSection } from "@/components/invitation/CoupleSection";
import { EventCountdownSection } from "@/components/invitation/EventCountdownSection";
import { LoveStorySection } from "@/components/invitation/LoveStorySection";
import { GallerySection } from "@/components/invitation/GallerySection";
import { RsvpSection } from "@/components/invitation/RsvpSection";
import { GiftSection } from "@/components/invitation/GiftSection";
import { FooterSection } from "@/components/invitation/FooterSection";

interface InvitationShellProps {
  config: WeddingConfig;
  guestName: string;
  invitationSide: InvitationSide;
  hasCustomGuestName: boolean;
}

export function InvitationShell({
  config,
  guestName,
  invitationSide,
  hasCustomGuestName,
}: InvitationShellProps) {
  const [isOpened, setIsOpened] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("beranda");
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Lock page scroll while cover envelope is closed
  useEffect(() => {
    if (!isOpened) {
      const previous = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = previous;
      };
    }
    return undefined;
  }, [isOpened]);

  // Track active section with IntersectionObserver for adaptive navigation
  useEffect(() => {
    if (!isOpened) return;

    const sectionIds = config.navigation.map((item) => item.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        const top = visible[0];
        if (top?.target.id) {
          setActiveSection(top.target.id);
        }
      },
      {
        rootMargin: "-25% 0px -55% 0px",
        threshold: [0.1, 0.35, 0.6],
      }
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [isOpened, config.navigation]);

  const startAudioSafely = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audioUnavailable) return;

    audio.volume = 0.5;
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    } else {
      setIsPlaying(true);
    }
  }, [audioUnavailable]);

  const handleOpenInvitation = useCallback(() => {
    // Mulai audio sinkron di dalam event klik user sebelum re-render/animasi cover
    startAudioSafely();
    setIsOpened(true);
  }, [startAudioSafely]);

  const handleToggleAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audioUnavailable) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    startAudioSafely();
  }, [audioUnavailable, isPlaying, startAudioSafely]);

  return (
    <MotionConfig reducedMotion="user">
      <audio
        ref={audioRef}
        src={config.site.audioSrc}
        loop
        preload="auto"
        playsInline
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onError={() => {
          setAudioUnavailable(true);
          setIsPlaying(false);
        }}
        onEnded={() => setIsPlaying(false)}
      />

      <CoverSection
        config={config}
        guestName={guestName}
        isOpen={isOpened}
        onOpen={handleOpenInvitation}
      />

      <div
        aria-hidden={!isOpened}
        className="min-h-dvh w-full bg-bg text-ink overflow-x-clip"
      >
        <Navigation
          config={config}
          activeSection={activeSection}
          isPlaying={isPlaying}
          audioUnavailable={audioUnavailable}
          onToggleAudio={handleToggleAudio}
        />

        <main>
          <HeroQuoteSection config={config} guestName={guestName} />
          <CoupleSection config={config} />
          <EventCountdownSection
            config={config}
            invitationSide={invitationSide}
          />
          <LoveStorySection config={config} />
          <GallerySection config={config} />
          <RsvpSection
            config={config}
            defaultGuestName={hasCustomGuestName ? guestName : ""}
          />
          <GiftSection config={config} />
        </main>

        <FooterSection config={config} />
      </div>
    </MotionConfig>
  );
}
