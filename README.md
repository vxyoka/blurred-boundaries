# Blurred Boundaries: BANANAS! — Vercel Edition

Pixel arcade edisi spesial mensiversary ke-10 Blurred Boundaries.
Tangkap pisang, hindari bom, capai 150 poin, lalu tulis wish — wish tersimpan
di **database bersama (Supabase)** dan muncul di Wish Wall semua orang.

> Versi ini adalah folder mandiri (Next.js + Supabase) supaya bisa di-publish
> sendiri di Vercel. Bukan file HTML statis — database wish-nya tinggal di
> Supabase, bukan di dalam file game.

## Yang ada di dalam game

- Main menu: PLAY GAME, CHARACTER, WISH WALL, SAVED WISHES, HOW TO PLAY
- Gameplay tangkap pisang (+10), koin emas (+25, tidak mengurangi nyawa dan
  tidak memutus combo), bom (−1 dari 3 nyawa), kecepatan naik seiring waktu,
  target menang 150 poin, keyboard ◀ ▶ / A D + seret sentuh + tombol tahan,
  pause/resume, HUD skor / best score / 3 hati / karakter, efek pop, screen
  shake, partikel, SFX chiptune synth original (bukan lagu BANANAS resmi)
- 4 karakter — Ryul, Jasper, Waverly, Belliard — dengan 5 sprite ekspresi
  asli (Idle, Happy, Excited, Hurt, Game Over), tinggi badan seragam di semua
  ekspresi, keranjang 72px (lebih kecil dari karakter 144px)
- Menang → form "Make a Wish for Blurred Boundaries". Tombol MAIN LAGI
  terkunci sampai wish dikirim (peringatan "ISI WISH DULU!")
- Kalah → Dare Carousel (tepat 5 dare, SPIN pilih 1). MAIN LAGI terkunci
  sampai dare di-spin, screenshot di-upload (PILIH SS → preview → KIRIM
  BUKTI) dan bukti dikirim. Spin ulang mengunci lagi. Peringatan sesudah
  spin: "KIRIM BUKTI DARE DULU!"
- Wish Wall: database bersama, mulai dari 0 wish ("Belum ada wish"), tanpa
  dummy/seed, hanya wish asli yang muncul, auto-refresh tiap 30 detik dan
  setiap kali dibuka. Kartu wish bisa dibuka dan di-SAVE (Saved Wishes
  tersimpan per perangkat)

## Cara publish di Vercel (langkah demi langkah)

### Langkah 1 — Buat project Supabase gratis (database wish)

1. Buka https://supabase.com lalu daftar / login (gratis).
2. Klik **New project**, isi nama project (misal `blurred-bananas`),
   pilih region terdekat (misal Singapore), buat password database.
   Tunggu project selesai dibuat (sekitar 1 menit).
3. Di dashboard project, buka **SQL Editor** (ikon `</>` di menu kiri),
   klik **New query**.
4. Buka file `supabase.sql` di folder ini, copy seluruh isinya, paste ke
   query editor, lalu klik **Run**. Ini membuat tabel `wishes` (kosong,
   tanpa dummy) dan mengizinkan semua orang membaca + mengirim wish.
5. Buka **Settings → API** (ikon gerigi di menu kiri).
   Salin dua nilai ini:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   (Pakai key `anon`, JANGAN pakai `service_role` — key itu rahasia dan
   tidak boleh ditaruh di kode / Vercel.)

### Langkah 2 — Upload folder ini ke GitHub

1. Buat repository baru di https://github.com/new (misal
   `blurred-boundaries-bananas`), tanpa README / .gitignore bawaan.
2. Di terminal, dari dalam folder ini:
   ```bash
   git init
   git add .
   git commit -m "Blurred Boundaries BANANAS - Vercel edition"
   git branch -M main
   git remote add origin https://github.com/USERNAME/blurred-boundaries-bananas.git
   git push -u origin main
   ```
   Ganti `USERNAME` dengan username GitHub kamu.
   > Jangan push file `.env` / `.env.local` (sudah ada di `.gitignore`).
   > Jangan push folder `node_modules` dan `.next` (juga sudah di-ignore).

### Langkah 3 — Import ke Vercel dan isi environment variable

1. Buka https://vercel.com, login dengan akun GitHub yang sama.
2. Klik **Add New → Project**, pilih repository `blurred-boundaries-bananas`,
   klik **Import**.
3. Framework Preset biarkan **Next.js** (terdeteksi otomatis).
4. Buka bagian **Environment Variables**, tambahkan dua variabel:
   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL dari Langkah 1 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key dari Langkah 1 |
5. Klik **Deploy**. Tunggu sampai selesai, lalu buka URL yang diberikan
   Vercel (misal `https://blurred-boundaries-bananas.vercel.app`).

### Langkah 4 — Tes

1. Buka URL Vercel, main sampai menang (150 poin), isi wish, kirim.
2. Buka Wish Wall — wish kamu harus muncul.
3. Buka URL yang sama di browser / HP lain (atau mode incognito) —
   wish yang sama harus terlihat di Wish Wall. Kalau terlihat, database
   bersama sudah jalan. ✅

## Kalau Supabase belum diisi (mode lokal)

Kalau `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` kosong
atau tidak diisi di Vercel, game **tetap bisa dimainkan**: wish akan
tersimpan di `localStorage` browser masing-masing (mode lokal). Bedanya,
wish itu hanya terlihat di browser itu sendiri, tidak terlihat di browser
orang lain. Begitu env var diisi dan di-deploy ulang, game otomatis pakai
database bersama.

## Menjalankan di laptop sendiri (opsional)

```bash
npm install
cp .env.example .env.local   # lalu isi URL + anon key Supabase di .env.local
npm run dev                  # buka http://localhost:3000
npm run build                # cek build production lolos
```

## Catatan penting

- Wish lama dari versi sebelumnya (yang tersimpan lokal di HP masing-masing)
  **tidak ikut pindah** ke database baru — Wish Wall di versi ini mulai
  dari 0 dan hanya berisi wish yang dikirim lewat versi ini.
- Supabase gratis cukup untuk event ini (500 MB database, 50 ribu
  pengguna aktif bulanan). Kalau suatu hari kuota habis, Vercel tetap
  menampilkan game, tapi pengiriman wish akan gagal sampai kuota di-reset /
  project di-upgrade.
- Jangan pernah membagikan `service_role` key Supabase atau password
  database ke siapa pun.
