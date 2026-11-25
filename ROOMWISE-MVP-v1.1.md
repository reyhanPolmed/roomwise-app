# ROOMWISE — Lean MVP

Versi 1.1 · Revisi penyederhanaan MVP v1.0 · 25 November 2026

## 1. Tujuan produk

ROOMWISE membantu komting mengetahui ruangan yang tersedia dan meminjam ruangan lintas program studi dalam satu gedung. Sistem menggunakan alokasi kelas pagi/siang dan konfirmasi komting, bukan jadwal setiap mata kuliah atau sensor keberadaan orang.

MVP dianggap berhasil apabila komting dapat menjawab konfirmasi, melihat ruangan tersedia, meminjam satu ruangan tanpa bentrok, serta melepaskannya kembali.

## 2. Ruang lingkup dan keputusan

- Satu gedung, tiga lantai: Prodi C (lantai 1), Prodi B (lantai 2), Prodi A (lantai 3).
- Dua role: `COMTING` dan `STUDENT`. Hanya COMTING dapat login/menggunakan fitur pada MVP; halaman mahasiswa menyusul. Tidak ada role atau dashboard admin.
- Data kelas, prodi, ruangan, alokasi sesi, hari aktif dan akun komting disiapkan oleh developer melalui seed/script. Kredensial produksi tidak disimpan dalam source code.
- Mobile-first PWA: responsive, manifest, ikon, service worker untuk app shell/aset statis, HTTPS dan instalasi pada perangkat yang mendukung. Aksi yang mengubah data memerlukan koneksi internet.
- Hanya tanggal hari ini dan sesi yang sedang berjalan untuk peminjaman; satu ruangan aktif per kelas. Peminjaman langsung tanpa approval.
- Satu konfirmasi per kelas per sesi. Pilihan hanya Ya atau Tidak. Tidak ada pilihan jam masuk/keluar yang direncanakan.
- Pinjaman berlaku sejak berhasil hingga akhir sesi; dapat dilepas lebih awal. Tidak ada pemilihan rentang waktu, booking masa depan, atau perpanjangan otomatis.
- Notifikasi awal tersedia di beranda. Satu Web Push per awal sesi merupakan tahap 1b (sebelum pilot yang mengandalkan pengingat saat website tertutup); tidak ada pusat notifikasi atau pengingat berulang pada MVP.

## 3. Sesi operasional

Semua aturan berdasarkan waktu server dan zona Asia/Jakarta (WIB). Tanggal lokal kampus digunakan sebagai identitas hari.

| Sesi | Permintaan konfirmasi muncul | Deadline | Akhir |
| --- | --- | --- | --- |
| Pagi | 07.00 | 07.10 | 12.00 |
| Siang | 13.00 | 13.10 | 18.00 |

Tidak ada peminjaman sebelum sesi, selama istirahat 12.00–13.00, di luar jam operasional atau pada hari nonaktif. Jadwal hari aktif ditentukan dalam seed/config; tidak ada kalender akademik dinamis.

Permintaan konfirmasi tersedia selama 10 menit sejak awal sesi. Jawaban tepat pada deadline atau sesudahnya ditolak sebagai konfirmasi alokasi; komting dapat meminjam kembali ruangan jika masih tersedia. Keputusan hari ini tidak mengubah alokasi tetap hari berikutnya.

## 4. Status ruangan dan konfirmasi

| Status UI | Kode | Keterangan |
| --- | --- | --- |
| Menunggu konfirmasi | PENDING | Ada alokasi aktif, belum dijawab, deadline belum tiba |
| Digunakan | OCCUPIED | Alokasi dikonfirmasi Ya atau pinjaman aktif |
| Tersedia | AVAILABLE | Tidak dialokasikan, dijawab Tidak, dilepas, atau deadline terlewati |

Di luar jam operasional tampilkan banner 'Di luar sesi' dan nonaktifkan tindakan. Tidak perlu status ruangan tambahan. Pinjaman aktif ditampilkan sebagai Digunakan dengan sublabel 'Dipinjam oleh [kelas]'.

