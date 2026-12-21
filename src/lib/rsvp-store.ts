import {
  ATTENDANCE_OPTIONS,
  computeRsvpSummary,
  neutralizeFormulaInjection,
  sanitizePlainText,
  type AttendanceStatus,
  type RsvpEntry,
  type RsvpSummary,
  type RsvpValidated,
} from "@/lib/validation";
import { getSupabaseConfig } from "@/lib/settings-store";

export type RsvpStorageMode = "supabase" | "sheets" | "mock";

const INITIAL_MOCK_ENTRIES: RsvpEntry[] = [
  {
    id: "mock-1",
    name: "Budi Santoso",
    attendance: "Hadir",
    guests: 2,
    message:
      "Selamat menempuh hidup baru Ibad & Afita. Semoga menjadi keluarga yang hangat, rukun, dan penuh keberkahan di Bojonegoro.",
    createdAt: "2027-06-05T09:15:00.000Z",
  },
  {
    id: "mock-2",
    name: "Rina Wulandari",
    attendance: "Hadir",
    guests: 1,
    message:
      "Turut berbahagia untuk Mbak Afita dan Mas Ibad! InsyaAllah hadir di acara resepsi, semoga lancar sampai hari H.",
    createdAt: "2027-06-04T14:30:00.000Z",
  },
  {
    id: "mock-3",
    name: "Dimas Pratama",
    attendance: "Masih Ragu",
    guests: 2,
    message:
      "Selamat ya Mas Ibad & Mbak Afita! Sedang menyesuaikan jadwal dinas di luar kota, semoga bisa menyempatkan hadir.",
    createdAt: "2027-06-03T11:20:00.000Z",
  },
  {
    id: "mock-4",
    name: "Siti Rahmawati",
    attendance: "Tidak Hadir",
    guests: 0,
    message:
      "Mohon maaf belum bisa hadir langsung karena masih di luar pulau. Doa terbaik selalu menyertai langkah kalian berdua.",
    createdAt: "2027-06-02T16:45:00.000Z",
  },
];

const globalForRsvp = globalThis as typeof globalThis & {
  __weddingMockRsvps?: RsvpEntry[];
};

function getMockStore(): RsvpEntry[] {
  if (!globalForRsvp.__weddingMockRsvps) {
    globalForRsvp.__weddingMockRsvps = [...INITIAL_MOCK_ENTRIES];
  }
  return globalForRsvp.__weddingMockRsvps;
}

export function isAppsScriptConfigured(): boolean {
  return Boolean(process.env.APPS_SCRIPT_URL?.trim());
}

function getAppsScriptConfig(): { url: string; secret: string } | null {
  const url = process.env.APPS_SCRIPT_URL?.trim();
  if (!url) return null;
  const secret = process.env.APPS_SCRIPT_SECRET?.trim() ?? "";
  return { url, secret };
}

