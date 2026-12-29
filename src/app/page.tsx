import type { Metadata } from "next";
import { getWeddingConfig } from "@/lib/settings-store";
import {
  getReceptionForSide,
  resolveInvitationSide,
} from "@/lib/invitation-side";
import { sanitizeGuestName } from "@/lib/validation";
import { InvitationShell } from "@/components/invitation/InvitationShell";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  searchParams,
}: HomePageProps): Promise<Metadata> {
  const [params, config] = await Promise.all([
    searchParams,
    getWeddingConfig(),
  ]);

  const rawTo = params.to;
  const guestName = sanitizeGuestName(rawTo);
  const invitationSide = resolveInvitationSide(
    params.side,
    config.events.defaultSide
  );
  const reception = getReceptionForSide(config, invitationSide);
  const hasCustomGuest =
    typeof rawTo === "string"
      ? rawTo.trim().length > 0 && guestName !== config.site.defaultGuestName
      : Array.isArray(rawTo) &&
        Boolean(rawTo[0]?.trim()) &&
        guestName !== config.site.defaultGuestName;

  const title = hasCustomGuest
    ? `Undangan Pernikahan ${config.site.coupleShortName} — Untuk ${guestName}`
    : config.site.title;

  const venueHint = reception?.venueName ? ` di ${reception.venueName}` : ` di ${config.site.city}`;

  const description = hasCustomGuest
    ? `Kepada Yth. ${guestName}, kami mengundang Anda untuk hadir dan memberikan doa restu pada pernikahan ${config.couple.groom.fullName} & ${config.couple.bride.fullName}${venueHint}.`
    : config.site.description;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      locale: "id_ID",
      siteName: config.site.title,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const [params, config] = await Promise.all([
    searchParams,
    getWeddingConfig(),
  ]);

  const rawTo = params.to;
  const guestName = sanitizeGuestName(rawTo);
  const invitationSide = resolveInvitationSide(
    params.side,
    config.events.defaultSide
  );
  const hasCustomGuestName =
    (typeof rawTo === "string" && rawTo.trim().length > 0) ||
    (Array.isArray(rawTo) && Boolean(rawTo[0]?.trim()));

  return (
    <InvitationShell
      config={config}
      guestName={guestName}
      invitationSide={invitationSide}
      hasCustomGuestName={
        hasCustomGuestName && guestName !== config.site.defaultGuestName
      }
    />
  );
}
