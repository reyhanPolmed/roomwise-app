# Deploy ROOMWISE ke Vercel + Neon

## Status

Kode sudah disiapkan untuk Next.js pada Vercel dengan PostgreSQL Neon. Deploy dan koneksi cloud harus dibuktikan terpisah dari build lokal. Percobaan akses Neon dari lingkungan Codex ini ditolak EACCES, sehingga pengisian Neon belum dapat diklaim selesai. Kredensial yang semula ada di .env.example dipindahkan ke .env.local; .env.example kembali berupa template.

## Persiapan database

1. Gunakan Node.js 22 LTS dan jalankan `npm ci`.
2. Isi `DATABASE_URL` pooled Neon di .env.local. File privat pada workspace ini sudah memuat URL yang diberikan pemilik proyek.
3. Jalankan `npm run db:setup` dari terminal Anda. Script menghubungkan endpoint direct Neon untuk migrasi, membuat schema, mengisi inventaris dan akun demo, lalu memverifikasi daftar. Tidak ada URL/password dalam output.
4. Hasil yang benar menampilkan `connected: true`, `verified: true`, dan `activeRooms: 19` pada database baru.

Script menggunakan DATABASE_URL_UNPOOLED atau DIRECT_DATABASE_URL bila diberikan; jika hanya URL pooled Neon tersedia, hostname direct diturunkan dengan menghapus akhiran -pooler. Runtime tetap menggunakan URL pooled. Migrasi dan seed dapat diulang; seed tidak mengganti password yang sudah ada. Inventaris lama A101–C104 yang dikenal sebagai data sintetis dinonaktifkan, bukan dihapus. Kelas demo lama dipetakan ke ruangan baru; alokasi ini hanya untuk demonstrasi, bukan jadwal kampus yang telah disahkan.

## Inventaris dan akun

| Lantai | Prodi                 | Ruangan                                | Akun demo pagi    |
| ------ | --------------------- | -------------------------------------- | ----------------- |
| 1      | Teknik Elektro        | 103, 106, 107, 109, 110                | c-1a@example.test |
| 2      | Teknik Elektronika    | 202, 205, 206, 207, 208, 209           | b-1a@example.test |
| 3      | Teknik Telekomunikasi | 301, 302, 303, 304, 306, 307, 308, 309 | a-1a@example.test |

Ganti 1a menjadi 1b untuk sesi siang. Nama kelas ditandai Demo. Password akun baru berasal dari SEED_PASSWORD pada saat setup. Alokasi demo: Elektro 103, Elektronika 202, Telekomunikasi 301. Daftar ruang adalah data dari pemilik proyek; nama kelas dan alokasinya masih contoh.

## Konfigurasi Vercel

1. Push source ke repository pilihan Anda, lalu import repository tersebut di Vercel. Alternatif: gunakan Vercel CLI dari folder proyek. Remote repository dan project Vercel belum ditentukan dalam workspace ini.
2. Framework: Next.js, root directory: root proyek, Node.js: 22.x. Install: npm ci. Build: npm run build. Jangan memakai static export; aplikasi membutuhkan route server.
3. Jalankan `npm run vercel:env`. Import file privat .scratch/vercel-production.env melalui pengaturan Environment Variables Vercel. File ini tidak boleh di-commit atau dibagikan.
4. Minimal runtime: DATABASE_URL pooled Neon dan ACTIVE_DAYS. Untuk push: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, CRON_SECRET.
5. APP_ORIGIN dapat diisi dengan origin HTTPS domain utama Anda. Jika tidak diisi, aplikasi menggunakan domain deployment terpercaya dari system variables Vercel. Preview harus menggunakan database/branch Neon tersendiri agar tidak mengubah data demo utama.
6. Jangan masukkan ROOMWISE_DEV_NOW atau TEST_DATABASE_URL ke Vercel. SEED_PASSWORD hanya diperlukan pada saat setup akun, bukan runtime.
7. Deploy, lalu uji login, ketepatan prodi/19 ruang, filter, logout, manifest dan service worker.

vercel.json sengaja tidak menambahkan cron default agar dapat diimpor pada Hobby tanpa jadwal yang tidak cocok. Tidak ada migrasi/seed otomatis pada build; database disiapkan sekali sebelum demo, sehingga preview build tidak menulis ke database utama.

## Waktu normal dan demo

ROOMWISE_DEV_NOW telah dihapus dari konfigurasi aktif. Aturan kembali memakai waktu server WIB. Di luar 07.00–12.00/13.00–18.00 atau hari nonaktif, banner Di luar sesi dan penolakan aksi adalah perilaku yang benar. Untuk demo interaksi langsung, lakukan pada sesi akun yang sesuai. Seluruh penggunaan data tetap memerlukan koneksi.

## Web Push

Endpoint /api/cron/push menerima GET dan POST dengan Authorization: Bearer CRON_SECRET. Runtime maksimal endpoint disetel 60 detik. Scheduler perlu dipasang terpisah; proses setInterval lokal tidak otomatis berjalan di Vercel.

Untuk Vercel Pro, tambahkan dua entri crons ke vercel.json: path /api/cron/push dengan schedule `0 0 * * *` dan `0 6 * * *` (00.00/06.00 UTC = 07.00/13.00 WIB). Untuk Hobby gunakan scheduler eksternal dengan header autentikasi yang sama dan panggilan pada menit tersebut. Cron Hobby tidak menjamin ketepatan menit. Pengiriman tetap best effort dan dibatasi hari aktif.

Sumber: [Vercel connection pooling](https://vercel.com/kb/guide/connection-pooling-with-functions), [system variables](https://vercel.com/docs/environment-variables/system-environment-variables), [cron](https://vercel.com/docs/schedules/cron-jobs), [Neon pooling](https://neon.com/docs/connect/connection-pooling).

## Pemeriksaan sebelum push

.env.local dan .scratch diabaikan Git serta upload Vercel. .env.example hanya template tanpa kredensial. Jangan menyertakan cache, data cluster PostgreSQL, node_modules atau hasil tes. Jalankan typecheck, lint, test dan build sesuai hasil validasi. Uji browser yang memakai database lokal tidak membuktikan koneksi Neon dari Vercel.
