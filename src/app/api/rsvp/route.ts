import { NextRequest, NextResponse } from "next/server";
import { createRsvp, listRsvps } from "@/lib/rsvp-store";
import { rsvpInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const recentSubmissions = new Map<string, number>();
const COOLDOWN_MS = 5000;

function getClientKey(request: NextRequest, name: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "local";
  return `${ip}:${name.toLowerCase()}`;
}

export async function GET() {
  try {
    const result = await listRsvps();
    return NextResponse.json(
      {
        ok: true,
        entries: result.entries,
        summary: result.summary,
        mode: result.mode,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("[GET /api/rsvp]", error);
    return NextResponse.json(
      {
        ok: false,
        error: "Gagal memuat daftar ucapan. Silakan coba beberapa saat lagi.",
      },
      { status: 502 }
    );
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = rsvpInputSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        ok: false,
        error: firstIssue?.message || "Periksa kembali data yang Anda isi.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  // Honeypot triggered: silently accept without saving
  if (parsed.data.website.trim().length > 0) {
    return NextResponse.json(
      {
        ok: true,
        entry: {
          id: `ignored-${Date.now()}`,
          name: parsed.data.name,
          attendance: parsed.data.attendance,
          guests: parsed.data.guests,
          message: parsed.data.message,
          createdAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  }

  const clientKey = getClientKey(request, parsed.data.name);
  const now = Date.now();
  const lastSubmitted = recentSubmissions.get(clientKey);
  if (lastSubmitted && now - lastSubmitted < COOLDOWN_MS) {
    return NextResponse.json(
      {
        ok: false,
        error: "Ucapan Anda baru saja terkirim. Mohon tunggu beberapa detik.",
      },
      { status: 429 }
    );
  }

  try {
    const { entry, mode } = await createRsvp(parsed.data);
    recentSubmissions.set(clientKey, now);

    // Opportunistic cleanup for old cooldown keys
    if (recentSubmissions.size > 500) {
      for (const [key, ts] of recentSubmissions.entries()) {
        if (now - ts > COOLDOWN_MS * 4) {
          recentSubmissions.delete(key);
        }
      }
    }

    return NextResponse.json(
      {
        ok: true,
        entry,
        mode,
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("[POST /api/rsvp]", error);
    return NextResponse.json(
      {
        ok: false,
        error: "Gagal menyimpan konfirmasi kehadiran. Silakan coba lagi.",
      },
      { status: 502 }
    );
  }
}
