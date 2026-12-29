"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  Images,
  Loader2,
  Music2,
  Trash2,
  Upload,
} from "lucide-react";
import { WEDDING_CONFIG } from "@/config/wedding";
import type { EditableWeddingSettings } from "@/lib/settings-validation";
import {
  MediaUploadField,
  uploadMediaFile,
} from "@/components/admin/MediaUploadField";
import { PhotoFilterPanel } from "@/components/admin/PhotoFilterPanel";
import { ImageCropModal } from "@/components/admin/ImageCropModal";

interface MediaGalleryTabProps {
  settings: EditableWeddingSettings;
  updateSettings: (
    updater: (prev: EditableWeddingSettings) => EditableWeddingSettings
  ) => void;
}

const INPUT_CLASS =
  "mt-1.5 min-h-[40px] w-full rounded-xl border border-border bg-bg px-3 py-2 text-xs text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none";

const LABEL_CLASS =
  "block text-[11px] font-medium uppercase tracking-wider text-muted";

export function MediaGalleryTab({
  settings,
  updateSettings,
}: MediaGalleryTabProps) {
  const multiInputRef = useRef<HTMLInputElement | null>(null);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<string | null>(null);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [singleGalleryCrop, setSingleGalleryCrop] = useState<{
    blobUrl: string;
    rawFile: File;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (singleGalleryCrop) {
        URL.revokeObjectURL(singleGalleryCrop.blobUrl);
      }
    };
  }, [singleGalleryCrop]);

  const gallery = settings.gallery ?? {
    heading: WEDDING_CONFIG.gallery.heading,
    intro: WEDDING_CONFIG.gallery.intro,
    photos: WEDDING_CONFIG.gallery.photos,
  };

  async function uploadGalleryBatch(batch: File[]) {
    setBulkUploading(true);
    setBulkError(null);

    const uploadedPhotos: NonNullable<
      EditableWeddingSettings["gallery"]
    >["photos"] = [];

    try {
      for (let i = 0; i < batch.length; i++) {
        const file = batch[i]!;
        setBulkProgress(`Mengunggah foto ${i + 1} dari ${batch.length}...`);
        const res = await uploadMediaFile(file, "image", "gallery");
        const cleanCaption = file.name
          .replace(/\.[^.]+$/, "")
          .replace(/-crop$/i, "")
          .replace(/[-_]+/g, " ")
          .trim()
          .slice(0, 80);

        uploadedPhotos.push({
          id: `gal-${Date.now()}-${i}`,
          src: res.publicUrl,
          alt: cleanCaption || `Foto galeri ${gallery.photos.length + i + 1}`,
          caption: cleanCaption || `Momen kebersamaan`,
          width: 900,
          height: 1200,
        });
      }

      if (uploadedPhotos.length > 0) {
        updateSettings((prev) => {
          const prevGallery = prev.gallery ?? {
            heading: WEDDING_CONFIG.gallery.heading,
            intro: WEDDING_CONFIG.gallery.intro,
            photos: WEDDING_CONFIG.gallery.photos,
          };
          return {
            ...prev,
            gallery: {
              ...prevGallery,
              photos: [...prevGallery.photos, ...uploadedPhotos],
            },
          };
        });
      }
    } catch (err) {
      setBulkError(
        err instanceof Error ? err.message : "Sebagian foto gagal diunggah."
      );
    } finally {
      setBulkUploading(false);
      setBulkProgress(null);
    }
  }

  async function handleBulkGalleryUpload(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const fileList = event.target.files;
    event.target.value = "";
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    const remainingSlots = Math.max(0, 24 - gallery.photos.length);
    if (remainingSlots === 0) {
      setBulkError("Maksimal 24 foto galeri sudah tercapai.");
      return;
    }

    // Jika memilih 1 foto, buka modal crop dulu agar bisa atur framing
    if (files.length === 1 && files[0]) {
      const file = files[0];
      setSingleGalleryCrop({
        blobUrl: URL.createObjectURL(file),
        rawFile: file,
      });
      return;
    }

    await uploadGalleryBatch(files.slice(0, remainingSlots));
  }

  function movePhoto(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= gallery.photos.length) return;

    updateSettings((prev) => {
      const prevGallery = prev.gallery ?? gallery;
      const next = [...prevGallery.photos];
      const current = next[index];
      const swap = next[targetIndex];
      if (!current || !swap) return prev;
      next[index] = swap;
      next[targetIndex] = current;
      return {
        ...prev,
        gallery: {
          ...prevGallery,
          photos: next,
        },
      };
    });
  }

  return (
    <div className="space-y-6">
      {/* Musik Latar */}
      <section className="rounded-2xl border border-border bg-paper p-5 sm:p-7">
        <div className="flex items-center gap-2 text-accent">
          <Music2 className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-serif text-2xl text-ink">Musik Latar Undangan</h2>
        </div>
        <p className="mt-1 text-xs text-muted">
          Unggah file audio MP3 / M4A / OGG / WAV (maksimal 50 MB). Secara default
          otomatis dikonversi menjadi <strong>MP3 128 kbps</strong> tanpa cover
          album dan dipotong bagian hening awalnya agar langsung berputar tanpa
          jeda di HP tamu.
        </p>

        <div className="mt-5">
          <MediaUploadField
            label="File Musik Latar"
            kind="audio"
            folder="audio"
            value={settings.site.audioSrc}
            onChange={(url) =>
              updateSettings((prev) => ({
                ...prev,
                site: { ...prev.site, audioSrc: url },
              }))
            }
            helperText="Anda bisa langsung memutar preview audio di atas sebelum menekan Simpan."
          />
        </div>
      </section>

      {/* Foto Utama (Cover, Hero, Mempelai, QRIS) */}
      <section className="rounded-2xl border border-border bg-paper p-5 sm:p-7">
        <h2 className="font-serif text-2xl text-ink">
          Foto Sampul, Hero &amp; Mempelai
        </h2>
        <p className="mt-1 text-xs text-muted">
          Unggah foto JPG, PNG, atau WebP (maksimal 10 MB per foto).
        </p>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <MediaUploadField
            label="Foto Sampul / Cover"
            kind="image"
            folder="cover"
            value={settings.cover.imageSrc}
            onChange={(url) =>
              updateSettings((prev) => ({
                ...prev,
                cover: { ...prev.cover, imageSrc: url },
              }))
            }
            helperText="Tampil full-screen sebagai background di HP & sisi kiri desktop."
          />

          <MediaUploadField
            label="Foto Utama (Hero)"
            kind="image"
            folder="hero"
            value={settings.hero.imageSrc}
            onChange={(url) =>
              updateSettings((prev) => ({
                ...prev,
                hero: { ...prev.hero, imageSrc: url },
              }))
            }
            helperText="Tampil sebagai background penuh di HP & bingkai besar di desktop."
          />

          <MediaUploadField
            label={`Foto ${settings.couple.groom.nickname} (Mempelai Pria)`}
            kind="image"
            folder="couple"
            value={settings.couple.groom.photo}
            onChange={(url) =>
              updateSettings((prev) => ({
                ...prev,
                couple: {
                  ...prev.couple,
                  groom: { ...prev.couple.groom, photo: url },
                },
              }))
            }
          />

          <MediaUploadField
            label={`Foto ${settings.couple.bride.nickname} (Mempelai Wanita)`}
            kind="image"
            folder="couple"
            value={settings.couple.bride.photo}
            onChange={(url) =>
              updateSettings((prev) => ({
                ...prev,
                couple: {
                  ...prev.couple,
                  bride: { ...prev.couple.bride, photo: url },
                },
              }))
            }
          />
        </div>
      </section>

      {/* Filter & Tone Foto */}
      <PhotoFilterPanel
        settings={settings}
        updateSettings={updateSettings}
      />

      {/* Galeri Foto */}
      <section className="space-y-5 rounded-2xl border border-border bg-paper p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-accent">
              <Images className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-serif text-2xl text-ink">
                Galeri Foto ({gallery.photos.length}/24)
              </h2>
            </div>
            <p className="mt-1 text-xs text-muted">
              Bisa unggah banyak foto sekaligus, ubah caption, atur urutan, atau
              hapus foto.
            </p>
          </div>

          <input
            ref={multiInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            onChange={handleBulkGalleryUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => multiInputRef.current?.click()}
            disabled={bulkUploading || gallery.photos.length >= 24}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-accent px-5 text-xs font-medium text-bg transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {bulkUploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{bulkProgress || "Mengunggah..."}</span>
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Upload Foto Galeri</span>
              </>
            )}
          </button>
        </div>

        {bulkError && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800"
          >
            {bulkError}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Judul Galeri</label>
            <input
              type="text"
              value={gallery.heading}
              onChange={(e) =>
                updateSettings((prev) => ({
                  ...prev,
                  gallery: {
                    ...(prev.gallery ?? gallery),
                    heading: e.target.value,
                  },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Pengantar Galeri</label>
            <input
              type="text"
              value={gallery.intro}
              onChange={(e) =>
                updateSettings((prev) => ({
                  ...prev,
                  gallery: {
                    ...(prev.gallery ?? gallery),
                    intro: e.target.value,
                  },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {gallery.photos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-bg p-8 text-center text-sm text-muted">
            Belum ada foto galeri. Klik <strong>Upload Foto Galeri</strong> di
            atas untuk menambahkan foto.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {gallery.photos.map((photo, idx) => (
              <div
                key={photo.id}
                className="flex flex-col gap-3 rounded-2xl border border-border bg-bg p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-surface">
                    <Image
                      src={photo.src}
                      alt={photo.alt || photo.caption || `Foto ${idx + 1}`}
                      fill
                      unoptimized
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-medium uppercase tracking-wider text-accent">
                        Foto #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => movePhoto(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Geser ke atas"
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border bg-paper text-muted hover:border-accent hover:text-accent disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => movePhoto(idx, 1)}
                          disabled={idx === gallery.photos.length - 1}
                          aria-label="Geser ke bawah"
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border bg-paper text-muted hover:border-accent hover:text-accent disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSettings((prev) => ({
                              ...prev,
                              gallery: {
                                ...(prev.gallery ?? gallery),
                                photos: (prev.gallery ?? gallery).photos.filter(
                                  (_, i) => i !== idx
                                ),
                              },
                            }))
                          }
                          aria-label="Hapus foto"
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border bg-paper text-red-700 hover:border-red-300 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className={LABEL_CLASS}>Caption</label>
                      <input
                        type="text"
                        value={photo.caption}
                        onChange={(e) =>
                          updateSettings((prev) => {
                            const prevGallery = prev.gallery ?? gallery;
                            const photos = [...prevGallery.photos];
                            photos[idx] = {
                              ...photo,
                              caption: e.target.value,
                              alt: e.target.value || photo.alt,
                            };
                            return {
                              ...prev,
                              gallery: { ...prevGallery, photos },
                            };
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>

                <MediaUploadField
                  label="Ganti Foto / URL"
                  kind="image"
                  folder="gallery"
                  compact
                  value={photo.src}
                  onChange={(url) =>
                    updateSettings((prev) => {
                      const prevGallery = prev.gallery ?? gallery;
                      const photos = [...prevGallery.photos];
                      photos[idx] = { ...photo, src: url };
                      return {
                        ...prev,
                        gallery: { ...prevGallery, photos },
                      };
                    })
                  }
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {singleGalleryCrop && (
        <ImageCropModal
          sourceUrl={singleGalleryCrop.blobUrl}
          sourceFileName={singleGalleryCrop.rawFile.name}
          defaultAspect="3:4"
          allowSkipCrop
          onCancel={() => {
            URL.revokeObjectURL(singleGalleryCrop.blobUrl);
            setSingleGalleryCrop(null);
          }}
          onSkipCrop={() => {
            const raw = singleGalleryCrop.rawFile;
            URL.revokeObjectURL(singleGalleryCrop.blobUrl);
            setSingleGalleryCrop(null);
            void uploadGalleryBatch([raw]);
          }}
          onConfirm={(croppedFile) => {
            URL.revokeObjectURL(singleGalleryCrop.blobUrl);
            setSingleGalleryCrop(null);
            void uploadGalleryBatch([croppedFile]);
          }}
        />
      )}
    </div>
  );
}
