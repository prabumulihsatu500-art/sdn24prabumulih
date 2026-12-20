# Buku Kerja Guru

Ruang kerja harian untuk guru: jadwal, kelas, siswa, presensi, nilai, penugasan, denah kursi, modul ajar, peta kurikulum, jurnal mengajar, perilaku, pendampingan, ulang tahun, komunikasi wali, perlengkapan, daftar periksa, kotak alat, laporan, catatan, dan pengaturan.

Aplikasi web dengan **login dan server**, berbahasa Indonesia, tanpa dependensi npm. Sandi di-hash dengan scrypt, sesi memakai cookie `HttpOnly`, dan data tiap akun tersimpan terpisah di SQLite.

## Menjalankan

Persyaratan: **Node.js 24 atau lebih baru** (memakai `node:sqlite` dan `node:http` bawaan, jadi tidak perlu `npm install`).

```bash
node server.js
# atau
npm start
```

Buka `http://localhost:3000`, pilih **Daftar**, lalu buat akun. Data tersimpan di `data/app.db` dan dibuat otomatis saat pertama kali dijalankan.

### Buka di Brave

- Klik dua kali **`Buka di Brave.bat`** di folder proyek: server dinyalakan bila belum jalan, lalu Brave langsung membuka `http://localhost:3000`.
- Ingin seperti aplikasi? Di Brave desktop buka menu **⋮ → Install Buku Kerja Guru** (atau di HP: menu → **Add to Home screen**). Ikon dan manifest sudah tersedia.
- Font Plus Jakarta Sans sudah di-host lokal, jadi tidak bergantung Google Fonts dan tetap tampil normal meski Brave Shields ketat.

### Membuka dari HP di Wi-Fi yang sama

Server mendengarkan di `0.0.0.0:3000` secara default. Cari alamat IP komputer (misalnya `192.168.1.8`), lalu buka `http://192.168.1.8:3000` dari browser HP.

### Variabel lingkungan

| Variabel | Default | Keterangan |
| --- | --- | --- |
| `PORT` | `3000` | Port server |
| `HOST` | `0.0.0.0` | Alamat bind; pakai `127.0.0.1` bila hanya lokal |
| `DATA_DIR` | `./data` | Folder database SQLite |
| `ALLOW_REGISTER` | `1` | Set `0` setelah akun dibuat untuk menutup pendaftaran publik |
| `SECURE_COOKIES` | `0` | Set `1` bila diakses lewat HTTPS (juga otomatis aktif dari `X-Forwarded-Proto: https`) |
| `NODE_ENV` | – | `production` mengaktifkan cache aset statis 1 jam |

Contoh di PowerShell:

```powershell
$env:PORT='8080'; $env:ALLOW_REGISTER='0'; node server.js
```

## Deploy aktif (Cloudflare Tunnel)

- Domain: `https://guru.sd24prabumulih.my.id` dan `https://sd24prabumulih.my.id` (root)
- Database aktif: **Supabase** project `mutyfqghzvprxlddtdsq` (konfigurasi `data\supabase.json`; data SQLite lama diarsipkan di `data\app.db`)
- Tunnel: `buku-kerja-guru` (ID `1d347308-25c3-405f-9312-068d4d41650c`)
- Konfigurasi: `C:\Users\bastianferi\.cloudflared\config.yml`
- Autostart saat login Windows: `Buku Kerja Guru.vbs` di folder Startup → menjalankan `start-web.ps1` (menyalakan `node server.js` bila port 3000 mati dan `cloudflared` bila tunnel belum jalan).
- Catatan: PC harus menyala dan tersambung internet. Jika PC restart, login Windows otomatis menyalakan server + tunnel. HTTP otomatis dialihkan ke HTTPS, dan cookie sesi menjadi `Secure`.
- Jika domain tidak mau terbuka di jaringan yang memakai AdGuard DNS (`94.140.14.14` / `94.140.15.15`), itu karena AdGuard memblokir domain yang baru didaftarkan. Solusi: aktifkan **Secure DNS (Cloudflare 1.1.1.1)** di Brave (Settings → Privacy and security → Security → Use secure DNS), atau ganti DNS Wi-Fi/router ke `1.1.1.1` dan `8.8.8.8`. Di jaringan lain/HP dengan data seluler domain langsung bisa dibuka.