Ruangan AVAILABLE karena timeout memiliki keterangan 'Belum terverifikasi — tidak ada konfirmasi'. Ini bukan status keempat; hanya alasan ketersediaan. Ruangan yang dikonfirmasi tidak digunakan juga bukan hasil verifikasi sensor. Jangan menyatakan okupansi fisik terdeteksi oleh sistem.

### Alur konfirmasi

1. Saat sesi dimulai, komting melihat pertanyaan: 'Apakah kelas Anda menggunakan ruangan [kode]?' Jika push sudah diaktifkan, satu notifikasi mengarah ke beranda.
2. Ya: ruangan menjadi Digunakan, berlaku hingga akhir sesi atau sampai dilepas/dipindahkan.
3. Tidak: ruangan langsung Tersedia.
4. Tidak menjawab sampai 07.10/13.10: ruangan Tersedia dengan alasan timeout.
5. Setelah alokasi dilepas, komting tidak bisa mengambilnya kembali melalui tombol Ya; harus memakai mekanisme peminjaman biasa.

Status timeout dihitung dari jam server pada setiap pembacaan dan transaksi. Tidak diperlukan job pelepasan tiap ruangan. Frontend memuat ulang status saat dibuka, saat kembali aktif, setelah aksi dan setelah deadline; tombol refresh manual tersedia. Tidak memakai WebSocket.

## 5. Peminjaman dan pelepasan

### Peminjaman

1. Komting membuka daftar ruangan pada sesi kelasnya yang sedang berjalan.
2. Pilih ruangan Tersedia. Kartu menunjukkan kode, lantai, prodi, alasan tersedia dan batas akhir sesi.
3. Pastikan ruangan benar-benar kosong, terutama bila tidak ada konfirmasi. Periksa kapasitas secara langsung bila diperlukan. Jika ruangan ternyata digunakan, jangan pinjam; tidak ada modul laporan konflik pada MVP.
4. Tekan 'Pinjam ruangan' dan konfirmasi informasi kelas, ruangan, batas akhir sesi, serta pelepasan ruangan asal jika ada. Tidak ada form pemilihan tanggal/jam/tujuan.
5. Server memeriksa ulang status, sesi, otorisasi dan bentrok dalam transaksi database. Jika valid, tujuan menjadi Digunakan; alokasi atau pinjaman asal yang masih aktif dilepas secara atomik. Bila gagal, ruangan asal tetap tidak berubah.
6. Tampilkan hasil, misalnya 'Kelas A-2A pindah ke C102 hingga 12.00 WIB'. Komting menyampaikan informasi ke grup kelas secara manual.

Jika ruangan asal belum dijawab tetapi kelas memilih pindah, transaksi juga menyelesaikan alokasi asal sebagai dilepas. Peminjaman ruangan sendiri yang sudah aktif bukan transaksi baru. Kelas hanya boleh memakai satu ruangan pada sesi yang sama.

### Selesai menggunakan

Komting menekan 'Selesai menggunakan ruangan' pada beranda, baik untuk ruangan asal maupun pinjaman. Setelah konfirmasi, ruangan kembali Tersedia dan dapat dipinjam kelas lain. Tombol ini sekaligus menggantikan check-out dan pembatalan pinjaman yang terpisah. Tidak ada check-in kedua: Ya atau booking berhasil sudah merupakan laporan penggunaan.

Penggunaan otomatis berakhir pada akhir sesi. Peminjaman yang dilepas tidak mengembalikan alokasi asal; kelas harus meminjam kembali jika perlu. Tidak boleh melewati jam akhir sesi, dan pengguna diminta meninggalkan ruangan pada batas tersebut. Sistem tidak mendeteksi orang yang masih berada di ruang.

## 6. Halaman MVP

| Route | Isi |
| --- | --- |
| `/login` | Login komting, tanpa registrasi publik |
| `/` | Beranda: kelas sendiri, sesi berjalan, permintaan Ya/Tidak, ruangan aktif, tombol selesai menggunakan, ringkasan tersedia, logout |
| `/rooms` | Semua ruangan, filter lantai dan tersedia saja, kartu status, aksi pinjam dalam dialog, refresh |

