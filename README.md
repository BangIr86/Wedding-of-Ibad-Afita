# Website Undangan Pernikahan — Ibad & Afita

Website undangan pernikahan digital untuk **M. Khoirul Ibad, S.Kom.** & **Afita Budya Ningrum, S.Kep., Ns.** (Kabupaten Bojonegoro), dibangun dengan Next.js 16 (App Router), TypeScript strict, Tailwind CSS v4, `motion/react`, `lucide-react`, dan `zod`.

Dilengkapi **Dashboard Admin (`/admin`)** terhubung ke **Supabase** (tanpa dependency tambahan) sehingga nama mempelai, orang tua, tanggal, lokasi acara, link Maps, kutipan, kisah cinta, rekening kado, serta RSVP dan link tamu dapat diubah langsung dari browser dan langsung aktif saat live di Vercel.

---

## 1. Setup Supabase (Penyimpanan Permanen untuk `/admin` & RSVP)

1. Buat proyek gratis di [Supabase](https://supabase.com).
2. Buka **SQL Editor → New Query**, salin seluruh isi file `supabase/schema.sql`, lalu klik **Run**.
   - Ini membuat tabel `wedding_settings` (data dari `/admin`) dan `rsvp_entries` (RSVP & buku tamu) dengan Row Level Security (RLS) aktif.
3. Buka **Project Settings → API** dan salin:
   - **Project URL** → isi ke `SUPABASE_URL`
   - **service_role secret key** → isi ke `SUPABASE_SERVICE_ROLE_KEY`

> **Penting:** Jangan pernah memakai prefix `NEXT_PUBLIC_` untuk `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PIN`, atau `GENERATOR_PIN`. Seluruh akses Supabase diproses aman di server Next.js.

---

## 2. Konfigurasi Environment Lokal (`.env.local`)

Salin `.env.example` menjadi `.env.local`:

```powershell
Copy-Item .env.example .env.local
```

Isi variabel di `.env.local`:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
ADMIN_PIN=123456
GENERATOR_PIN=123456
```

- Jika `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` belum diisi saat uji lokal, sistem otomatis memakai **mode mock in-memory** sehingga `/admin` dan RSVP tetap bisa dicoba tanpa error.
- Opsi Google Sheets (`apps-script/Code.gs`, `APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET`) juga tetap didukung untuk RSVP jika `SUPABASE_URL` dikosongkan.

---

## 3. Menggunakan Panel Admin (`/admin`) & 3 Level PIN

1. Buka `http://localhost:3000/admin` (atau `https://wedding.khoirulibad.web.id/admin` di produksi).
2. Sistem mendukung **3 kode PIN terpisah** di `.env.local` & Vercel Environment Variables (pastikan ketiganya berbeda):
   - **`ADMIN_PIN` (Super Admin)**: akses penuh ke seluruh tab (mempelai, foto/musik, filter & crop, kedua lokasi resepsi, kisah cinta, amplop/kado, hapus RSVP, dan generator link kedua pihak).
   - **`ADMIN_GROOM_PIN` (Admin Pihak Pria — Ibad)**: hanya mengedit **Resepsi Pihak Pria**, membuat link tamu terkunci otomatis ke `?side=pria`, dan melihat daftar RSVP.
   - **`ADMIN_BRIDE_PIN` (Admin Pihak Wanita — Afita)**: hanya mengedit **Resepsi Pihak Wanita**, membuat link tamu terkunci otomatis ke `?side=wanita`, dan melihat daftar RSVP.
3. Menu yang tersedia:
   - **Mempelai & Umum**: ubah judul situs, monogram, kota, data lengkap mempelai pria & wanita, nama orang tua, foto, kutipan pembuka, musik latar, dan footer.
   - **Foto & Musik**: unggah langsung musik latar (MP3/M4A/OGG/WAV maks. 20 MB dengan preview audio), foto cover, foto hero, foto mempelai, serta unggah banyak foto galeri sekaligus (atur urutan, caption, ganti, atau hapus).
   - **Tanggal & Acara**: ubah tanggal countdown (otomatis memformat hari/tanggal Indonesia), jadwal & alamat Akad/Resepsi, serta link Google Maps.
   - **Kisah Cinta**: tambah, edit, atau hapus momen pada timeline.
   - **Amplop & Kado**: tambah/edit/hapus rekening bank, unggah gambar QRIS, dan ubah alamat pengiriman kado fisik.
   - **RSVP**: lihat statistik kehadiran, cari/filter ucapan, dan hapus ucapan yang tidak diinginkan.
   - **Link Tamu**: buat link personal `?to=Nama+Tamu` & kirim langsung lewat WhatsApp.
4. Klik **Simpan Perubahan** — halaman undangan (`/`) dan gambar pratinjau WhatsApp (`/opengraph-image`) akan langsung diperbarui.
   - Di produksi (Vercel), upload file langsung dikirim ke **Supabase Storage** (`wedding-media`) melalui *Signed Upload URL* sehingga file musik besar (hingga 20 MB) tidak terkena batas 4,5 MB Vercel Function.
   - Di lokal tanpa Supabase, upload otomatis tersimpan sementara ke `public/uploads/`.

---

## 4. Aset Lokal Default & Pengujian

- Konfigurasi bawaan/default ada di `src/config/wedding.ts`.
- Foto placeholder lokal berada di `public/images/` dan musik latar di `public/audio/music.mp3` (atau bisa diganti dengan URL gambar HTTPS / Supabase Storage langsung dari `/admin`).

Jalankan secara lokal:

```bash
npm install
npm run dev
```

Uji di browser:
- Undangan personal: `http://localhost:3000/?to=Budi+Santoso`
- Dashboard Admin: `http://localhost:3000/admin`
- Generator Link Tamu: `http://localhost:3000/generator`
- Preview Open Graph: `http://localhost:3000/opengraph-image`

---

## 5. Deploy ke Vercel

1. Push repositori ke GitHub/GitLab/Bitbucket dan import proyek di [Vercel](https://vercel.com).
2. Tambahkan **Environment Variables** di Vercel:
   - `NEXT_PUBLIC_SITE_URL` = `https://wedding.khoirulibad.web.id`
   - `SUPABASE_URL` = *(Project URL dari Supabase)*
   - `SUPABASE_SERVICE_ROLE_KEY` = *(service_role key dari Supabase)*
   - `ADMIN_PIN` = *(PIN rahasia admin)*
   - `GENERATOR_PIN` = *(PIN generator, boleh sama dengan `ADMIN_PIN`)*
3. Klik **Deploy**, lalu tambahkan custom domain `wedding.khoirulibad.web.id` di **Project Settings → Domains**.
