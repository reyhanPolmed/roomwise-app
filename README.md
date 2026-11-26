# ROOMWISE

Aplikasi full-stack Next.js App Router, React, TypeScript, dan PostgreSQL untuk konfirmasi dan peminjaman ruang lintas prodi. Tiga halaman: login, beranda, ruangan. Inventaris **19 ruangan** mengikuti data pemilik proyek: Teknik Elektro (lantai 1), Teknik Elektronika (lantai 2), Teknik Telekomunikasi (lantai 3). Akun, nama kelas bertanda Demo, dan alokasi masih data contoh.

## Menjalankan

Gunakan Node.js 22 LTS dan PostgreSQL. Versi dependensi dikunci dalam lockfile. Panduan Neon/Vercel: [DEPLOY-VERCEL.md](docs/DEPLOY-VERCEL.md).

1. Jalankan `npm ci`.
2. Salin `.env.example` menjadi `.env.local`, isi `DATABASE_URL`, `APP_ORIGIN` sesuai origin browser, hari aktif, dan `SEED_PASSWORD` minimal 12 karakter.
3. Buat database `roomwise`. Untuk PostgreSQL 18 yang sudah terpasang pada Windows, `npm run db:local` menyiapkan cluster pengembangan tersendiri pada port 55432. Alternatif Docker: atur `POSTGRES_PASSWORD`, lalu `docker compose up -d`.
4. Jalankan `npm run db:setup` untuk migrasi, pengisian inventaris/akun demo, dan verifikasi. Gunakan Neon URL jika database berada di Neon; tidak perlu menjalankan database lokal untuk konfigurasi cloud.
5. Jalankan `npm run dev`, buka **http://localhost:3000**.

Akun contoh: `a-1a@example.test`, `b-1a@example.test`, `c-1a@example.test` untuk pagi; ganti `1a` menjadi `1b` untuk siang. Kata sandi berasal dari `SEED_PASSWORD`. Seed tidak mengganti password atau data akun yang sudah ada. Jangan menggunakan seed contoh untuk akun produksi.

Cluster Windows pengembangan hanya mendengarkan 127.0.0.1 dan memakai trust authentication. Produksi harus memakai database dengan autentikasi, user terbatas, backup, dan koneksi yang sesuai lingkungan. Script lokal tidak mengubah instalasi/database aplikasi lain.

Build produksi: `npm run build`, lalu `npm start`. Produksi memerlukan HTTPS dan `APP_ORIGIN` yang tepat, termasuk saat di belakang reverse proxy. Tidak ada deployment cloud yang dilakukan.

## Perilaku utama

- Mahasiswa dapat membuka `/` atau `/rooms` tanpa akun untuk melihat dan memfilter status ruangan. Tidak ada registrasi/login mahasiswa.
- Hanya komting yang login dapat mengonfirmasi, meminjam, melepas ruangan, atau berlangganan pengingat. Pembatasan juga diperiksa di server.
- Akun komting TRJT23A dan TRJT23C dapat menggunakan sesi pagi 07.00–12.00 dan siang 13.00–18.00 WIB. Alokasi ruangan asal belum ditetapkan. Hak penggunaan dihitung terpisah untuk setiap sesi; pinjaman pagi tidak berlanjut otomatis ke siang.

Provisioning akun tambahan melalui `npm run accounts:provision` menerima array JSON dari stdin dengan email, password, className, program dan shift. Password di-hash; jangan menyimpan input kredensial dalam source code atau Git.

Untuk mencoba sesi di luar jam operasional, set `ROOMWISE_DEV_NOW=2026-11-25T07:05:00+07:00` dalam `.env.local`, lalu jalankan `npm run dev`. Waktu aplikasi akan ditahan pada 07.05 WIB dan banner mode uji muncul. Snapshot dan transaksi menggunakan waktu simulasi yang sama. Pengaturan ini diabaikan pada produksi dan tes otomatis; login, masa berlaku sesi, serta scheduler push tetap memakai waktu nyata. Hapus variabel tersebut untuk kembali ke waktu normal. Gunakan tanggal hari aktif dan akun sesi pagi (`a-1a@example.test`); untuk sesi siang, ubah jam menjadi 13:05 dan gunakan akun `1b`.