Navigasi utama: Beranda dan Ruangan. Detail ruangan, konfirmasi pinjam, dan hasil pinjaman tampil dalam dialog/bottom sheet atau bagian halaman, bukan halaman baru. Tidak ada halaman profil, notifikasi, riwayat, kelas saya atau admin. Tombol aktifkan notifikasi diletakkan di beranda pada tahap 1b.

## 7. Model data minimal (konseptual)

| Tabel | Data inti |
| --- | --- |
| `classes` | id, nama, prodi |
| `users` | id, identitas login, password hash / identitas auth, role, class_id |
| `rooms` | id, kode, lantai, prodi |
| `room_allocations` | room_id, class_id, shift (MORNING/AFTERNOON) |
| `daily_confirmations` | allocation_id, date, decision (YES/NO/RELEASED), updated_at |
| `room_bookings` | room_id, class_id, date, shift, started_at, released_at (nullable) |

Satu alokasi unik per room+shift dan per class+shift. Satu konfirmasi unik per allocation+date. Tidak adanya konfirmasi setelah deadline bermakna timeout; tidak perlu menyimpan status TIMEOUT melalui job. Alokasi YES dapat diubah menjadi RELEASED jika selesai atau pindah. Alokasi yang belum dijawab dapat dicatat sebagai RELEASED saat perpindahan. Pinjaman yang belum dilepas hanya aktif dalam sesi dan tanggal terkait. Riwayat booking disimpan untuk debugging dan pemeriksaan, tanpa halaman riwayat pengguna atau audit log terpisah.

Gunakan transaksi database dengan penguncian yang konsisten atau mekanisme serialisasi setara untuk konfirmasi, peminjaman dan pelepasan. Terapkan unique constraint untuk booking aktif per ruang/tanggal/sesi dan kelas/tanggal/sesi jika database mendukung; constraint booking saja tidak cukup karena konflik juga dapat berasal dari alokasi yang masih berlaku. Semua operasi memakai pemeriksaan status server yang sama; penguncian mencakup kelas dan ruang terkait agar konfirmasi dan booking tidak dapat saling mendahului secara tidak sah. Booking dan pelepasan asal commit bersama atau rollback bersama. Penentuan ketersediaan tidak bergantung pada data cache frontend.

## 8. Backend minimum

Rute berikut bersifat usulan, dapat memakai server actions atau API biasa dalam satu aplikasi full-stack.

| Operasi | Tanggung jawab |
| --- | --- |
| Login/logout | Autentikasi serta pembatasan role COMTING |
| Get dashboard | Alokasi kelas, sesi, deadline, ruangan aktif, ringkasan |
| Get rooms | Status semua ruang pada sesi saat ini |
| Confirm room | Jawaban YES/NO milik kelas sendiri sebelum deadline |
| Borrow room | Validasi, pesan tujuan, lepas asal secara atomik |
| Release room | Lepas penggunaan/pinjaman kelas sendiri |

Gunakan satu basis data relasional, satu aplikasi full-stack dan fungsi server untuk aturan status. Tidak membutuhkan microservices, queue, ORM tertentu, atau layanan realtime. Pilihan stack final diserahkan pada developer; Next.js + PostgreSQL merupakan salah satu opsi.

## 9. Notifikasi dan PWA

**Tahap 1a:** pertanyaan konfirmasi muncul otomatis di beranda saat awal sesi. UI menunjukkan deadline. PWA dapat diinstal; cache hanya app shell/aset statis, data ruangan sensitif waktu harus diambil dari server. Jika offline, jangan mengizinkan konfirmasi atau booking; tampilkan bahwa status belum dapat dipastikan.

**Tahap 1b:** satu Web Push saat pukul 07.00/13.00 kepada komting yang memiliki alokasi pada sesi tersebut dan telah memberikan izin. Gunakan penyimpanan subscription dan satu scheduler dengan deduplikasi pengiriman per sesi. Jika push ditolak, tidak didukung atau gagal, prompt beranda tetap tersedia dan deadline tetap berlaku. Tidak perlu notifikasi pengingat kedua, WhatsApp, riwayat notifikasi, atau push ketika booking berhasil. Web Push tidak menjamin komting membaca pesan tepat waktu. Untuk pilot lapangan yang mengandalkan pemberitahuan di luar website, tahap 1b perlu selesai sebelum digunakan.

## 10. Acceptance criteria inti

