"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import { CheckCircle2, Loader2, Music2, Upload } from "lucide-react";

export type UploadFolder =
  | "cover"
  | "hero"
  | "couple"
  | "gallery"
  | "qris"
  | "audio";

interface MediaUploadFieldProps {
  label: string;
  kind: "image" | "audio";
  folder: UploadFolder;
  value: string;
  onChange: (nextUrl: string) => void;
  helperText?: string;
  placeholder?: string;
  compact?: boolean;
}

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/svg+xml";
const AUDIO_ACCEPT = "audio/mpeg,audio/mp4,audio/ogg,audio/wav,.mp3,.m4a,.ogg,.wav";

export async function uploadMediaFile(
  file: File,
  kind: "image" | "audio",
  folder: UploadFolder
): Promise<{ publicUrl: string; mode: "supabase" | "local" }> {
  const maxMb = kind === "image" ? 10 : 20;
  if (file.size > maxMb * 1024 * 1024) {
    throw new Error(`Ukuran file maksimal ${maxMb} MB.`);
  }

  const signRes = await fetch("/api/admin/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      kind,
      folder,
      fileName: file.name,
      contentType: file.type || (kind === "image" ? "image/jpeg" : "audio/mpeg"),
      fileSize: file.size,
    }),
  });

  const signData = (await signRes.json()) as {
    ok?: boolean;
    mode?: "supabase" | "local";
    uploadUrl?: string;
    publicUrl?: string;
    contentType?: string;
    error?: string;
  };

  if (!signRes.ok || !signData.ok || !signData.uploadUrl || !signData.publicUrl) {
    throw new Error(signData.error || "Gagal menyiapkan proses upload.");
  }

  const putRes = await fetch(signData.uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": signData.contentType || file.type || "application/octet-stream",
    },
    body: file,
  });

  if (!putRes.ok) {
    const errText = await putRes.text().catch(() => "");
    throw new Error(
      `Upload file gagal (${putRes.status}). ${errText ? errText.slice(0, 140) : "Coba ulangi beberapa saat lagi."}`
    );
  }

  return {
    publicUrl: signData.publicUrl,
    mode: signData.mode ?? "supabase",
  };
}

export function MediaUploadField({
  label,
  kind,
  folder,
  value,
  onChange,
  helperText,
  placeholder,
  compact = false,
}: MediaUploadFieldProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedInfo, setUploadedInfo] = useState<string | null>(null);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploading(true);
    setError(null);
    setUploadedInfo(null);

    try {
      const result = await uploadMediaFile(file, kind, folder);
      onChange(result.publicUrl);
      setUploadedInfo(
        result.mode === "supabase"
          ? "Terunggah ke Supabase Storage — klik Simpan untuk menerapkan."
          : "Terunggah lokal — klik Simpan untuk menerapkan."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload gagal.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-xs font-medium uppercase tracking-wider text-muted"
        >
          {label}
        </label>

        <input
          ref={fileInputRef}
          type="file"
          accept={kind === "image" ? IMAGE_ACCEPT : AUDIO_ACCEPT}
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-accent/40 bg-accent-soft px-3.5 text-xs font-medium text-accent transition-colors hover:bg-accent hover:text-bg disabled:cursor-not-allowed disabled:opacity-60"
        >
          {uploading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Mengunggah...</span>
            </>
          ) : (
            <>
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{kind === "image" ? "Upload Foto" : "Upload Musik"}</span>
            </>
          )}
        </button>
      </div>

      {/* Live Preview */}
      {kind === "image" && value && (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-bg p-2.5">
          <div
            className={`relative shrink-0 overflow-hidden rounded-lg border border-border bg-surface ${
              compact ? "h-14 w-14" : "h-20 w-16"
            }`}
          >
            <Image
              src={value}
              alt={label}
              fill
              unoptimized
              sizes="80px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <input
              id={inputId}
              type="text"
              value={value}
              onChange={(e) => {
                onChange(e.target.value);
                setUploadedInfo(null);
              }}
              placeholder={placeholder || "/images/... atau https://..."}
              className="min-h-[40px] w-full rounded-lg border border-border bg-paper px-3 py-1.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
            />
            {helperText && (
              <p className="mt-1 text-[11px] text-muted">{helperText}</p>
            )}
          </div>
        </div>
      )}

      {kind === "image" && !value && (
        <input
          id={inputId}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder || "/images/... atau https://..."}
          className="min-h-[44px] w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
        />
      )}

      {kind === "audio" && (
        <div className="space-y-2.5 rounded-xl border border-border bg-bg p-3">
          <div className="flex items-center gap-2 text-xs text-muted">
            <Music2 className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <input
              id={inputId}
              type="text"
              value={value}
              onChange={(e) => {
                onChange(e.target.value);
                setUploadedInfo(null);
              }}
              placeholder={placeholder || "/audio/music.mp3 atau https://..."}
              className="min-h-[40px] w-full rounded-lg border border-border bg-paper px-3 py-1.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>
          {value && (
            <audio
              key={value}
              controls
              preload="metadata"
              src={value}
              className="h-10 w-full"
            />
          )}
          {helperText && (
            <p className="text-[11px] text-muted">{helperText}</p>
          )}
        </div>
      )}

      {uploadedInfo && (
        <p className="flex items-center gap-1.5 text-xs text-accent">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{uploadedInfo}</span>
        </p>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
