import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminRole } from "@/lib/admin-auth";
import {
  getSupabaseAuthHeaders,
  getSupabaseConfig,
  isPublishableSupabaseKey,
} from "@/lib/settings-store";

export const dynamic = "force-dynamic";

const BUCKET_NAME = "wedding-media";
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_AUDIO_BYTES = 20 * 1024 * 1024; // 20 MB

const IMAGE_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/svg+xml": "svg",
};

const AUDIO_MIME_TO_EXT: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/m4a": "m4a",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
};

const ALLOWED_FOLDERS = [
  "cover",
  "hero",
  "couple",
  "gallery",
  "qris",
  "audio",
] as const;

const uploadRequestSchema = z.object({
  kind: z.enum(["image", "audio"]),
  folder: z.enum(ALLOWED_FOLDERS),
  fileName: z.string().trim().min(1).max(200),
  contentType: z.string().trim().min(1).max(120),
  fileSize: z.number().int().positive(),
});

function inferExtension(
  kind: "image" | "audio",
  contentType: string,
  fileName: string
): { ext: string; normalizedMime: string } | null {
  const mime = contentType.toLowerCase().split(";")[0]?.trim() ?? "";

  if (kind === "image") {
    const ext = IMAGE_MIME_TO_EXT[mime];
    if (ext) return { ext, normalizedMime: mime === "image/jpg" ? "image/jpeg" : mime };

    const fileExt = fileName.split(".").pop()?.toLowerCase();
    if (fileExt === "jpg" || fileExt === "jpeg") {
      return { ext: "jpg", normalizedMime: "image/jpeg" };
    }
    if (fileExt === "png") return { ext: "png", normalizedMime: "image/png" };
    if (fileExt === "webp") return { ext: "webp", normalizedMime: "image/webp" };
    if (fileExt === "avif") return { ext: "avif", normalizedMime: "image/avif" };
    if (fileExt === "svg") return { ext: "svg", normalizedMime: "image/svg+xml" };
    return null;
  }

  const ext = AUDIO_MIME_TO_EXT[mime];
  if (ext) {
    return {
      ext,
      normalizedMime: mime === "audio/mp3" ? "audio/mpeg" : mime,
    };
  }

  const fileExt = fileName.split(".").pop()?.toLowerCase();
  if (fileExt === "mp3") return { ext: "mp3", normalizedMime: "audio/mpeg" };
  if (fileExt === "m4a") return { ext: "m4a", normalizedMime: "audio/mp4" };
  if (fileExt === "ogg") return { ext: "ogg", normalizedMime: "audio/ogg" };
  if (fileExt === "wav") return { ext: "wav", normalizedMime: "audio/wav" };
  return null;
}

async function ensureSupabaseBucket(supabase: {
  url: string;
  serviceRoleKey: string;
}): Promise<void> {
  const response = await fetch(`${supabase.url}/storage/v1/bucket`, {
    method: "POST",
    cache: "no-store",
    headers: {
      ...getSupabaseAuthHeaders(supabase.serviceRoleKey),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id: BUCKET_NAME,
      name: BUCKET_NAME,
      public: true,
      file_size_limit: MAX_AUDIO_BYTES,
    }),
  });

  // 200/201 created, 400/409 already exists — ignore already exists errors
  if (response.ok || response.status === 409) {
    return;
  }

  const bodyText = await response.text().catch(() => "");
  if (bodyText.toLowerCase().includes("already exists")) {
    return;
  }

  console.warn(
    `[upload] Bucket check status ${response.status}: ${bodyText}`
  );
}

export async function POST(request: NextRequest) {
  const role = getAdminRole(request);
  if (!role) {
    return NextResponse.json(
      { ok: false, error: "Sesi admin tidak valid. Silakan masuk ulang." },
      { status: 401 }
    );
  }
  if (role !== "super") {
    return NextResponse.json(
      { ok: false, error: "Hanya Super Admin yang dapat mengunggah media." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Permintaan upload tidak valid." },
      { status: 400 }
    );
  }

  const parsed = uploadRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Metadata file tidak valid." },
      { status: 400 }
    );
  }

  const { kind, folder, fileName, contentType, fileSize } = parsed.data;
  const maxBytes = kind === "image" ? MAX_IMAGE_BYTES : MAX_AUDIO_BYTES;
  if (fileSize > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return NextResponse.json(
      {
        ok: false,
        error: `Ukuran file melebihi batas maksimal ${maxMb} MB.`,
      },
      { status: 400 }
    );
  }

  const detected = inferExtension(kind, contentType, fileName);
  if (!detected) {
    return NextResponse.json(
      {
        ok: false,
        error:
          kind === "image"
            ? "Format foto didukung: JPG, PNG, WebP, AVIF, atau SVG."
            : "Format musik didukung: MP3, M4A, OGG, atau WAV.",
      },
      { status: 400 }
    );
  }

  const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${detected.ext}`;
  const objectPath = `${folder}/${uniqueName}`;

  const supabase = getSupabaseConfig();

  if (supabase) {
    if (isPublishableSupabaseKey(supabase.serviceRoleKey)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "SUPABASE_SERVICE_ROLE_KEY masih berisi Publishable key (sb_publishable_...). Ganti dengan Secret key (sb_secret_...) atau legacy service_role key dari Supabase Dashboard -> Project Settings -> API Keys.",
        },
        { status: 500 }
      );
    }

    try {
      await ensureSupabaseBucket(supabase);

      const signEndpoint = `${supabase.url}/storage/v1/object/upload/sign/${BUCKET_NAME}/${objectPath}`;
      const signRes = await fetch(signEndpoint, {
        method: "POST",
        cache: "no-store",
        headers: {
          ...getSupabaseAuthHeaders(supabase.serviceRoleKey),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });

      if (!signRes.ok) {
        const detail = await signRes.text().catch(() => "");
        throw new Error(
          `Gagal membuat URL upload Supabase (${signRes.status}): ${detail || "Pastikan Storage aktif di proyek Supabase Anda."}`
        );
      }

      const signPayload = (await signRes.json()) as { url?: string };
      if (!signPayload.url) {
        throw new Error("Supabase tidak mengembalikan URL upload bertanda tangan.");
      }

      const uploadUrl = signPayload.url.startsWith("http")
        ? signPayload.url
        : `${supabase.url}/storage/v1${signPayload.url.startsWith("/") ? "" : "/"}${signPayload.url}`;

      const publicUrl = `${supabase.url}/storage/v1/object/public/${BUCKET_NAME}/${objectPath}`;

      return NextResponse.json(
        {
          ok: true,
          mode: "supabase",
          uploadUrl,
          publicUrl,
          contentType: detected.normalizedMime,
        },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    } catch (error) {
      console.error("[POST /api/admin/upload]", error);
      return NextResponse.json(
        {
          ok: false,
          error:
            error instanceof Error
              ? error.message
              : "Gagal menyiapkan upload ke Supabase Storage.",
        },
        { status: 502 }
      );
    }
  }

  // Fallback lokal saat pengembangan tanpa Supabase
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      {
        ok: false,
        error:
          "SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi untuk fitur upload di produksi (Vercel).",
      },
      { status: 503 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      mode: "local",
      uploadUrl: `/api/admin/upload/local?path=${encodeURIComponent(objectPath)}`,
      publicUrl: `/uploads/${objectPath}`,
      contentType: detected.normalizedMime,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
