import type {
  InvitationSide,
  WeddingConfig,
  WeddingEventItem,
} from "@/config/wedding";

export function resolveInvitationSide(
  rawSide: string | string[] | undefined,
  defaultSide: InvitationSide
): InvitationSide {
  const raw = (Array.isArray(rawSide) ? rawSide[0] : rawSide)
    ?.trim()
    .toLowerCase();

  if (!raw) return defaultSide;

  if (raw === "pria" || raw === "groom" || raw === "ibad" || raw === "cowok") {
    return "groom";
  }
  if (raw === "wanita" || raw === "bride" || raw === "afita" || raw === "cewek") {
    return "bride";
  }

  return defaultSide;
}

export function getSideQueryValue(side: InvitationSide): "pria" | "wanita" {
  return side === "groom" ? "pria" : "wanita";
}

export function getReceptionForSide(
  config: WeddingConfig,
  side: InvitationSide
): WeddingEventItem | null {
  if (side === "groom") {
    return config.events.groomReception;
  }
  return config.events.items[1] ?? config.events.items[0] ?? null;
}

export function getVisibleEventsForSide(
  config: WeddingConfig,
  side: InvitationSide
): WeddingEventItem[] {
  const akad = config.events.items[0];
  const reception = getReceptionForSide(config, side);
  const showAkad =
    side === "groom"
      ? config.events.showAkadForGroom
      : config.events.showAkadForBride;

  const visible: WeddingEventItem[] = [];
  if (showAkad && akad) {
    visible.push(akad);
  }
  if (reception) {
    visible.push(reception);
  }

  // Fallback jika keduanya kosong
  if (visible.length === 0 && akad) {
    visible.push(akad);
  }

  return visible;
}

export function getCountdownTargetIsoForSide(
  config: WeddingConfig,
  side: InvitationSide
): string {
  const showAkad =
    side === "groom"
      ? config.events.showAkadForGroom
      : config.events.showAkadForBride;

  if (!showAkad) {
    const reception = getReceptionForSide(config, side);
    if (reception?.startIso) {
      return reception.startIso;
    }
  }

  return config.date.primaryIso;
}
