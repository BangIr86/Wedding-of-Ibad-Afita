"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  Crop,
  Loader2,
  Music2,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  convertAudioToMp3128,
  formatFileSize,
} from "@/lib/audio-converter";
import {
  ImageCropModal,
  type AspectPresetId,
} from "@/components/admin/ImageCropModal";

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

export function getDefaultAspectForFolder(folder: UploadFolder): AspectPresetId {
  switch (folder) {
    case "hero":
      return "6:5";
    case "gallery":
      return "3:4";
    case "qris":
      return "1:1";
    case "cover":
    case "couple":
    default:
      return "4:5";
  }
}

function isSvgSource(fileOrUrl: File | string): boolean {
  if (typeof fileOrUrl === "string") {
    return /\.svg(\?|$)/i.test(fileOrUrl);
  }
  return (
    fileOrUrl.type === "image/svg+xml" ||
    fileOrUrl.name.toLowerCase().endsWith(".svg")
  );
}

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

interface PendingCropState {
  sourceUrl: string;
  sourceFileName: string;
  rawFile: File | null;
  revokeOnClose: boolean;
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
  const [phase, setPhase] = useState<"idle" | "converting" | "uploading">("idle");
  const [convertPercent, setConvertPercent] = useState(0);
  const [autoConvert128, setAutoConvert128] = useState(true);
  const [trimSilence, setTrimSilence] = useState(true);
  const [pendingCrop, setPendingCrop] = useState<PendingCropState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadedInfo, setUploadedInfo] = useState<string | null>(null);

  const isBusy = phase !== "idle";

  const closeCropModal = () => {
    setPendingCrop((current) => {
      if (current?.revokeOnClose) {
        URL.revokeObjectURL(current.sourceUrl);
      }
      return null;
    });
  };

  useEffect(() => {
    return () => {
      if (pendingCrop?.revokeOnClose) {
        URL.revokeObjectURL(pendingCrop.sourceUrl);
      }
    };
  }, [pendingCrop]);

  async function performImageUpload(file: File, wasCropped: boolean) {
    setError(null);
    setUploadedInfo(null);
    setPhase("uploading");

    try {
      const result = await uploadMediaFile(file, "image", folder);
      onChange(result.publicUrl);
      const targetLabel =
        result.mode === "supabase" ? "Supabase Storage" : "penyimpanan lokal";
      setUploadedInfo(
        wasCropped
          ? `Foto di-crop (${formatFileSize(file.size)}) & terunggah ke ${targetLabel} — klik Simpan untuk menerapkan.`
          : `Terunggah ke ${targetLabel} — klik Simpan untuk menerapkan.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload gagal.");
    } finally {
      setPhase("idle");
    }
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const rawFile = event.target.files?.[0];
    event.target.value = "";
    if (!rawFile) return;

    setError(null);
    setUploadedInfo(null);
    setConvertPercent(0);

    // For raster images, open interactive crop modal before upload
    if (kind === "image" && !isSvgSource(rawFile)) {
      const blobUrl = URL.createObjectURL(rawFile);
      setPendingCrop({
        sourceUrl: blobUrl,
        sourceFileName: rawFile.name,
        rawFile,
        revokeOnClose: true,
      });
      return;
    }

    if (kind === "image") {
      await performImageUpload(rawFile, false);
      return;
    }

    // Audio upload flow (with optional auto 128 kbps conversion)
    try {
      let fileToUpload = rawFile;
      let conversionSummary = "";

      if (autoConvert128) {
        if (rawFile.size > 50 * 1024 * 1024) {
          throw new Error("Ukuran file audio sumber maksimal 50 MB.");
        }

        setPhase("converting");
        const converted = await convertAudioToMp3128(rawFile, {
          kbps: 128,
          trimLeadingSilence: trimSilence,
          onProgress: (pct) => setConvertPercent(pct),
        });

        fileToUpload = converted.file;
        const trimNote =
          converted.trimmedSeconds >= 0.25
            ? `, potong hening awal ${converted.trimmedSeconds.toFixed(1)} dtk`
            : "";
        conversionSummary = `MP3 128 kbps (${formatFileSize(converted.originalBytes)} → ${formatFileSize(converted.convertedBytes)}${trimNote})`;
      }

      setPhase("uploading");
      const result = await uploadMediaFile(fileToUpload, kind, folder);
      onChange(result.publicUrl);

      const targetLabel =
        result.mode === "supabase" ? "Supabase Storage" : "penyimpanan lokal";
      setUploadedInfo(
        conversionSummary
          ? `Terkonversi ${conversionSummary} & terunggah ke ${targetLabel} — klik Simpan untuk menerapkan.`
          : `Terunggah ke ${targetLabel} — klik Simpan untuk menerapkan.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload gagal.");
    } finally {
      setPhase("idle");
      setConvertPercent(0);
    }
  }

  function handleOpenRecrop() {
    if (!value || isSvgSource(value)) return;
    setError(null);
    setPendingCrop({
      sourceUrl: value,
      sourceFileName: `${folder}-recrop.webp`,
      rawFile: null,
      revokeOnClose: false,
    });
  }

  const canRecrop = kind === "image" && Boolean(value) && !isSvgSource(value);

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

        <div className="flex items-center gap-1.5">
          {canRecrop && (
            <button
              type="button"
              onClick={handleOpenRecrop}
              disabled={isBusy}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-border bg-paper px-3 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Crop className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Crop</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isBusy}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-accent/40 bg-accent-soft px-3.5 text-xs font-medium text-accent transition-colors hover:bg-accent hover:text-bg disabled:cursor-not-allowed disabled:opacity-60"
          >
            {phase === "converting" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Konversi 128 kbps... {convertPercent}%</span>
              </>
            ) : phase === "uploading" ? (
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
      </div>

      {/* Live Preview: Image */}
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

      {/* Live Preview & Auto-Convert Controls: Audio */}
      {kind === "audio" && (
        <div className="space-y-3 rounded-xl border border-border bg-bg p-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={autoConvert128}
              disabled={isBusy}
              onClick={() => setAutoConvert128((prev) => !prev)}
              className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11px] font-medium transition-colors ${
                autoConvert128
                  ? "border-accent bg-accent text-bg"
                  : "border-border bg-paper text-muted hover:text-ink"
              }`}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Auto-konversi MP3 128 kbps</span>
            </button>

            {autoConvert128 && (
              <button
                type="button"
                role="switch"
                aria-checked={trimSilence}
                disabled={isBusy}
                onClick={() => setTrimSilence((prev) => !prev)}
                className={`inline-flex min-h-[34px] cursor-pointer items-center rounded-full border px-3 text-[11px] font-medium transition-colors ${
                  trimSilence
                    ? "border-accent/50 bg-accent-soft text-accent"
                    : "border-border bg-paper text-muted hover:text-ink"
                }`}
              >
                {trimSilence ? "✓ " : ""}Potong hening awal
              </button>
            )}
          </div>

          {phase === "converting" && (
            <div className="space-y-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full rounded-full bg-accent transition-all duration-150"
                  style={{ width: `${convertPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-muted">
                Mengonversi audio ke MP3 128 kbps langsung di browser ({convertPercent}%)...
              </p>
            </div>
          )}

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
        <p className="flex items-start gap-1.5 text-xs text-accent">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{uploadedInfo}</span>
        </p>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}

      {pendingCrop && (
        <ImageCropModal
          sourceUrl={pendingCrop.sourceUrl}
          sourceFileName={pendingCrop.sourceFileName}
          defaultAspect={getDefaultAspectForFolder(folder)}
          allowSkipCrop={Boolean(pendingCrop.rawFile)}
          onCancel={closeCropModal}
          onSkipCrop={() => {
            const raw = pendingCrop.rawFile;
            closeCropModal();
            if (raw) {
              void performImageUpload(raw, false);
            }
          }}
          onConfirm={(croppedFile) => {
            closeCropModal();
            void performImageUpload(croppedFile, true);
          }}
        />
      )}
    </div>
  );
}
