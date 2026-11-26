# ROOMWISE — Panduan Singkat untuk Semua Stakeholder

**Diperbarui: 26 November 2026**  
Dokumen ini menjelaskan tujuan, cara kerja, dan susunan sistem ROOMWISE tanpa memerlukan pengetahuan pemrograman.

## 1. Apa itu ROOMWISE?

ROOMWISE membantu mahasiswa dan komting mengetahui status ruangan dalam satu gedung. Komting dapat mengonfirmasi penggunaan ruang, meminjam ruang lain yang tersedia, dan melepasnya ketika selesai.

Tujuannya adalah memudahkan pemakaian ruangan bersama antarprogram studi dan mengurangi bentrok peminjaman.

| Lantai    | Program studi         | Jumlah ruangan |
| --------- | --------------------- | -------------- |
| 1         | Teknik Elektro        | 5              |
| 2         | Teknik Elektronika    | 6              |
| 3         | Teknik Telekomunikasi | 8              |
| **Total** |                       | **19**         |

Kartu ruangan menampilkan nomor besar, misalnya **C 205**, agar mudah dikenali. Huruf C pada kartu merupakan penanda tampilan; kode ruang yang tersimpan tetap **205**.

## 2. Siapa melakukan apa?

| Pihak                      | Peran                                                                                                                |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Mahasiswa**              | Melihat status, detail, dan filter ruangan tanpa login. Tidak dapat mengubah data atau meminjam.                     |
| **Komting**                | Login untuk mengonfirmasi penggunaan, meminjam, berpindah, dan melepas ruangan bagi kelasnya sendiri.                |
| **Pengelola kampus/prodi** | Menentukan data kelas, alokasi ruang, hari aktif, dan kesepakatan penggunaan lintas prodi.                           |
| **Tim teknis**             | Memasukkan data, menyiapkan akun, memelihara aplikasi, serta menangani gangguan. Saat ini belum ada dashboard admin. |

**Alokasi** adalah penetapan ruangan asal bagi suatu kelas pada sesi tertentu. Alokasi berbeda dari peminjaman: alokasi disiapkan pengelola melalui tim teknis, sedangkan peminjaman dilakukan komting saat sesi berjalan.

## 3. Bagaimana alur penggunaannya?

### Mahasiswa: melihat ruangan

1. Buka website tanpa login.
2. Pilih lantai atau filter **Tersedia saja**.
3. Buka kartu ruangan untuk melihat keterangannya. Gunakan **Perbarui** untuk memuat status terbaru.

### Komting: mengonfirmasi ruangan asal

1. Login menggunakan akun kelas.
2. Saat sesi dimulai, jika kelas memiliki alokasi, beranda menanyakan apakah ruang tersebut digunakan.
3. Pilih **Ya** untuk menggunakan ruang atau **Tidak** untuk melepas hak penggunaan pada sesi tersebut.
4. Jika tidak dijawab hingga batas konfirmasi, ruang dapat dipinjam kelas lain.

### Komting: meminjam atau berpindah

1. Pilih ruangan berstatus **Tersedia**.
2. Periksa langsung bahwa ruang benar-benar kosong dan sesuai kebutuhan kelas.
3. Baca ruang tujuan, batas penggunaan, dan penjelasan pelepasan ruang asal pada dialog.
4. Konfirmasi peminjaman. Server memeriksa ketersediaan sekali lagi sebelum menyimpan.
5. Jika berhasil, sampaikan lokasi kepada anggota kelas melalui grup kelas atau saluran kampus.

Jika kelas masih menggunakan ruang asal, peminjaman tujuan dan pelepasan asal dilakukan sebagai satu proses. **Jika tujuan gagal diperoleh, ruang asal tetap menjadi hak kelas.** Tidak ada tahap persetujuan tambahan.

### Komting: selesai menggunakan

Tekan **Selesai menggunakan ruangan**, lalu konfirmasi. Ruang kembali tersedia bagi kelas lain. Jika tidak dilepas lebih awal, hak penggunaan tetap berakhir pada akhir sesi. Ruang asal tidak otomatis kembali setelah kelas berpindah atau selesai.

## 4. Aturan waktu dan status

Semua waktu menggunakan **WIB dari server**, bukan jam ponsel pengguna.

| Sesi  | Mulai | Konfirmasi harus dijawab sebelum | Penggunaan berakhir |
| ----- | ----- | -------------------------------- | ------------------- |
| Pagi  | 07.00 | 07.10                            | 12.00               |
| Siang | 13.00 | 13.10                            | 18.00               |

Konfirmasi tepat pada atau setelah batas tersebut ditolak. Komting masih dapat meminjam ruang yang tersedia melalui peminjaman biasa.

Peminjaman hanya untuk **hari ini, pada sesi kelas yang sedang berjalan**. Satu kelas hanya boleh menggunakan satu ruangan pada sesi yang sama. Tidak ada pemesanan untuk besok, pilihan durasi sendiri, atau perpanjangan otomatis.

