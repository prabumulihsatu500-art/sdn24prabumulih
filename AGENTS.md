# Buku Kerja Guru SD 24 Prabumulih

Gunakan bahasa Indonesia. Proyek ini digunakan untuk pekerjaan harian sekitar 15 guru. Branch utama adalah main. Baca perubahan terbaru dengan git log dan git status sebelum mulai.

## Menjalankan di Codex Web

- Gunakan Node.js 24.x dan npm. Tidak ada dependensi eksternal. Tidak perlu npm install.
- Jalankan npm test untuk menguji halaman utama, autentikasi dan pemisahan data. Jalankan ulang setelah perubahan.
- Jalankan npm run preview untuk membuka http://127.0.0.1:3000 dengan SQLite baru setiap kali server dimulai. PORT dapat diatur bila perlu. Gunakan akun fiktif melalui Daftar lalu pilih Muat data contoh di beranda. Jangan masukkan data siswa asli.
- Untuk perubahan visual, periksa tampilan HP dan desktop, termasuk beranda kosong serta beranda berisi data. Periksa juga navigasi dan penyimpanan.
- Gunakan npm run preview, karena npm start mengikuti konfigurasi database mesin. Preview tidak memerlukan akses internet, Supabase, atau kredensial Vercel.

## Peta proyek dan keputusan

- server.js menangani HTTP, akun, sesi, dan data guru. api/ berisi handler Vercel. storage.mjs menyediakan SQLite dan Supabase. Pertahankan isolasi akun dan pemeriksaan revisi saat menyimpan.
- public/js/main.js mengatur navigasi dan autentikasi. state.js dan store.js mengatur status dan sinkronisasi. pages-home.js mengatur beranda. pages-*.js lain memuat fitur per halaman.
- Tampilan biru langit menggunakan public/css/app.css, sky.css lalu planner.css. Ilustrasi meja guru berada di public/icons/meja-guru.svg.
- Saat ini pendaftaran terbuka. Admin dapat membuat kode reset satu kali untuk guru yang berlaku 15 menit. Dashboard kepala sekolah tidak diminta.
- Produksi berjalan di guru.sd24prabumulih.my.id melalui Vercel dan Supabase. Domain utama sekolah dikelola terpisah. Perubahan GitHub dan deploy produksi adalah langkah berbeda. Laporkan hasil pengujian dan status deployment secara terpisah.
- Jangan masukkan .env, kunci layanan, sandi, cadangan, atau data sekolah ke Git. Gunakan data fiktif untuk pengujian.
