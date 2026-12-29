import { WEDDING_CONFIG, type WeddingConfig } from "@/config/wedding";
import type { EditableWeddingSettings } from "@/lib/settings-validation";

export type SettingsStorageMode = "supabase" | "mock";

const SETTINGS_ROW_ID = "default";

const globalForSettings = globalThis as typeof globalThis & {
  __weddingSettingsOverride?: Partial<EditableWeddingSettings> | null;
  __weddingSettingsUpdatedAt?: string | null;
};

export function getSupabaseConfig(): { url: string; serviceRoleKey: string } | null {
  const url = (
    process.env.SUPABASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    ""
  ).replace(/\/+$/, "");
  const serviceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    "";
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey };
}

export function isPublishableSupabaseKey(key: string): boolean {
  if (key.startsWith("sb_publishable_")) {
    return true;
  }
  const parts = key.split(".");
  if (parts.length === 3 && parts[1]) {
    try {
      const payload = JSON.parse(
        Buffer.from(parts[1], "base64url").toString("utf8")
      ) as { role?: string };
      return payload.role === "anon";
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Builds auth headers compatible with BOTH Supabase's new opaque `sb_secret_`
 * keys (apikey-only, never in Authorization Bearer) and legacy `service_role` JWTs.
 */
export function getSupabaseAuthHeaders(
  serviceRoleKey: string
): Record<string, string> {
  if (serviceRoleKey.startsWith("sb_secret_")) {
    return {
      apikey: serviceRoleKey,
    };
  }
  return {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export function mergeWeddingConfig(
  override: Partial<EditableWeddingSettings> | null | undefined
): WeddingConfig {
  if (!override || typeof override !== "object") {
    return WEDDING_CONFIG;
  }

  const base = WEDDING_CONFIG;

  return {
    ...base,
    site: {
      ...base.site,
      ...(override.site ?? {}),
      audioSrc: override.site?.audioSrc || base.site.audioSrc,
    },
    date: {
      ...base.date,
      ...(override.date ?? {}),
    },
    cover: {
      ...base.cover,
      ...(override.cover ?? {}),
      imageSrc: override.cover?.imageSrc || base.cover.imageSrc,
    },
    hero: {
      ...base.hero,
      ...(override.hero ?? {}),
      imageSrc: override.hero?.imageSrc || base.hero.imageSrc,
    },
    quote: {
      ...base.quote,
      ...(override.quote ?? {}),
    },
    couple: {
      ...base.couple,
      heading: override.couple?.heading ?? base.couple.heading,
      intro: override.couple?.intro ?? base.couple.intro,
      groom: {
        ...base.couple.groom,
        ...(override.couple?.groom ?? {}),
        photo: override.couple?.groom?.photo || base.couple.groom.photo,
      },
      bride: {
        ...base.couple.bride,
        ...(override.couple?.bride ?? {}),
        photo: override.couple?.bride?.photo || base.couple.bride.photo,
      },
    },
    events: {
      ...base.events,
      heading: override.events?.heading ?? base.events.heading,
      intro: override.events?.intro ?? base.events.intro,
      defaultSide: override.events?.defaultSide ?? base.events.defaultSide,
      showAkadForBride:
        override.events?.showAkadForBride ?? base.events.showAkadForBride,
      showAkadForGroom:
        override.events?.showAkadForGroom ?? base.events.showAkadForGroom,
      items:
        Array.isArray(override.events?.items) && override.events.items.length > 0
          ? override.events.items.map((item, idx) => {
              const fallback = base.events.items[idx] ?? base.events.items[0]!;
              return {
                ...fallback,
                ...item,
                mapsUrl: item.mapsUrl || fallback.mapsUrl,
              };
            })
          : base.events.items,
      groomReception: override.events?.groomReception
        ? {
            ...base.events.groomReception,
            ...override.events.groomReception,
            mapsUrl:
              override.events.groomReception.mapsUrl ||
              base.events.groomReception.mapsUrl,
          }
        : base.events.groomReception,
    },
    story: {
      ...base.story,
      heading: override.story?.heading ?? base.story.heading,
      intro: override.story?.intro ?? base.story.intro,
      items: Array.isArray(override.story?.items)
        ? override.story.items
        : base.story.items,
    },
    gallery: {
      ...base.gallery,
      heading: override.gallery?.heading ?? base.gallery.heading,
      intro: override.gallery?.intro ?? base.gallery.intro,
      photos: Array.isArray(override.gallery?.photos)
        ? override.gallery.photos
        : base.gallery.photos,
    },
    photoFilter: {
      ...base.photoFilter,
      ...(override.photoFilter ?? {}),
    },
    gift: {
      ...base.gift,
      heading: override.gift?.heading ?? base.gift.heading,
      description: override.gift?.description ?? base.gift.description,
      accounts: Array.isArray(override.gift?.accounts)
        ? override.gift.accounts
        : base.gift.accounts,
      qris: {
        ...base.gift.qris,
        ...(override.gift?.qris ?? {}),
        imageSrc: override.gift?.qris?.imageSrc || base.gift.qris.imageSrc,
      },
      physicalAddress: {
        ...base.gift.physicalAddress,
        ...(override.gift?.physicalAddress ?? {}),
      },
    },
    footer: {
      ...base.footer,
      ...(override.footer ?? {}),
    },
  };
}

export function extractEditableSettings(
  config: WeddingConfig
): EditableWeddingSettings {
  return {
    site: {
      monogram: config.site.monogram,
      coupleShortName: config.site.coupleShortName,
      title: config.site.title,
      description: config.site.description,
      city: config.site.city,
      audioSrc: config.site.audioSrc,
    },
    date: {
      primaryIso: config.date.primaryIso,
      displayDay: config.date.displayDay,
      displayDate: config.date.displayDate,
      displayShort: config.date.displayShort,
      locationShort: config.date.locationShort,
    },
    cover: {
      eyebrow: config.cover.eyebrow,
      guestPrefix: config.cover.guestPrefix,
      openButtonLabel: config.cover.openButtonLabel,
      note: config.cover.note,
      imageSrc: config.cover.imageSrc,
    },
    hero: {
      eyebrow: config.hero.eyebrow,
      summary: config.hero.summary,
      imageSrc: config.hero.imageSrc,
      caption: config.hero.caption,
    },
    quote: {
      text: config.quote.text,
      source: config.quote.source,
    },
    couple: {
      heading: config.couple.heading,
      intro: config.couple.intro,
      groom: {
        ...config.couple.groom,
        instagramHandle: config.couple.groom.instagramHandle ?? "",
        instagramUrl: config.couple.groom.instagramUrl ?? "",
      },
      bride: {
        ...config.couple.bride,
        instagramHandle: config.couple.bride.instagramHandle ?? "",
        instagramUrl: config.couple.bride.instagramUrl ?? "",
      },
    },
    events: {
      heading: config.events.heading,
      intro: config.events.intro,
      defaultSide: config.events.defaultSide,
      showAkadForBride: config.events.showAkadForBride,
      showAkadForGroom: config.events.showAkadForGroom,
      items: config.events.items.map((item) => ({
        ...item,
        notes: item.notes ?? "",
      })),
      groomReception: {
        ...config.events.groomReception,
        notes: config.events.groomReception.notes ?? "",
      },
    },
    story: {
      heading: config.story.heading,
      intro: config.story.intro,
      items: config.story.items.map((item) => ({ ...item })),
    },
    gallery: {
      heading: config.gallery.heading,
      intro: config.gallery.intro,
      photos: config.gallery.photos.map((photo) => ({ ...photo })),
    },
    photoFilter: { ...config.photoFilter },
    gift: {
      heading: config.gift.heading,
      description: config.gift.description,
      accounts: config.gift.accounts.map((acc) => ({ ...acc })),
      qris: { ...config.gift.qris },
      physicalAddress: { ...config.gift.physicalAddress },
    },
    footer: { ...config.footer },
  };
}

export async function getWeddingConfigWithMeta(): Promise<{
  config: WeddingConfig;
  mode: SettingsStorageMode;
  updatedAt: string | null;
}> {
  const supabase = getSupabaseConfig();

  if (!supabase) {
    return {
      config: mergeWeddingConfig(globalForSettings.__weddingSettingsOverride),
      mode: "mock",
      updatedAt: globalForSettings.__weddingSettingsUpdatedAt ?? null,
    };
  }

  try {
    const endpoint = `${supabase.url}/rest/v1/wedding_settings?id=eq.${SETTINGS_ROW_ID}&select=data,updated_at`;
    const response = await fetch(endpoint, {
      method: "GET",
      cache: "no-store",
      headers: {
        ...getSupabaseAuthHeaders(supabase.serviceRoleKey),
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      console.warn(
        `[settings-store] Supabase GET wedding_settings status ${response.status}; fallback to default config.`
      );
      return {
        config: WEDDING_CONFIG,
        mode: "supabase",
        updatedAt: null,
      };
    }

    const rows = (await response.json()) as Array<{
      data?: Partial<EditableWeddingSettings> | null;
      updated_at?: string | null;
    }>;

    const firstRow = rows[0];
    return {
      config: mergeWeddingConfig(firstRow?.data ?? null),
      mode: "supabase",
      updatedAt: firstRow?.updated_at ?? null,
    };
  } catch (error) {
    console.warn(
      "[settings-store] Gagal menghubungi Supabase, fallback ke config default:",
      error
    );
    return {
      config: WEDDING_CONFIG,
      mode: "supabase",
      updatedAt: null,
    };
  }
}

export async function getWeddingConfig(): Promise<WeddingConfig> {
  const result = await getWeddingConfigWithMeta();
  return result.config;
}

export async function saveWeddingSettings(
  settings: EditableWeddingSettings
): Promise<{
  config: WeddingConfig;
  mode: SettingsStorageMode;
  updatedAt: string;
}> {
  const nowIso = new Date().toISOString();
  const supabase = getSupabaseConfig();

  if (!supabase) {
    globalForSettings.__weddingSettingsOverride = settings;
    globalForSettings.__weddingSettingsUpdatedAt = nowIso;
    return {
      config: mergeWeddingConfig(settings),
      mode: "mock",
      updatedAt: nowIso,
    };
  }

  if (isPublishableSupabaseKey(supabase.serviceRoleKey)) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY masih berisi Publishable key (sb_publishable_...). Ganti dengan Secret key (sb_secret_...) atau legacy service_role key dari Supabase Dashboard -> Project Settings -> API Keys."
    );
  }

  const endpoint = `${supabase.url}/rest/v1/wedding_settings?on_conflict=id`;
  const response = await fetch(endpoint, {
    method: "POST",
    cache: "no-store",
    headers: {
      ...getSupabaseAuthHeaders(supabase.serviceRoleKey),
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=representation",
    },
    body: JSON.stringify({
      id: SETTINGS_ROW_ID,
      data: settings,
      updated_at: nowIso,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Supabase gagal menyimpan pengaturan (${response.status}): ${detail || "Pastikan tabel wedding_settings sudah dibuat dari supabase/schema.sql."}`
    );
  }

  return {
    config: mergeWeddingConfig(settings),
    mode: "supabase",
    updatedAt: nowIso,
  };
}

export async function resetWeddingSettings(): Promise<{
  config: WeddingConfig;
  mode: SettingsStorageMode;
  updatedAt: string;
}> {
  const nowIso = new Date().toISOString();
  const supabase = getSupabaseConfig();

  if (!supabase) {
    globalForSettings.__weddingSettingsOverride = null;
    globalForSettings.__weddingSettingsUpdatedAt = nowIso;
    return {
      config: WEDDING_CONFIG,
      mode: "mock",
      updatedAt: nowIso,
    };
  }

  const endpoint = `${supabase.url}/rest/v1/wedding_settings?on_conflict=id`;
  const response = await fetch(endpoint, {
    method: "POST",
    cache: "no-store",
    headers: {
      ...getSupabaseAuthHeaders(supabase.serviceRoleKey),
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=representation",
    },
    body: JSON.stringify({
      id: SETTINGS_ROW_ID,
      data: {},
      updated_at: nowIso,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Supabase gagal mereset pengaturan (${response.status}): ${detail}`
    );
  }

  return {
    config: WEDDING_CONFIG,
    mode: "supabase",
    updatedAt: nowIso,
  };
}
