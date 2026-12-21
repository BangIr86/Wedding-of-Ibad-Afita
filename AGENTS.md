# Project Rules: Website Undangan Pernikahan

## Tech Stack & Konvensi Wajib
- Framework: Next.js 16 (App Router) + TypeScript strict mode.
- Di `page.tsx` dan `generateMetadata`, `searchParams` dan `params` adalah `Promise` dan wajib di-`await`.
- Styling: Tailwind CSS v4 (`@import "tailwindcss";` di `globals.css`). Dilarang memakai `@tailwind base/components/utilities` atau mengasumsikan `tailwind.config.js` gaya v3.
- Animasi: gunakan paket `motion` dan impor dari `motion/react`. Dilarang memakai `framer-motion` lama.
- Ikon: `lucide-react`. Validasi input: `zod`.
- Font: `next/font/google` (serif editorial + sans-serif bersih yang mudah dibaca di layar HP).
- Dilarang menambah dependency npm baru di luar daftar di atas tanpa persetujuan.

## Arah Desain & Responsif Penuh (HP, Tablet, Desktop)
- Terapkan strategi *mobile-first* yang benar-benar adaptif hingga layar desktop lebar (`1440px+`). Dilarang mengunci seluruh halaman desktop di dalam kolom sempit `max-w-[480px]`.
- Gunakan pembungkus root `overflow-x-clip` (bukan `overflow-x-hidden`, agar `position: sticky` tetap bekerja).
- Gunakan `min-h-dvh` untuk bagian layar penuh seperti Cover agar tinggi layar akurat di browser HP.
- Skala container: `w-full max-w-6xl mx-auto px-5 sm:px-8 lg:px-12` untuk konten umum, dan `w-full` *full-bleed* untuk section tertentu (Cover, pita kutipan, footer).
- Tipografi fluida: gunakan skala responsif (`text-4xl sm:text-5xl lg:text-7xl`) agar proporsional di semua ukuran layar.
- Navigasi adaptif: **Floating Bottom Nav** hanya muncul di HP (`md:hidden`) dengan dukungan *safe area* (`pb-[env(safe-area-inset-bottom)]`); **Sticky Top Navbar** hanya muncul di tablet & desktop (`hidden md:flex`).
- Wajib sertakan atribut `sizes` yang akurat pada seluruh komponen `next/image`.
- Estetika: bersih, editorial, terasa buatan manusia (*human-crafted*), ruang kosong lega, garis tipis (*hairline borders*), palet hangat netral. Hindari gradasi neon, glassmorphism berat, bayangan tebal, dan ornamen clip-art berlebihan.

## Arsitektur Data & Keamanan
- Seluruh teks, nama mempelai, jadwal, lokasi, rekening, dan kutipan harus terpusat di `src/config/wedding.ts` (single source of truth). Jangan hardcode data acara di dalam komponen UI.
- Dilarang memanggil URL Google Apps Script langsung dari client component; selalu lewat Next.js Route Handler `/api/rsvp`.
- Sediakan validasi `zod`, *honeypot field* tersembunyi, dan sanitasi teks di `/api/rsvp`.
- Jika `APPS_SCRIPT_URL` belum diisi di `.env.local`, gunakan fallback data mock in-memory agar aplikasi tetap bisa diuji lokal tanpa error.

## Verifikasi Sebelum Selesai
- Jalankan `npx tsc --noEmit`, `npm run lint`, dan `npm run build`. Perbaiki seluruh error hingga exit code `0`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