- Waktu server **Asia/Jakarta**, bukan jam perangkat. Hari aktif default Senin–Jumat; `ACTIVE_DAYS` memakai nomor 0 (Minggu) sampai 6 (Sabtu).
- Pagi 07.00–12.00; siang 13.00–18.00. Konfirmasi ditutup tepat 07.10/13.10.
- Timeout dihitung saat baca/transaksi; tidak memerlukan job untuk setiap ruangan.
- Satu ruangan per kelas; peminjaman melepas asal dalam transaksi yang sama. Kegagalan transaksi mempertahankan asal.
- Status menunjukkan laporan/alokasi penggunaan, bukan hasil sensor. Ruangan perlu diperiksa langsung sebelum dipinjam.
- Tidak ada registrasi publik, dashboard admin, booking masa depan, atau halaman mahasiswa.

## Web Push tahap 1b

Jalankan `npm run push:keys`, simpan hasil pada `VAPID_PUBLIC_KEY` dan `VAPID_PRIVATE_KEY` di lingkungan privat. Atur `VAPID_SUBJECT` ke kontak pengelola (`mailto:` atau HTTPS) dan `CRON_SECRET` acak minimal 32 karakter. Restart aplikasi setelah konfigurasi berubah.

Jalankan **satu** `npm run push:scheduler` dalam proses tepercaya yang persisten, atau jadwalkan POST ke `/api/cron/push` setiap menit dengan header `Authorization: Bearer <CRON_SECRET>`. Endpoint hanya mengirim dalam menit 07.00 atau 13.00 WIB, pada hari aktif, kepada komting beralokasi yang sudah berlangganan. Scheduler harus tersedia pada menit tersebut; tidak ada pengingat susulan.

Deduplikasi database mengklaim satu upaya per pengguna/tanggal/sesi sebelum pengiriman. Jika proses terputus setelah klaim, upaya tidak diulang: pilihan ini mencegah duplikasi dan tidak menjamin pengiriman. Beberapa perangkat dapat memiliki subscription masing-masing. Endpoint subscription dibatasi ke penyedia push browser yang didukung; 404/410 membersihkan subscription kedaluwarsa.

Push tanpa payload memakai VAPID ES256; service worker menampilkan pesan pengingat tetap tanpa data kelas. Rujukan: [RFC 8292](https://www.rfc-editor.org/rfc/rfc8292.html), [Push API](https://www.w3.org/TR/push-api/). Izin ditolak, browser tidak mendukung, atau pengiriman gagal tidak mengubah prompt maupun deadline.

Pengiriman ke penyedia push dan instalasi pada perangkat fisik masih perlu diuji di HTTPS sebelum pilot yang mengandalkan pengingat ketika situs tertutup.

## PWA dan offline

Manifest, ikon 192/512 dan maskable tersedia. Service worker menyimpan fallback offline dan aset statis saja; HTML yang berisi sesi pengguna, respons API, serta mutasi tidak di-cache. Offline memblokir aksi dan tidak mengantrekan perubahan data. Status dimuat ulang saat dibuka, kembali aktif, setelah aksi, melewati batas sesi/deadline, serta berkala ketika halaman terlihat. Instalasi mengikuti kemampuan browser; tombol muncul jika browser menyediakan install prompt.

## Pengujian

`npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e`, `npm run build`.

Untuk integrasi, buat database terpisah bernama **roomwise_test** dan set `TEST_DATABASE_URL` pada `.env.local`. Tes menolak database yang namanya berbeda; tabel pada database tes akan dikosongkan. Pengujian memakai PostgreSQL nyata dan transaksi/koneksi independen. Browser memakai Chromium Playwright (`npx playwright install chromium` jika belum tersedia).

Tes browser melakukan login dan akses data nyata. Alur visual konfirmasi/pinjam/selesai memakai fixture waktu di browser karena waktu nyata dapat berada di luar sesi; tidak ada endpoint untuk mengubah jam server. Aturan dan transaksi alur tersebut diuji langsung pada PostgreSQL dengan jam uji internal yang hanya diizinkan ketika NODE_ENV=test.

Lihat [laporan validasi](docs/VALIDATION.md) dan [arsitektur](docs/ARCHITECTURE.md). Tiket yang disetujui tersedia pada `.scratch/roomwise-mvp/issues/` di workspace ini.

## Data dan kesiapan pilot

Developer perlu mengganti seed dengan inventaris, akun, alokasi, serta hari aktif kampus yang disetujui. Ketiga prodi perlu menyepakati kebijakan timeout dan penggunaan lintas prodi. Riwayat booking disimpan untuk pemeriksaan teknis tanpa halaman riwayat pengguna. Berkas lingkungan, data lokal, cache dan screenshot tes diabaikan Git.