## Database & backup

Database SQLite ada di **`D:\WEB SEKOLAH\data\app.db`** (dengan `app.db-wal` dan `app.db-shm` saat server jalan). Data tidak disimpan di Cloudflare — Cloudflare hanya meneruskan HTTPS ke PC ini.

- **Backup otomatis:** `backup-db.mjs` membuat salinan konsisten (SQLite `VACUUM INTO`) ke `backups\app-YYYY-MM-DD_HHMMSS.db`, memeriksa integritas, dan menyimpan 14 backup terakhir.
  - Jadwal Windows Task Scheduler **"Backup Buku Kerja Guru"** setiap hari pukul 21:00.
  - Juga berjalan otomatis saat login Windows lewat `start-web.ps1`.
  - Manual: klik dua kali **`Backup Database.bat`**.
- **Cadangan per akun (portabel):** di aplikasi → **Pengaturan → Unduh cadangan** (JSON). Bisa dipulihkan lewat **Pulihkan dari cadangan** di server mana pun.
- **Salinan offsite:** cadangkan folder `backups\` ke Google Drive/flashdisk. Jika OneDrive terpasang, `backup-db.mjs` otomatis menyalin ke `OneDrive\Backup Buku Kerja Guru`; atau set env `BACKUP_COPY_DIR` ke folder lain.
- **Restore database:**
  1. Hentikan server: `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -match 'server.js' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`
  2. Salin file backup pilihan ke `data\app.db`, lalu hapus `data\app.db-wal` dan `data\app.db-shm`.
  3. Jalankan lagi `start-web.ps1` atau `Buka di Brave.bat`.

## Pakai Supabase (sedang aktif)

> Status saat ini: server memakai Supabase project `mutyfqghzvprxlddtdsq`. Akun lama (`baymaxfery@gmail.com`) dan data planner-nya sudah dimigrasikan. Jika ingin kembali ke SQLite, hapus/rename `data\supabase.json` lalu restart server.

Server bisa memakai Supabase (PostgreSQL cloud) sebagai database pengganti SQLite, tanpa mengubah frontend. Login, hash sandi, cookie sesi, dan sinkronisasi revisi tetap ditangani server.

1. Buat project gratis di **supabase.com**.
2. Buka **SQL Editor → New query**, tempel seluruh isi **`supabase-schema.sql`**, lalu **Run**.
3. Buka **Project Settings → API**, salin **Project URL** dan **`service_role` key** (bukan `anon` key; jangan bocorkan).
4. Salin `supabase-config.example.json` menjadi **`data\supabase.json`**, isi `url` dan `serviceKey`. Alternatif: set env `SUPABASE_URL` dan `SUPABASE_SERVICE_KEY`.
5. Pindahkan data lama (server boleh tetap jalan):
   ```powershell
   node migrate-to-supabase.mjs
   ```
   Script membuat user di Supabase, memetakan ID, menyalin planner tiap akun, dan menampilkan ringkasan. Sesi lama tidak ikut; pengguna login ulang.
6. Restart server (hentikan `node server.js` lalu jalankan `start-web.ps1`). Log akan menampilkan `Database: Supabase (https://...)`.

Catatan:
- Setelah mode Supabase aktif, `data\app.db` lama tetap disimpan sebagai arsip; data baru masuk ke Supabase.
- `backup-db.mjs` otomatis mendeteksi Supabase dan mengekspor `backups\supabase-YYYY-MM-DD_HHMMSS.json` (users + planners, termasuk hash sandi untuk restore). Task harian jam 21:00 tetap berlaku dan sekaligus menjaga project Supabase tidak di-pause karena ada aktivitas.
- Kalau URL/key salah atau tabel belum dibuat, server tetap jalan dalam mode Supabase dan menampilkan peringatan di log; perbaiki `data\supabase.json` lalu restart.
- Untuk membatalkan, hapus `data\supabase.json` dan restart → server kembali memakai SQLite lama.

## Deploy ke Vercel gratis (tanpa kartu, tanpa PC menyala)

> Render sekarang meminta verifikasi kartu kredit (Add Card) untuk akun ini sehingga tidak bisa dilewati. Vercel Hobby tidak meminta kartu dan mendukung GitHub + Supabase + custom domain.

File yang disiapkan: **`vercel.json`** dan folder **`api/`** (6 endpoint tipis yang memanggil `handleRequest` di `server.js`). Folder `public/` otomatis disajikan Vercel.

1. Buka **vercel.com** → login pakai GitHub (`baymaxfery` sudah jadi collaborator repo `prabumulihsatu500-art/sdn24prabumulih`).
2. **Add New → Project → Import Git Repository** → pilih `sdn24prabumulih` (kalau belum muncul: **Adjust GitHub App Permissions** → izinkan repo itu).
3. Atur:
   - Framework Preset: **Other**
   - Root Directory: `./`
   - Build Command: kosongkan / override off
   - Output Directory: default
4. Tambahkan **Environment Variables** (untuk Production):
   - `SUPABASE_URL` = `https://mutyfqghzvprxlddtdsq.supabase.co`
   - `SUPABASE_SERVICE_KEY` = secret key `sb_secret_...`
   - `SECURE_COOKIES` = `1`
   - `ALLOW_REGISTER` = `1` (ubah ke `0` setelah semua akun dibuat)
   - `NODE_ENV` = `production`
5. Klik **Deploy** → tunggu selesai → buka URL `https://<nama-project>.vercel.app`, cek login dan data (sama karena memakai Supabase).
6. **Custom domain:** project Vercel → **Settings → Domains** → tambahkan `guru.sd24prabumulih.my.id` dan `sd24prabumulih.my.id`. Vercel menampilkan record DNS (biasanya A `76.76.21.21` untuk root dan CNAME `cname.vercel-dns.com` untuk subdomain). Di Cloudflare → DNS, ganti CNAME tunnel lama dengan record dari Vercel, Proxy status **DNS only** (awan abu-abu). Tunggu sertifikat aktif.
7. Setelah domain via Vercel jalan, PC tidak perlu nyala lagi. Tunnel/autostart di PC opsional sebagai cadangan.

Catatan Vercel Hobby: hanya untuk penggunaan non-komersial; kuota ±100 GB transfer, 1 juta invocations, 4 CPU-hours per bulan; function cold start cepat (bukan tidur 1 menit seperti Render). Backup harian di PC tetap jalan hanya saat PC menyala — jalankan `Backup Database.bat` berkala.

## Deploy ke Render gratis (terkendala verifikasi kartu)

Database sudah di Supabase, jadi server Node bisa dipindah ke Render free. File yang sudah disiapkan: **`Dockerfile`**, **`render.yaml`**, **`.dockerignore`**.

1. **Push ke GitHub** (repo boleh private). Dari `D:\WEB SEKOLAH`:
   ```powershell
   git init
   git config user.name "Nama Anda"
   git config user.email "email@anda"
   git add .
   git commit -m "Buku Kerja Guru"
   git branch -M main
   git remote add origin https://github.com/USERNAME/buku-kerja-guru.git
   git push -u origin main
   ```
   `data/` (berisi `supabase.json`), `backups/`, dan `.tmp/` sudah di-ignore Git — jangan pernah di-commit.
2. Buka **dashboard.render.com** → **New → Blueprint** → pilih repo tadi. Render membaca `render.yaml` dan akan meminta:
   - `SUPABASE_URL` = `https://mutyfqghzvprxlddtdsq.supabase.co`
   - `SUPABASE_SERVICE_KEY` = secret key (`sb_secret_...`)
   Setujui lalu **Apply**. Biarkan `ALLOW_REGISTER=1` dulu supaya akun keluarga bisa daftar; setelah semua akun dibuat ubah ke `0` di tab Environment.
3. Tunggu deploy selesai, cek URL sementara `https://buku-kerja-guru.onrender.com` (login & data harus sama karena memakai Supabase).
4. **Custom domain:** di service Render → **Settings → Custom Domains** → tambahkan `guru.sd24prabumulih.my.id` dan `sd24prabumulih.my.id`. Render menampilkan target DNS (biasanya `<nama-service>.onrender.com`). Di Cloudflare → DNS: ganti CNAME `@` dan `guru` (yang saat ini mengarah ke tunnel) menjadi target Render, Proxy status **DNS only** (awan abu-abu). Tunggu sertifikat HTTPS Render aktif.
5. Setelah domain jalan lewat Render, PC tidak perlu menyala lagi: hentikan tunnel dan hapus autostart `Buku Kerja Guru.vbs` (opsional, bisa disimpan sebagai cadangan). Backup harian di PC hanya jalan saat PC nyala — jalankan `Backup Database.bat` berkala atau ekspor dari dashboard Supabase.

Catatan Render free: service tidur setelah 15 menit tanpa pengunjung dan bangun ±1 menit saat dibuka; kuota ±750 jam/bulan, 512 MB RAM, 5 GB bandwidth/bulan. Cold start ini hanya terasa pada kunjungan pertama setelah lama sepi.

## Deploy alternatif

- Jalankan di VPS/PC dengan Node.js 24+, di belakang reverse proxy HTTPS (Nginx, Caddy, atau Cloudflare Tunnel).
- Arahkan domain ke port aplikasi, lalu set `ALLOW_REGISTER=0` setelah akun keluarga dibuat.
- Pastikan folder `data/` ikut dipersist dan dicadangkan (salin `data/app.db` saat server berhenti, atau pakai tombol **Unduh cadangan** di Pengaturan).
- Jangan menaruh berkas `.db` di folder publik. Aplikasi menyimpan semuanya di luar `public/`.

## Keamanan

- Sandi di-hash dengan `scrypt` + salt per akun; tidak pernah disimpan sebagai teks biasa.
- Sesi berupa token acak 256-bit, disimpan sebagai hash di database, dikirim lewat cookie `HttpOnly`, `SameSite=Lax` (dan `Secure` di HTTPS).
- Login dibatasi 12 percobaan gagal per 10 menit per IP + email.
- Semua input ditampilkan dengan escaping; header CSP membatasi skrip ke origin sendiri.
- Data tiap akun diisolasi dengan `user_id`; sinkronisasi antar perangkat memakai nomor revisi untuk mendeteksi konflik.
- Perubahan sandi mencabut semua sesi lain.

## Fitur

- **Hari ini** — Beranda (ringkasan, jadwal dan tugas hari ini), Jadwal, Kalender (libur nasional 2026–2027), Tugas.
- **Kelas saya** — Kelas, Siswa (tambah, ubah, tempel daftar nama), Presensi (H/S/I/A + rekap), Nilai (asesmen + KKTP), Penugasan, Denah kursi.
- **Perangkat ajar** — Modul ajar (cetak), Peta kurikulum, Jurnal mengajar (cetak).
- **Pendampingan siswa** — Perilaku dan karakter, Pendampingan, Ulang tahun.
- **Wali murid dan sekolah** — Komunikasi wali (templat WhatsApp), Perlengkapan, Daftar periksa.
- **Lainnya** — Kotak alat guru (timer, pilih siswa acak, pembagi kelompok, tautan cepat), Laporan (rekap bulanan + unduh CSV), Catatan, Pengaturan (profil, akun, ubah sandi, cadangan JSON, pemulihan, muat data contoh, hapus semua data).

Data tersimpan otomatis ke akun (tersinkron antar perangkat) dengan salinan lokal di browser untuk kondisi offline. Indikator status simpan ada di bagian bawah sidebar dan topbar mobile.

## Struktur

```
server.js              Server HTTP + API + autentikasi (tanpa dependensi; export handler untuk Vercel)
api/*.js               Endpoint serverless Vercel (memanggil handleRequest)
vercel.json            Konfigurasi header keamanan + deploy Vercel
Dockerfile / render.yaml Opsional untuk Render/Docker (butuh verifikasi kartu)
storage.mjs            Lapisan database: SQLite lokal atau Supabase REST
supabase-schema.sql    Skema tabel Supabase (users, sessions, planners)
migrate-to-supabase.mjs Script migrasi data SQLite -> Supabase
backup-db.mjs          Backup otomatis SQLite (VACUUM INTO) / ekspor Supabase
start-web.ps1          Menyalakan server + tunnel + backup (dipakai autostart)
buka-brave.ps1         Membuka aplikasi di Brave
public/
  index.html           Halaman masuk/daftar dan kerangka aplikasi
  css/fonts.css        @font-face lokal Plus Jakarta Sans
  css/app.css          Sistem desain dasar komponen
  css/sky.css          Tampilan dashboard biru langit + efek animasi
  fonts/               File font lokal (tanpa Google Fonts)
  icons/               Ikon aplikasi 192/512 + apple-touch-icon
  manifest.webmanifest Manifest PWA (bisa di-install dari Brave/Chrome)
  sw.js                Service worker minimal (network-only)
  js/
    main.js            Autentikasi, shell, router, delegasi event
    state.js           Bentuk data, state, registry halaman/aksi
    store.js           Sinkronisasi server + cache lokal + konflik
    api.js             Klien API
    ui.js              Ikon garis, dialog, toast, komponen
    util.js            Format tanggal/angka, escaping
    sample.js          Data contoh
    pages-*.js         Halaman-halaman aplikasi
data/app.db            Database SQLite (dibuat otomatis, di-ignore git)
```

## Catatan desain

Aplikasi ini memakai palet **biru langit** bergaya dashboard yang membulat dan ceria: latar biru langit muda (`#eaf4ff`), sidebar putih kebiruan (`#f8fbff`), kartu putih dengan sudut 20–28px, tinta biru tua (`#14294a`), aksen utama biru (`#2f80ff`), dan font Plus Jakarta Sans. Beranda punya hero bergambar maskot burung hantu biru, topbar pencarian, kartu kelas aktif, pintasan warna, kartu kelas, serta rail kanan berisi ring kehadiran, daftar tugas, dan progres tugas.

**Warna per bagian** tetap dipakai agar navigasi dan tiap halaman mudah dikenali, dalam keluarga biru:

- Biru langit untuk Hari ini, biru royal untuk Kelas saya, biru sian untuk Perangkat ajar, indigo untuk Pendampingan siswa, biru baja untuk Wali murid dan sekolah, biru laut untuk Lainnya.
- Warna aksen halaman ikut mengubah tombol utama, garis bawah judul, fokus input, tab aktif, dan dialog.
- Tiap kelas punya warna biru sendiri yang tampil di kartu kelas, jam jadwal, agenda Beranda, dan denah kursi (papan tulis biru tua).
- Kartu statistik dan akses cepat berwarna pastel biru, event kalender memakai beberapa nuansa biru, dan ringkasan presensi/nilai diwarnai sesuai maknanya (hijau hadir, biru sakit, jingga izin, merah alpa).

Sentuhan interaktif dan efek: pencarian menu/kelas/siswa di topbar (ketik lalu Enter), maskot mengambang dan melambai, awan bergerak, bintang berkelap-kelip, ring kehadiran beranimasi, angka berhitung, progress bar tumbuh, filter hari di Jadwal, titik hari di kartu kehadiran membuka presensi tanggal tersebut, baris siswa tersorot dari hasil pencarian, kartu dan tombol terangkat saat hover, efek kilau di tombol utama, animasi masuk berurutan antar halaman, serta timer dengan ring progres. Semua animasi menghormati `prefers-reduced-motion`.

Tipografi Plus Jakarta Sans, maskot burung hantu biru sebagai identitas, tanpa pelacak iklan atau langganan.

Proses penyederhanaan antarmuka mengikuti *unslop* oleh Damir Sokolovsky ([@heydamir](https://x.com/heydamir), CC BY 4.0).