Hari operasional ditentukan melalui pengaturan **ACTIVE_DAYS**; nilai bawaan adalah Senin–Jumat. Saat istirahat 12.00–13.00, di luar sesi, atau pada hari nonaktif, daftar tetap dapat dibuka tetapi tindakan penggunaan dinonaktifkan.

| Status                  | Artinya                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------ |
| **Menunggu konfirmasi** | Ruang memiliki alokasi, tetapi komting belum menjawab dan batas waktu belum lewat.   |
| **Digunakan**           | Penggunaan dikonfirmasi komting atau terdapat pinjaman aktif.                        |
| **Tersedia**            | Ruang tidak dialokasikan, dijawab Tidak, dilepas, atau batas konfirmasi sudah lewat. |

**Tersedia tidak menjamin ruangan kosong secara fisik.** Sistem memakai alokasi dan laporan komting, bukan sensor. Ruang yang tersedia karena tidak ada jawaban diberi keterangan **“Belum terverifikasi — tidak ada konfirmasi”**. Jika ternyata masih ditempati, jangan digunakan; selesaikan melalui pengelola kampus.

## 5. Bagaimana arsitekturnya?

```mermaid
flowchart TD
    U[Mahasiswa dan komting melalui browser] --> A[ROOMWISE di Vercel]
    G[Source code di GitHub] -->|Pembaruan aplikasi| A
    A <-->|Baca dan simpan data| D[(Database PostgreSQL di Neon)]
    S[Scheduler: pemicu tugas terjadwal] -->|Awal sesi| A
    A -->|Jika diaktifkan dan mendapat izin| N[Notifikasi pada perangkat komting]
```

| Bagian                | Penjelasan sederhana                                                                                                                           |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Next.js**           | Kerangka aplikasi yang menyatukan tampilan website dan proses di server. Tampilan dirancang untuk ponsel, lalu menyesuaikan layar lebih besar. |
| **Vercel**            | Tempat aplikasi dipublikasikan agar dapat diakses melalui internet.                                                                            |
| **Neon / PostgreSQL** | Tempat penyimpanan data bersama: pengguna, kelas, ruangan, alokasi, jawaban konfirmasi, dan peminjaman.                                        |
| **GitHub**            | Tempat source code dikelola. Perubahan dikirim ke repository yang terhubung dengan Vercel untuk diterapkan ke website.                         |
| **Scheduler**         | Layanan pemicu otomatis untuk pengiriman pengingat awal sesi. Bukan bagian yang menentukan status ruangan.                                     |

Ketika komting menekan **Pinjam**, server memeriksa akun, sesi, dan ketersediaan terbaru dari database. Proses perubahan diatur agar dua kelas yang bersamaan memilih ruang yang sama tidak sama-sama berhasil. Tampilan pada ponsel tidak dapat memutuskan sendiri bahwa peminjaman berhasil.

Status ruangan tetap dapat berubah berdasarkan waktu meskipun scheduler notifikasi belum dipasang. Misalnya, ruang tanpa jawaban menjadi tersedia setelah batas konfirmasi ketika status dibaca kembali.

## 6. Notifikasi dan koneksi internet

**Pengingat di beranda** muncul pada awal sesi untuk kelas yang memiliki alokasi. **Push notification**, yaitu pesan pada perangkat meskipun website tertutup, memerlukan konfigurasi server, scheduler, dukungan browser, dan izin pengguna. Push bukan jaminan bahwa pesan diterima atau dibaca tepat waktu; batas konfirmasi tetap berlaku.

Aplikasi mendukung **PWA**, yaitu website yang dapat dipasang seperti aplikasi pada perangkat yang mendukung. Saat offline, status terbaru belum dapat dipastikan. Konfirmasi, peminjaman, dan pelepasan memerlukan koneksi; perubahan tidak diantrekan diam-diam untuk dikirim kemudian.

## 7. Keamanan dan kesiapan operasional

- Hak komting diperiksa di server. Mengubah tampilan browser tidak memberi mahasiswa hak untuk meminjam.
- Kata sandi disimpan sebagai hasil pengamanan satu arah, bukan teks asli. Kredensial database dan kunci notifikasi tidak boleh masuk dokumentasi publik atau GitHub.
- Akun **TRJT23A** dan **TRJT23C** dapat digunakan pada **sesi pagi maupun siang**. Penggunaan ruang dihitung terpisah per sesi; pinjaman pagi tidak otomatis berlanjut ke siang. Ruangan asal keduanya belum ditetapkan. Penetapan alokasi pada masing-masing sesi diperlukan agar muncul pertanyaan konfirmasi ruang asal dan pengingat terkait alokasi.
- Sebelum digunakan rutin, pengelola perlu memastikan alokasi, akun, hari aktif, serta kebijakan pelepasan dan penggunaan lintas prodi sudah disepakati.
- Pengiriman push pada perangkat nyata perlu diperiksa tersendiri. Keberhasilan build atau tes lokal tidak otomatis membuktikan seluruh layanan deployment berjalan.

Untuk detail teknis, lihat [arsitektur](ARCHITECTURE.md), [aturan akses](ACCESS-RULES.md), dan [panduan deployment](DEPLOY-VERCEL.md).
