"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Brand } from "./brand";
import {
  Eye,
  EyeOff,
  DoorOpen,
  Layers,
  Check,
  LoaderCircle,
} from "lucide-react";
export function LoginForm() {
  const router = useRouter();
  const [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!navigator.onLine) {
      setError("Anda sedang offline. Sambungkan internet untuk masuk.");
      return;
    }
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.replace("/");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Tidak dapat masuk. Coba kembali.",
      );
      setBusy(false);
    }
  }
  return (
    <div className="login-page">
      <section className="login-story">
        <Brand />
        <div className="story-content">
          <span className="eyebrow">SATU GEDUNG. RUANG BERSAMA.</span>
          <h1>
            Ruang yang tepat.
            <br />
            <em>Untuk kelas Anda.</em>
          </h1>
          <p>
            Lebih mudah mencari ruangan, lebih banyak waktu untuk belajar
            bersama.
          </p>
          <div className="building-art" aria-hidden="true">
            {[3, 2, 1].map((f) => (
              <div className="building-level" key={f}>
                <span>0{f}</span>
                {[1, 2, 3, 4].map((n) => (
                  <i key={n} className={(f + n) % 3 === 0 ? "lit" : ""} />
                ))}
              </div>
            ))}
            <div className="building-base" />
          </div>
          <div className="story-benefits">
            <span>
              <Check size={16} /> Konfirmasi dalam satu langkah
            </span>
            <span>
              <Check size={16} /> Pinjam langsung lintas prodi
            </span>
          </div>
        </div>
        <span className="story-foot">
          Ruang bersama, tanggung jawab bersama.
        </span>
      </section>
      <main id="main" className="login-main">
        <div className="mobile-brand">
          <Brand />
        </div>
        <div className="login-form-wrap">
          <span className="form-icon">
            <DoorOpen size={25} />
          </span>
          <span className="eyebrow">SELAMAT DATANG, KOMTING</span>
          <h2>Masuk ke ROOMWISE</h2>
          <p>Kelola ruangan kelas Anda, mulai dari sini.</p>
          <Link href="/rooms" className="text-link">
            Mahasiswa? Lihat ruangan tanpa login
          </Link>
          <form onSubmit={submit}>
            <label htmlFor="email">Email komting</label>
            <input
              id="email"
              type="email"
              name="email"
              autoComplete="username"
              placeholder="nama@kampus.ac.id"
              required
              maxLength={254}
              disabled={busy}
            />
            <label htmlFor="password">Kata sandi</label>
            <div className="password-field">
              <input
                id="password"
                name="password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                required
                maxLength={256}
                disabled={busy}
              />
              <button
                type="button"
                className="icon-button"
                onClick={() => setShow(!show)}
                aria-label={
                  show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
                }
              >
                {show ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <button className="button primary login-submit" disabled={busy}>
              {busy ? (
                <>
                  <LoaderCircle className="spin" size={18} /> Sedang masuk…
                </>
              ) : (
                "Masuk"
              )}
            </button>
          </form>
          <p className="login-note">
            <Layers size={17} />
            Akun disiapkan oleh pengelola kampus.
            <br />
            Hubungi pengelola jika Anda belum memiliki akses.
          </p>
        </div>
        <footer className="login-footer">
          ROOMWISE <span>·</span> Ruang untuk kelas Anda.
        </footer>
      </main>
    </div>
  );
}
