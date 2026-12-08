-- Tabel wish bersama untuk Blurred Boundaries: BANANAS!
-- Jalankan script ini di Supabase: SQL Editor > New query > paste > Run.
-- Tabel mulai KOSONG: tidak ada seed / dummy wish. Wish baru hanya muncul
-- setelah ada pemain yang benar-benar menang dan mengirim wish.

create table if not exists wishes (
  id uuid primary key default gen_random_uuid(),
  nickname text not null,
  wish text not null,
  created_at timestamptz not null default now()
);

-- Izinkan semua orang membaca dan mengirim wish (anon key).
-- (Tidak ada login di game ini, jadi RLS dibuka untuk insert + select.)
alter table wishes enable row level security;

drop policy if exists "wishes_select_all" on wishes;
create policy "wishes_select_all" on wishes
  for select using (true);

drop policy if exists "wishes_insert_all" on wishes;
create policy "wishes_insert_all" on wishes
  for insert with check (true);
