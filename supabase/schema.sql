-- ============================================================================
-- Supabase Schema — Website Undangan Pernikahan (Admin Settings + RSVP + Storage)
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Tabel pengaturan konten undangan yang diedit melalui halaman /admin
create table if not exists public.wedding_settings (
  id text primary key default 'default',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Tabel RSVP & Buku Tamu (otomatis aktif saat SUPABASE_URL terisi)
create table if not exists public.rsvp_entries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  attendance text not null check (attendance in ('Hadir', 'Masih Ragu', 'Tidak Hadir')),
  guests integer not null default 1 check (guests between 0 and 4),
  message text not null check (char_length(message) between 3 and 500),
  created_at timestamptz not null default now()
);

create index if not exists rsvp_entries_created_at_idx
  on public.rsvp_entries (created_at desc);

-- Aktifkan Row Level Security (RLS)
-- Akses baca/tulis tabel dilakukan aman dari server Next.js via SUPABASE_SERVICE_ROLE_KEY.
alter table public.wedding_settings enable row level security;
alter table public.rsvp_entries enable row level security;

-- Pastikan role service_role memiliki hak akses penuh pada schema & tabel
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.wedding_settings to service_role;
grant select, insert, update, delete on table public.rsvp_entries to service_role;

-- Masukkan baris default awal jika belum ada
insert into public.wedding_settings (id, data)
values ('default', '{}'::jsonb)
on conflict (id) do nothing;

-- 3. Bucket Storage publik untuk upload foto (cover, hero, mempelai, galeri, QRIS) & musik
insert into storage.buckets (id, name, public, file_size_limit)
values ('wedding-media', 'wedding-media', true, 20971520)
on conflict (id) do update
  set public = true,
      file_size_limit = 20971520;

-- Izinkan publik membaca (menampilkan/memutar) file di bucket wedding-media
-- Upload tetap aman karena hanya lewat Signed Upload URL dari /api/admin/upload
drop policy if exists "Public read wedding-media" on storage.objects;
create policy "Public read wedding-media"
  on storage.objects for select
  using (bucket_id = 'wedding-media');