| ID | Skenario | Hasil yang diharapkan |
| --- | --- | --- |
| AC-01 | Login akun komting aktif | Kelas sendiri dikenali server |
| AC-02 | Sesi pagi 07.00, belum dijawab | Menunggu konfirmasi |
| AC-03 | Ya pada 07.09 | Digunakan |
| AC-04 | Tidak sebelum deadline | Tersedia |
| AC-05 | Tidak ada jawaban tepat 07.10 / 13.10 | Tersedia, belum terverifikasi |
| AC-06 | Ya tepat deadline atau setelah deadline | Ditolak; boleh mencari ruang tersedia |
| AC-07 | Pinjam ruang tersedia | Digunakan hingga akhir sesi; asal dilepas jika masih aktif |
| AC-08 | Dua kelas bersamaan meminjam ruang yang sama | Maksimal satu berhasil |
| AC-09 | Dua permintaan kelas yang sama bersamaan atau konfirmasi vs booking | Tidak menghasilkan dua ruang aktif atau menimpa booking kelas lain |
| AC-10 | Booking gagal karena konflik | Ruang asal tidak berubah |
| AC-11 | Selesai menggunakan | Ruang tersedia; asal tidak dipulihkan otomatis |
| AC-12 | Akhir sesi, hari berikutnya, atau jam istirahat | Pinjaman berakhir; alokasi tetap tidak berubah; aksi di luar sesi ditolak |
| AC-13 | Manipulasi class_id atau role mahasiswa | Aksi tidak berwenang ditolak di server |
| AC-14 | Data jaringan gagal atau offline | Tidak ada konfirmasi/booking palsu; status tidak diklaim terbaru |
| AC-15 | Push tidak diizinkan (tahap 1b) | Prompt beranda tetap muncul; deadline tidak berubah |

## 11. Urutan implementasi

1. Foundation: seed data, authentication, layout mobile-first, penentuan sesi.
2. Core: konfirmasi Ya/Tidak, status ruangan dengan timeout berbasis server, daftar/filter.
3. Borrowing: pinjam langsung, pelepasan asal, selesai menggunakan, pengujian konflik transaksi.
4. PWA: manifest, service worker minimal, kondisi offline, instalasi.
5. Tahap 1b: satu push awal sesi; pengujian izin perangkat dan scheduler.

## 12. Di luar MVP

Halaman mahasiswa, dashboard admin, registrasi mandiri, jadwal mata kuliah, interval parsial, masuk terlambat terjadwal, booking masa depan, multi-booking, check-in terpisah, pengingat berulang, pusat notifikasi, riwayat pengguna, laporan konflik, kapasitas/fasilitas terstruktur, approval, kalender akademik dinamis, WebSocket, sensor IoT, QR, AI, analitik, dan integrasi sistem akademik.

## 13. Asumsi, perubahan, dan risiko

Keputusan eksplisit pengguna: hanya role komting/mahasiswa; halaman komting dahulu, data dikelola lewat coding, toleransi 10 menit, mobile-first PWA. Penyederhanaan usulan versi 1.1: tiga status, dua jawaban, pindah/pinjam sekarang sampai akhir sesi, pelepasan manual, tiga halaman, notifikasi awal pada waktu mulai (bukan 15 menit sebelumnya), push satu kali pada tahap 1b, dan tidak ada laporan konflik/riwayat terpisah. Data aktual, hari aktif dan izin lintas prodi belum tersedia.

Timeout hanya melepaskan hak alokasi berdasarkan kebijakan, bukan membuktikan kondisi fisik. Komting perlu memeriksa ruangan sebelum meminjam dan tidak menggunakan ruang yang ternyata ditempati. Tanpa admin UI atau laporan konflik, sengketa diselesaikan melalui prosedur kampus di luar aplikasi; developer dapat melakukan koreksi terkontrol di database bila diperlukan. Ketiga prodi harus menyepakati kebijakan pelepasan otomatis dan peminjaman lintas prodi sebelum pilot.

Dokumen ini menggantikan ruang lingkup MVP v1.0, bukan bukti bahwa fitur sudah diimplementasikan atau diuji. Fitur yang ditunda tidak perlu dibangun sebagai placeholder.
