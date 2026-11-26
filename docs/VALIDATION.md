# Validasi implementasi ROOMWISE

Tanggal pemeriksaan: 25 November 2026. Implementasi berdasarkan ROOMWISE-MVP-v1.1.md dan adaptasi fondasi design_system.md.

## Pembaruan akses mahasiswa dan akun komting

Pembaruan akses dua sesi: migrasi 003 dan both_shifts=true untuk TRJT23A/TRJT23C berhasil diterapkan langsung ke Neon tanpa mengganti password. Sebanyak 21 tes backend/integrasi lulus, termasuk pinjam pada pagi dan siang, pemisahan penggunaan antar sesi, konfirmasi alokasi siang, satu ruang aktif per sesi, penolakan saat istirahat/akhir sesi, serta penolakan manipulasi akses dua sesi pada kelas lain. Build/lint diperiksa kembali. Perubahan kode tetap perlu di-push/redeploy agar Vercel membaca izin baru.

Perbaikan render null dan cache development: identitas tampilan diturunkan melalui optional chaining dan fallback string; hak aksi memerlukan viewer. Tiga tes regresi browser lulus: mahasiswa tanpa login, komting menjadi anonim ketika dialog terbuka tanpa runtime error, serta bundel development yang sengaja dibuat usang dalam cache tidak mengalahkan respons server. Service worker v2 membersihkan cache v1 dan hanya menyimpan aset Next yang bertanda immutable untuk fallback offline. Lint dan build produksi diperiksa kembali.

- 18 tes backend/integrasi lulus, termasuk snapshot publik tanpa identitas pengguna/ID kelas internal dan pembatasan akses tulis.
- 5 tes browser lulus: mahasiswa melihat/filter/detail tanpa login, ketiga aksi tulis anonim ditolak HTTP 401, login/logout, responsif dan alur komting.
- Lint, TypeScript dan build produksi lulus.
- TRJT23A dan TRJT23C berhasil dibuat di Neon sebagai COMTING, sesi MORNING. Password hash diverifikasi saat provisioning; login HTTP kedua akun juga berhasil diuji ke database Neon. Password tidak dicatat dalam dokumen atau source.
- Alokasi ruangan kedua kelas belum ditentukan. Data ruangan tetap 19. Perubahan UI perlu di-push ke GitHub/redeploy untuk muncul pada website Vercel.

## Hasil awal (sebelum pembaruan akses publik)

Runtime produksi lokal juga lulus pemeriksaan login nyata, cookie __Host-roomwise Secure/HttpOnly, snapshot 12 ruang dari PostgreSQL, dan logout. Screenshot produksi tersedia di .scratch/screenshots/production-mobile.png.

Kontras numerik: teks utama 17,18:1; muted 5,74:1; tombol primer 7,10:1; status 6,53–7,24:1; feedback 5,91–6,84:1; batas kontrol 3,45:1.

| Pemeriksaan                                        | Hasil                                                                                          |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Migrasi dan seed PostgreSQL                        | Berhasil; 12 ruangan, 6 kelas/akun contoh; idempoten                                           |
| TypeScript                                         | Lulus, tanpa error                                                                             |
| ESLint                                             | Lulus, tanpa error atau warning setelah perbaikan navigasi                                     |
| Production build Next.js 16.4.6                    | Lulus; tiga halaman produk, manifest, dan route handlers tersedia                              |
| Tes waktu, transaksi, otorisasi, VAPID/deduplikasi | 14 lulus, 0 gagal                                                                              |
| Tes browser Chromium                               | 4 lulus, 0 gagal                                                                               |
| Responsive                                         | Tidak ada overflow horizontal pada 320, 360, 768, 1024, 1440 CSS px                            |
| Pembesaran teks 200%                               | Tidak ada overflow pada halaman yang diuji                                                     |
| Dialog                                             | Escape dan pengembalian fokus lulus; pinjam memerlukan checkbox pemeriksaan fisik              |
| Offline                                            | Banner tampil, mutasi/refresh dinonaktifkan; cache tidak berisi API                            |
| Izin notifikasi ditolak                            | Prompt konfirmasi dan deadline tetap tampil                                                    |
| Screenshot                                         | Desktop/mobile login, beranda, ruangan, konfirmasi dan dialog disimpan di .scratch/screenshots |

