import Link from "next/link";
export default function NotFound() {
  return (
    <main id="main" className="error-page">
      <h1>Halaman tidak ditemukan</h1>
      <p>Kembali untuk melihat ruangan kelas Anda.</p>
      <Link className="button primary" href="/">
        Ke beranda
      </Link>
    </main>
  );
}
