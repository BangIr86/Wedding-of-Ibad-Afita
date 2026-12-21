import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  attachAdminSessionCookie,
  clearAdminSessionCookies,
  getConfiguredAdminPin,
  isAdminAuthenticated,
  safePinCompare,
} from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const pinSchema = z.object({
  pin: z.string().trim().min(1, "PIN wajib diisi.").max(64),
});

export async function GET(request: NextRequest) {
  const configuredPin = getConfiguredAdminPin();
  if (!configuredPin) {
    return NextResponse.json(
      {
        ok: true,
        configured: false,
        authenticated: false,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      configured: true,
      authenticated: isAdminAuthenticated(request),
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: NextRequest) {
  const configuredPin = getConfiguredAdminPin();
  if (!configuredPin) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        error:
          "GENERATOR_PIN / ADMIN_PIN belum dikonfigurasi di server (.env.local atau Vercel Environment Variables).",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = pinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || "PIN tidak valid." },
      { status: 400 }
    );
  }

  if (!safePinCompare(parsed.data.pin, configuredPin)) {
    return NextResponse.json(
      { ok: false, error: "PIN tidak sesuai. Silakan periksa kembali." },
      { status: 401 }
    );
  }

  const response = NextResponse.json(
    { ok: true, configured: true, authenticated: true },
    { status: 200 }
  );
  attachAdminSessionCookie(response, configuredPin);
  return response;
}

export async function DELETE() {
  const response = NextResponse.json(
    { ok: true, authenticated: false },
    { status: 200 }
  );
  clearAdminSessionCookies(response);
  return response;
}
