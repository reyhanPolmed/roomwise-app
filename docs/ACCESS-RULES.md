# Akses mahasiswa dan akun komting

Perubahan yang diminta pemilik proyek setelah MVP v1.1: mahasiswa mengakses daftar/status ruangan tanpa login. Login hanya untuk komting.

| Akses                                     | Tanpa login | Komting login             |
| ----------------------------------------- | ----------- | ------------------------- |
| Lihat ruangan, detail, filter dan refresh | Ya          | Ya                        |
| Konfirmasi alokasi sendiri                | Tidak       | Saat sesi/deadline sesuai |
| Pinjam dan lepas ruangan sendiri          | Tidak       | Saat sesi kelas sesuai    |
| Mendaftar notifikasi                      | Tidak       | Ya                        |

TRJT23A dan TRJT23C adalah kelas Teknik Telekomunikasi dengan akses kedua sesi: MORNING (07.00–12.00) dan AFTERNOON (13.00–18.00 WIB). Pengaturan ini disimpan di Neon melalui migrasi 003 dan pembaruan both_shifts khusus kedua kelas tersebut; kelas lain tetap mengikuti sesi masing-masing. Tidak ada ruangan asal yang diasumsikan. Password tetap, di-hash dengan scrypt dan tidak disimpan pada dokumentasi/source. Akses dua sesi tidak memperpanjang pinjaman pagi ke siang dan tidak mengizinkan aksi saat istirahat/hari nonaktif.

Pengunjung publik tidak mendapat identitas pengguna, email, ruangan aktif pribadi, alokasi pribadi, kunci push, atau ID internal kelas/alokasi. Tidak ada pembuatan akun STUDENT otomatis.

Perubahan kode perlu di-push ke GitHub agar Vercel menerapkan akses publik. Pembuatan dua akun di Neon tidak memerlukan redeploy database.
