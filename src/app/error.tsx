"use client";
export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main id="main" className="error-page">
      <h1>Layanan belum tersedia</h1>
      <p>Koneksi ke layanan belum berhasil. Silakan coba kembali.</p>
      <button className="button primary" onClick={reset}>
        Coba kembali
      </button>
    </main>
  );
}
