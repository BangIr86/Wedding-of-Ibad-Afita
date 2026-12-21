# Website Undangan Pernikahan — Ibad & Afita

Website undangan pernikahan digital untuk **M. Khoirul Ibad, S.Kom.** & **Afita Budya Ningrum** (Kabupaten Bojonegoro), dibangun dengan Next.js 16 (App Router), TypeScript strict, Tailwind CSS v4, `motion/react`, `lucide-react`, `zod`, serta backend RSVP berbasis Google Sheets + Google Apps Script tanpa Supabase/Prisma/Firebase.

---

## 1. Menyesuaikan Data Acara Sebelum Rilis

Seluruh teks, jadwal, alamat, cerita, galeri, rekening, dan QRIS terpusat di:
- `src/config/wedding.ts` — cari seluruh komentar `// TODO: ganti sebelum rilis` lalu perbarui dengan data asli.
- `public/images/` — ganti file placeholder `.svg` dengan foto asli (`.jpg`/`.webp`) dan sesuaikan path-nya di `src/config/wedding.ts`.
- `public/audio/music.mp3` — tambahkan file musik latar MP3 Anda di path tersebut (jika belum ada, situs tetap berjalan aman tanpa error).

---

## 2. Setup Google Sheets & Google Apps Script (RSVP & Buku Tamu)

1. Buat spreadsheet baru di [Google Sheets](https://sheets.google.com).
2. Buka menu **Extensions → Apps Script**.
3. Hapus kode bawaan, lalu salin seluruh isi file `apps-script/Code.gs` ke editor `Code.gs` dan simpan.
4. Buka **Project Settings** (ikon gerigi di sisi kiri) → bagian **Script Properties** → klik **Add script property**:
   - **Property**: `API_SECRET`
   - **Value**: buat string acak panjang (misalnya hasil password generator). Simpan nilai ini karena harus sama dengan `APPS_SCRIPT_SECRET`.
5. Klik **Deploy → New deployment**:
   - **Select type**: `Web app`
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
6. Klik **Deploy**, berikan izin akses saat diminta Google, lalu salin **Web app URL** (`https://script.google.com/macros/s/.../exec`).

> Catatan: Setiap kali mengubah `Code.gs`, buat versi deployment baru (**Deploy → Manage deployments → Edit → New version**) agar perubahan aktif.

---

## 3. Konfigurasi Environment Lokal (`.env.local`)

Salin `.env.example` menjadi `.env.local`:

```bash
cp .env.example .env.local
```

Isi variabel di `.env.local`:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
APPS_SCRIPT_URL=
APPS_SCRIPT_SECRET=
GENERATOR_PIN=123456
```

- Jika `APPS_SCRIPT_URL` dibiarkan kosong saat pengembangan lokal, `/api/rsvp` otomatis memakai **in-memory mock store** sehingga form RSVP & buku tamu tetap bisa diuji tanpa error.
- Jangan pernah menambahkan prefix `NEXT_PUBLIC_` pada `APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET`, atau `GENERATOR_PIN`.

---

## 4. Menjalankan & Menguji Secara Lokal

```bash
npm install
npm run dev
```

Uji di browser:
- Undangan personal: `http://localhost:3000/?to=Budi+Santoso`
- Undangan default (tanpa nama): `http://localhost:3000/`
- Generator link tamu (dilindungi `GENERATOR_PIN`): `http://localhost:3000/generator`
- Preview Open Graph: `http://localhost:3000/opengraph-image`

Verifikasi kualitas sebelum deploy:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## 5. Deploy ke Vercel

1. Push repositori ini ke GitHub/GitLab/Bitbucket.
2. Buka [Vercel](https://vercel.com), klik **Add New → Project**, lalu pilih repositori ini.
3. Pada bagian **Environment Variables**, tambahkan:
   - `NEXT_PUBLIC_SITE_URL` = `https://wedding.khoirulibad.web.id`
   - `APPS_SCRIPT_URL` = *(Web app URL dari Google Apps Script)*
   - `APPS_SCRIPT_SECRET` = *(sama dengan `API_SECRET` di Script Properties)*
   - `GENERATOR_PIN` = *(PIN rahasia pilihan mempelai)*
4. Klik **Deploy**.
5. Setelah live, tambahkan custom domain `wedding.khoirulibad.web.id` di **Project Settings → Domains** dan arahkan DNS CNAME/A sesuai instruksi Vercel.