## Pemetaan acceptance criteria

| AC       | Bukti                                                                                                                  |
| -------- | ---------------------------------------------------------------------------------------------------------------------- |
| AC-01    | Browser login nyata dan snapshot PostgreSQL mengenali kelas A-1A                                                       |
| AC-02–04 | Tes integrasi pending, YES sebelum deadline, NO dan perubahan status                                                   |
| AC-05–06 | Timeout tepat deadline; konfirmasi terlambat ditolak; peminjaman biasa tetap berlaku                                   |
| AC-07    | Perpindahan dari alokasi YES maupun belum dijawab menyelesaikan asal                                                   |
| AC-08    | Dua transaksi independen satu tujuan: tepat satu berhasil                                                              |
| AC-09    | Kelas sama dua tujuan serta konfirmasi versus booking: tidak ada penggunaan ganda                                      |
| AC-10    | Tujuan terpakai mempertahankan asal; kegagalan insert yang diinjeksi setelah pelepasan juga rollback seluruh transaksi |
| AC-11    | Pelepasan idempoten, asal tidak dipulihkan, pinjam ruang sendiri tidak menggandakan booking                            |
| AC-12    | Batas WIB, istirahat, pergantian hari, hari nonaktif dan sesi kelas salah                                              |
| AC-13    | STUDENT dan kelas palsu ditolak pada layanan; route tanpa sesi dan origin palsu ditolak melalui HTTP                   |
| AC-14    | Browser offline menonaktifkan tindakan; tidak ada respons API dalam cache service worker                               |
| AC-15    | Browser dengan izin ditolak tetap menampilkan prompt dan 07:10 WIB                                                     |

## Metode dan batas bukti

Tes transaksi memakai PostgreSQL 18.3 pada cluster baru di dalam workspace, port loopback 55432, dan database terpisah roomwise_test. Tidak memakai database kampus atau database aplikasi lain.

Browser melakukan login, pengambilan status, filter, logout dan pemeriksaan origin secara nyata. Karena waktu nyata pada pengujian berada di luar sesi, alur visual Ya/pinjam/selesai memakai fixture khusus browser. Aturan bisnis dan transaksi alur yang sama diuji langsung pada PostgreSQL. Fixture tidak dikirim sebagai seed produksi dan tidak ada endpoint jam uji.

Deduplikasi scheduler diuji dengan dua pemanggilan paralel dan transport push pengganti; tanda tangan VAPID ES256 diverifikasi secara kriptografis. Ini bukan bukti pengiriman ke FCM/Apple/Mozilla/Windows atau penerimaan saat browser tertutup.

Kontras token inti diperiksa secara numerik untuk teks utama/muted, tombol primer, status, serta feedback. Pemeriksaan keyboard, label, modal dan reflow bersifat dasar; tidak ada klaim audit penuh WCAG atau pengujian screen reader/perangkat fisik. Reduced motion memiliki aturan CSS yang menonaktifkan animasi/transisi nonesensial.

Instalasi npm jaringan ditolak lingkungan; dependensi berhasil dipasang dari cache lokal dan lockfile tersedia. Pada akun sandbox Windows, tsx terkena kegagalan Node os.userInfo; pengujian dijalankan dengan shim lokal yang hanya menyediakan fallback identitas proses. Shim disimpan di .scratch dan bukan bagian runtime aplikasi. Tidak ada perubahan terhadap library global atau repositori lain.

## Belum diverifikasi sebelum pilot

- Instalasi PWA dan notifikasi pada perangkat fisik/HTTPS.
- Pengiriman push ke penyedia nyata dan penerimaan ketika browser tertutup.
- Keberlangsungan scheduler pada penyedia hosting.
- Deployment cloud, domain, TLS, backup/restore produksi dan kapasitas beban.
- Inventaris, akun, hari aktif, alokasi dan persetujuan kebijakan lintas prodi aktual.

## Artefak lokal

- Screenshot: .scratch/screenshots.
- Laporan browser: playwright-report/index.html setelah npm run test:e2e.
- Tiket disetujui: .scratch/roomwise-mvp/issues, satu file per tiket.
- Arsitektur dan keputusan: docs/ARCHITECTURE.md.
- Petunjuk setup, scheduler dan pengujian: README.md.
