# Arsitektur ROOMWISE

## Batas aplikasi

Pembaruan akses: `/`, `/rooms`, dan GET `/api/snapshot` tersedia untuk mahasiswa tanpa login. Snapshot publik mengembalikan viewer/activeRoom/allocation/pushKey null, canAct=false, serta menyembunyikan pengenal internal kelas/alokasi. Label penggunaan kelas dan status ruangan tetap dapat dilihat. POST tindakan ruangan dan subscription push tetap memanggil autentikasi komting; menambah parameter class_id atau mengubah UI tidak memberi akses tulis. Mode tampilan mengikuti snapshot terbaru agar perubahan sesi/login tidak menggunakan tampilan guest yang tersimpan.

Next.js App Router menampung halaman server, komponen interaktif, dan route handlers. PostgreSQL merupakan sumber kebenaran. Tidak ada microservice, queue, WebSocket, atau penyimpanan status ruangan di browser.

Halaman server memverifikasi sesi sebelum menampilkan area komting. Route handlers mengulangi autentikasi dan menurunkan kelas dari pengguna pada sesi. Mutasi memeriksa ulang pengguna aktif/role/kelas di dalam transaksi. Cookie opaque bersifat HttpOnly, SameSite=Lax, secure dan berprefiks __Host pada produksi; database hanya menyimpan hash token. Password menggunakan scrypt dengan salt acak. Login membatasi percobaan per email pada jendela 15 menit. Origin mutasi harus cocok dengan APP_ORIGIN dan menggunakan JSON.

## Keputusan transaksi

Untuk satu gedung pada MVP, setiap konfirmasi, booking, dan pelepasan mengambil **satu transaction advisory lock PostgreSQL** yang sama. Lock ini meliputi seluruh kelas/ruang, sehingga konflik alokasi versus booking juga diserialisasi. Ini sengaja lebih sederhana daripada urutan lock per ruang; throughput mutasi dibatasi satu transaksi pada satu waktu. Jika skala bertambah, granularitas lock dapat diubah dengan mempertahankan invariannya.

Waktu database dibaca **setelah lock diperoleh** agar permintaan yang mengantre tidak melewati deadline menggunakan waktu lama. Status dan validasi memakai fungsi yang sama. Tujuan, pelepasan booking asal, serta keputusan RELEASED asal commit bersama. Kegagalan melakukan rollback seluruhnya.

Partial unique indexes menjaga booking aktif per room/date/shift dan class/date/shift. Constraint ini merupakan perlindungan tambahan; lock dan pengecekan status bersama juga menjaga konflik dengan alokasi. Penulisan langsung database oleh script operasional harus mengikuti kebijakan aplikasi dan tidak dilakukan bersamaan tanpa penguncian yang sama.

Snapshot membaca seluruh daftar dan alokasi dalam transaksi read-only REPEATABLE READ. Tanggal berbasis WIB dan sesi eksplisit membatasi booking yang aktif; booking lama tidak dihapus atau dipulihkan sebagai alokasi.

## Presentasi

Design system sumber berasal dari produk pembaca buku. ROOMWISE mengadopsi fondasi netral/ungu, Plus Jakarta Sans Variable, Crimson Text, spacing, fokus dan pola feedback; fitur perpustakaan tidak diadopsi. Font disajikan lokal dari paket Fontsource tanpa permintaan Google Fonts saat runtime/build.

Navigasi bawah pada mobile dan sidebar pada desktop hanya berisi Beranda dan Ruangan. Detail serta tindakan memakai dialog native dengan Escape, fokus kembali ke pemicu, dan scroll latar diblokir. Ilustrasi ruangan merupakan dekorasi CSS asli dan tidak mengklaim foto/kondisi ruangan aktual.

## Notifikasi dan cache

Subscription terikat pengguna. Pengiriman tanpa payload memakai VAPID ES256; pesan tetap dirender service worker. Delivery claim unik per user/date/shift memberikan at-most-once attempt; pengiriman nyata bersifat best effort. Scheduler tepercaya berjalan terpisah dari request pengguna.

Service worker hanya menyimpan fallback dan aset statis. Navigasi memakai network-first tanpa menyimpan HTML; permintaan RSC dan API dilewatkan. Data autentikasi dan status waktu tidak menjadi cache offline.

## Deployment

Aplikasi disiapkan untuk Vercel (Node.js 22) dan pooled PostgreSQL Neon; pool memakai attachDatabasePool serta idle timeout singkat. Origin diambil dari APP_ORIGIN dan domain terpercaya yang disediakan Vercel; Host permintaan tidak dijadikan sumber kepercayaan. Migration/seed menggunakan endpoint direct dan dijalankan sekali sebelum demo, bukan pada setiap build. Endpoint push menerima GET/POST; jadwal dipasang terpisah sesuai paket hosting. Lihat DEPLOY-VERCEL.md.

Inventaris aktif berisi 19 kode ruang dari pemilik proyek. Ruangan contoh lama ditandai active=false agar riwayat tetap tersimpan dan tidak muncul dalam snapshot. Nama kelas, akun dan alokasi tetap bertanda Demo karena data kelas aktual belum diberikan. Waktu konfigurasi aktif kembali normal WIB. Koneksi Neon dan deployment cloud harus diverifikasi terpisah dari pengujian lokal.
