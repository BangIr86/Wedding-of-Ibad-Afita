import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getAdminRole } from "@/lib/admin-auth";
import { isSupabaseConfigured } from "@/lib/settings-store";

export const dynamic = "force-dynamic";

const SAFE_OBJECT_PATH =
  /^(cover|hero|couple|gallery|qris|audio)\/[0-9]+-[a-f0-9]+\.(jpg|png|webp|avif|svg|mp3|m4a|ogg|wav)$/;
const MAX_LOCAL_BYTES = 20 * 1024 * 1024;

export async function PUT(request: NextRequest) {
  const role = getAdminRole(request);
  if (!role) {
    return NextResponse.json(
      { ok: false, error: "Sesi admin tidak valid." },
      { status: 401 }
    );
  }
  if (role !== "super") {
    return NextResponse.json(
      { ok: false, error: "Hanya Super Admin yang dapat mengunggah media." },
      { status: 403 }
    );
  }

  if (process.env.NODE_ENV === "production" || isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Upload lokal hanya tersedia pada mode pengembangan." },
      { status: 403 }
    );
  }

  const relPath = request.nextUrl.searchParams.get("path")?.trim() ?? "";
  if (!SAFE_OBJECT_PATH.test(relPath)) {
    return NextResponse.json(
      { ok: false, error: "Path file tujuan tidak valid." },
      { status: 400 }
    );
  }

  const arrayBuffer = await request.arrayBuffer();
  if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > MAX_LOCAL_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Ukuran file tidak valid (maksimal 20 MB)." },
      { status: 400 }
    );
  }

  const uploadsRoot = path.resolve(process.cwd(), "public", "uploads");
  const destination = path.resolve(uploadsRoot, relPath);
  if (!destination.startsWith(`${uploadsRoot}${path.sep}`)) {
    return NextResponse.json(
      { ok: false, error: "Lokasi penyimpanan tidak diizinkan." },
      { status: 400 }
    );
  }

  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, Buffer.from(arrayBuffer));

  return NextResponse.json(
    { ok: true, publicUrl: `/uploads/${relPath}` },
    { status: 200 }
  );
}