function normalizeRemoteEntry(raw: unknown): RsvpEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;

  const name = sanitizePlainText(String(item.name ?? ""), 80);
  const message = sanitizePlainText(String(item.message ?? ""), 500);
  if (!name || !message) return null;

  const rawAttendance = String(item.attendance ?? "Hadir");
  const attendance: AttendanceStatus = ATTENDANCE_OPTIONS.includes(
    rawAttendance as AttendanceStatus
  )
    ? (rawAttendance as AttendanceStatus)
    : "Hadir";

  const parsedGuests = Number(item.guests ?? 0);
  const guests =
    attendance === "Tidak Hadir"
      ? 0
      : Number.isFinite(parsedGuests)
        ? Math.max(0, Math.min(4, Math.trunc(parsedGuests)))
        : 1;

  const rawCreatedAt = item.createdAt ?? item.created_at;
  const createdAt =
    typeof rawCreatedAt === "string" && rawCreatedAt.trim()
      ? rawCreatedAt
      : new Date().toISOString();

  const id =
    typeof item.id === "string" && item.id.trim()
      ? item.id
      : `rsvp-${createdAt}-${name.slice(0, 8)}`;

  return {
    id,
    name: name.replace(/^'/, ""),
    attendance,
    guests,
    message: message.replace(/^'/, ""),
    createdAt,
  };
}

export async function listRsvps(): Promise<{
  entries: RsvpEntry[];
  summary: RsvpSummary;
  mode: RsvpStorageMode;
}> {
  const supabase = getSupabaseConfig();
  if (supabase) {
    const endpoint = `${supabase.url}/rest/v1/rsvp_entries?select=id,name,attendance,guests,message,created_at&order=created_at.desc&limit=300`;
    const response = await fetch(endpoint, {
      method: "GET",
      cache: "no-store",
      headers: {
        apikey: supabase.serviceRoleKey,
        Authorization: `Bearer ${supabase.serviceRoleKey}`,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Supabase GET rsvp_entries gagal (${response.status}).`);
    }

    const rows = (await response.json()) as unknown[];
    const entries = Array.isArray(rows)
      ? rows
          .map(normalizeRemoteEntry)
          .filter((entry): entry is RsvpEntry => entry !== null)
      : [];

    return {
      entries,
      summary: computeRsvpSummary(entries),
      mode: "supabase",
    };
  }

  const appsScript = getAppsScriptConfig();
  if (appsScript) {
    const endpoint = new URL(appsScript.url);
    if (appsScript.secret) {
      endpoint.searchParams.set("secret", appsScript.secret);
    }

    const response = await fetch(endpoint.toString(), {
      method: "GET",
      cache: "no-store",
      redirect: "follow",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Apps Script GET gagal dengan status ${response.status}.`);
    }

    const payload = (await response.json()) as {
      ok?: boolean;
      error?: string;
      entries?: unknown[];
    };

    if (payload.ok === false) {
      throw new Error(payload.error || "Apps Script menolak permintaan.");
    }

    const entries = Array.isArray(payload.entries)
      ? payload.entries
          .map(normalizeRemoteEntry)
          .filter((entry): entry is RsvpEntry => entry !== null)
      : [];

    return {
      entries,
      summary: computeRsvpSummary(entries),
      mode: "sheets",
    };
  }

  const entries = [...getMockStore()];
  return {
    entries,
    summary: computeRsvpSummary(entries),
    mode: "mock",
  };
}

export async function createRsvp(input: RsvpValidated): Promise<{
  entry: RsvpEntry;
  mode: RsvpStorageMode;
}> {
  const cleanName = sanitizePlainText(input.name, 80);
  const cleanMessage = sanitizePlainText(input.message, 500);

  const supabase = getSupabaseConfig();
  if (supabase) {
    const endpoint = `${supabase.url}/rest/v1/rsvp_entries`;
    const response = await fetch(endpoint, {
      method: "POST",
      cache: "no-store",
      headers: {
        apikey: supabase.serviceRoleKey,
        Authorization: `Bearer ${supabase.serviceRoleKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        name: cleanName,
        attendance: input.attendance,
        guests: input.guests,
        message: cleanMessage,
      }),
    });

    if (!response.ok) {
      throw new Error(`Supabase POST rsvp_entries gagal (${response.status}).`);
    }

    const rows = (await response.json()) as unknown[];
    const normalized = normalizeRemoteEntry(rows[0]) ?? {
      id: `supabase-${Date.now()}`,
      name: cleanName,
      attendance: input.attendance,
      guests: input.guests,
      message: cleanMessage,
      createdAt: new Date().toISOString(),
    };

    return { entry: normalized, mode: "supabase" };
  }

  const appsScript = getAppsScriptConfig();
  if (appsScript) {
    const response = await fetch(appsScript.url, {
      method: "POST",
      cache: "no-store",
      redirect: "follow",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        secret: appsScript.secret,
        name: neutralizeFormulaInjection(cleanName),
        attendance: input.attendance,
        guests: input.guests,
        message: neutralizeFormulaInjection(cleanMessage),
      }),
    });

    if (!response.ok) {
      throw new Error(`Apps Script POST gagal dengan status ${response.status}.`);
    }

    const payload = (await response.json()) as {
      ok?: boolean;
      error?: string;
      entry?: unknown;
    };

    if (payload.ok === false) {
      throw new Error(payload.error || "Apps Script gagal menyimpan data.");
    }

    const normalized = normalizeRemoteEntry(payload.entry) ?? {
      id: `sheets-${Date.now()}`,
      name: cleanName,
      attendance: input.attendance,
      guests: input.guests,
      message: cleanMessage,
      createdAt: new Date().toISOString(),
    };

    return { entry: normalized, mode: "sheets" };
  }

  const entry: RsvpEntry = {
    id: `mock-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    attendance: input.attendance,
    guests: input.guests,
    message: cleanMessage,
    createdAt: new Date().toISOString(),
  };

  const store = getMockStore();
  store.unshift(entry);
  return { entry, mode: "mock" };
}

export async function deleteRsvpById(
  id: string
): Promise<{ deleted: boolean; mode: RsvpStorageMode }> {
  const cleanId = id.trim();
  if (!cleanId) {
    throw new Error("ID ucapan tidak valid.");
  }

  const supabase = getSupabaseConfig();
  if (supabase) {
    const endpoint = `${supabase.url}/rest/v1/rsvp_entries?id=eq.${encodeURIComponent(cleanId)}`;
    const response = await fetch(endpoint, {
      method: "DELETE",
      cache: "no-store",
      headers: {
        apikey: supabase.serviceRoleKey,
        Authorization: `Bearer ${supabase.serviceRoleKey}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Supabase DELETE rsvp_entries gagal (${response.status}).`);
    }

    return { deleted: true, mode: "supabase" };
  }

  if (isAppsScriptConfigured()) {
    throw new Error(
      "Penghapusan langsung tidak tersedia di mode Google Sheets. Hapus baris langsung dari spreadsheet Google Sheets atau aktifkan Supabase."
    );
  }

  const store = getMockStore();
  const next = store.filter((item) => item.id !== cleanId);
  const deleted = next.length !== store.length;
  globalForRsvp.__weddingMockRsvps = next;
  return { deleted, mode: "mock" };
}
