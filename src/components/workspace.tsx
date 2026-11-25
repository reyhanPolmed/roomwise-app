"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  House,
  DoorOpen,
  LogOut,
  RefreshCw,
  Clock3,
  Layers,
  Check,
  Info,
  X,
  WifiOff,
  LoaderCircle,
  CheckCircle2,
  Bell,
  Download,
  Building2,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { Brand } from "./brand";
import { campusFloors } from "@/lib/campus";
import type { Viewer, Snapshot, Room, Status } from "@/lib/types";

const statusLabel: Record<Status, string> = {
  AVAILABLE: "Tersedia",
  OCCUPIED: "Digunakan",
  PENDING: "Menunggu konfirmasi",
};
type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
function Badge({ status }: { status: Status }) {
  return (
    <span className={"status-badge " + status.toLowerCase()}>
      <span />
      {statusLabel[status]}
    </span>
  );
}
async function post(url: string, data: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? "Permintaan gagal.");
  return result;
}
function RoomDrawing({ floor }: { floor: number }) {
  return (
    <div className={"room-drawing floor-" + floor} aria-hidden="true">
      <div className="room-window">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="room-board" />
      <div className="room-desk" />
      <div className="room-door" />
      <span>LANTAI 0{floor}</span>
    </div>
  );
}

export function Workspace({
  viewer: initialViewer,
  page,
}: {
  viewer: Viewer | null;
  page: "home" | "rooms";
}) {
  const router = useRouter();
  const [data, setData] = useState<Snapshot | null>(null),
    [loading, setLoading] = useState(true),
    [fetching, setFetching] = useState(false);
  // Refresh the access mode when a session changes, including a cached public route after login.
  const viewer = data ? data.viewer : initialViewer;
  const className = viewer?.className ?? "";
  const classInitial = className.charAt(0);
  const program = viewer?.program ?? "";
  const [online, setOnline] = useState(true),
    [stale, setStale] = useState(true),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [floor, setFloor] = useState("all"),
    [availableOnly, setAvailableOnly] = useState(false),
    [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<Room | "release" | null>(null),
    [checked, setChecked] = useState(false),
    [modalError, setModalError] = useState("");
  const [install, setInstall] = useState<InstallPrompt | null>(null),
    [notificationState, setNotificationState] = useState(""),
    [pwaHint, setPwaHint] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    trigger = useRef<HTMLElement | null>(null),
    inFlight = useRef(false);
  const mounted = useRef(true);
  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    if (!navigator.onLine) {
      setOnline(false);
      setStale(true);
      setLoading(false);
      return;
    }
    inFlight.current = true;
    setFetching(true);
    try {
      const response = await fetch("/api/snapshot", { cache: "no-store" });
      if (response.status === 401) {
        router.replace("/login");
        router.refresh();
        return;
      }
      const next = await response.json();
      if (!response.ok) throw new Error(next.error);
      if (mounted.current) {
        setData(next);
        setError("");
        setStale(false);
        setOnline(navigator.onLine);
      }
    } catch (e) {
      if (mounted.current) {
        setError(e instanceof Error ? e.message : "Tidak dapat memuat data.");
        setStale(true);
      }
    } finally {
      inFlight.current = false;
      if (mounted.current) {
        setLoading(false);
        setFetching(false);
      }
    }
  }, [router]);
  useEffect(() => {
    mounted.current = true;
    const sync = () => {
      setOnline(navigator.onLine);
      if (!navigator.onLine) setStale(true);
      else void refresh();
    };
    const visible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const prompt = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallPrompt);
    };
    const installed = () => {
      setInstall(null);
      setPwaHint("ROOMWISE sudah terpasang.");
    };
    const startup = setTimeout(sync, 0);
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    window.addEventListener("focus", visible);
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("beforeinstallprompt", prompt);
    window.addEventListener("appinstalled", installed);
    if ("serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js")
        .catch(() => setPwaHint("Instalasi belum tersedia pada browser ini."));
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 60000);
    return () => {
      mounted.current = false;
      clearTimeout(startup);
      clearInterval(interval);
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      window.removeEventListener("focus", visible);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("beforeinstallprompt", prompt);
      window.removeEventListener("appinstalled", installed);
    };
  }, [refresh]);
  useEffect(() => {
    if (!data) return;
    // Use server-relative delta so client timezone/clock does not decide deadlines.
    const delay = Math.max(
      100,
      Math.min(
        2147483647,
        Date.parse(data.session.nextChange) -
          Date.parse(data.session.serverNow) +
          150,
      ),
    );
    const timer = setTimeout(() => {
      setStale(true);
      void refresh();
    }, delay);
    return () => clearTimeout(timer);
  }, [data, refresh]);
  useEffect(() => {
    if (modal) {
      if (!dialog.current?.open) dialog.current?.showModal();
    } else if (dialog.current?.open) dialog.current.close();
  }, [modal]);
  function openModal(value: Room | "release") {
    trigger.current = document.activeElement as HTMLElement;
    setModalError("");
    setChecked(false);
    setModal(value);
  }
  function closeModal() {
    if (busy) return;
    setModal(null);
    trigger.current?.focus();
  }
  const canAct =
    !!viewer && !!data?.canAct && online && !stale && !busy && !fetching;
  async function act(action: unknown) {
    if (!canAct) {
      setModalError("Perbarui status sebelum melanjutkan.");
      return;
    }
    setBusy(true);
    setError("");
    setModalError("");
    setMessage("");
    try {
      const result = await post("/api/rooms/action", action);
      setMessage(result.message);
      setModal(null);
      trigger.current?.focus();
      await refresh();
    } catch (e) {
      const text =
        e instanceof Error ? e.message : "Tindakan gagal. Silakan coba lagi.";
      await refresh();
      setError(text);
      setModalError(text);
    } finally {
      setBusy(false);
    }
  }
  async function signout() {
    setBusy(true);
    try {
      await post("/api/auth/logout", {});
      router.replace("/login");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Logout gagal.");
      setBusy(false);
    }
  }
  async function enableNotifications() {
    setNotificationState("Meminta izin…");
    try {
      if (!online)
        throw new Error("Sambungkan internet untuk mengaktifkan notifikasi.");
      if (
        !("Notification" in window) ||
        !("PushManager" in window) ||
        !("serviceWorker" in navigator)
      )
        throw new Error(
          "Browser ini belum mendukung notifikasi. Konfirmasi tetap tersedia di beranda.",
        );
      const permission = await Notification.requestPermission();
      if (permission !== "granted")
        throw new Error(
          "Notifikasi tidak diizinkan. Konfirmasi tetap tersedia di beranda.",
        );
      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        const raw = atob(data!.pushKey!.replace(/-/g, "+").replace(/_/g, "/"));
        const key = Uint8Array.from(raw, (c) => c.charCodeAt(0));
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key,
        });
      }
      await post("/api/push", subscription.toJSON());
      setNotificationState("Notifikasi aktif pada perangkat ini.");
    } catch (e) {
      setNotificationState(
        e instanceof Error ? e.message : "Notifikasi belum dapat diaktifkan.",
      );
    }
  }
  const count = data?.rooms.filter((r) => r.status === "AVAILABLE").length ?? 0;
  const usableCount = data?.session.shift ? count : 0;
  const filtered =
    data?.rooms.filter(
      (r) =>
        (floor === "all" || r.floor === Number(floor)) &&
        (!availableOnly || r.status === "AVAILABLE"),
    ) ?? [];
  const session = data?.session;
  const date = session
    ? new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }).format(new Date(session.date + "T12:00:00+07:00"))
    : "Memuat tanggal kampus…";
  const nav = (
    <>
      <Link
        href="/"
        aria-current={page === "home" ? "page" : undefined}
        className={"nav-item " + (page === "home" ? "active" : "")}
      >
        <House size={20} />
        <span>Beranda</span>
      </Link>
      <Link
        href="/rooms"
        aria-current={page === "rooms" ? "page" : undefined}
        className={"nav-item " + (page === "rooms" ? "active" : "")}
      >
        <DoorOpen size={20} />
        <span>Ruangan</span>
      </Link>
    </>
  );
  const current = data?.activeRoom;
  const prompt =
    !!data?.allocation &&
    !data.allocation.decision &&
    !session?.deadlinePassed &&
    data.canAct;
  const floorList = [...campusFloors]
    .reverse()
    .map((floor) => ({ n: floor.floor, p: floor.program }));
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/" className="brand-link" aria-label="ROOMWISE beranda">
          <Brand />
        </Link>
        <span className="sidebar-caption">RUANG KAMPUS</span>
        <nav aria-label="Navigasi utama">{nav}</nav>
        <div className="sidebar-bottom">
          <div className="building-label">
            <Building2 size={19} />
            <div>
              <strong>Satu gedung, bersama.</strong>
              <span>3 lantai · Lintas program studi</span>
            </div>
          </div>
          {viewer ? (
            <div className="sidebar-account">
              <span className="avatar">{classInitial}</span>
              <div>
                <strong>Kelas {className}</strong>
                <span>Komting · {program}</span>
              </div>
              <button
                className="icon-button"
                aria-label="Keluar dari akun"
                onClick={signout}
                disabled={busy}
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <Link className="button primary full-width" href="/login">
              Masuk sebagai komting
            </Link>
          )}
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <span className="desktop-breadcrumb">
            Ruang kampus <span>/</span>{" "}
            <strong>{page === "home" ? "Beranda" : "Ruangan"}</strong>
          </span>
          <Link href="/" className="mobile-brand" aria-label="ROOMWISE beranda">
            <Brand />
          </Link>
          <div className="topbar-right">
            <span className="session-pill">
              <Clock3 size={15} />
              {session?.label ?? "Memuat sesi…"}
            </span>
            {viewer && (
              <span className="topbar-avatar" title={"Kelas " + className}>
                {classInitial}
              </span>
            )}
          </div>
        </header>
        <main id="main" className="workspace">
          <div className="page-heading">
            <div>
              <p className="eyebrow">{date}</p>
              <h1>
                {page === "home" && viewer ? (
                  <>
                    Halo, Komting <em>{className}.</em>
                  </>
                ) : (
                  "Temukan ruang Anda."
                )}
              </h1>
              <p className="page-description">
                {!viewer
                  ? "Lihat ketersediaan ruangan kampus tanpa perlu login."
                  : page === "home"
                    ? "Ruang untuk belajar, lebih mudah diatur bersama."
                    : "Cari ruangan yang tersedia, lalu pinjam untuk kelas Anda."}
              </p>
            </div>
            <button
              className="button secondary refresh-button"
              onClick={() => void refresh()}
              disabled={fetching || !online}
              aria-label="Perbarui status ruangan"
            >
              <RefreshCw size={16} className={fetching ? "spin" : ""} />
              <span>{fetching ? "Memperbarui…" : "Perbarui"}</span>
            </button>
          </div>
          <div className="sr-only" role="status">
            {fetching ? "Memperbarui status ruangan" : ""}
          </div>
          {!viewer && (
            <div className="notice neutral">
              <Info size={19} />
              <span>
                Anda dapat melihat status ruangan. Konfirmasi dan peminjaman
                hanya untuk komting.
              </span>
              <Link className="text-link" href="/login">
                Login komting
              </Link>
            </div>
          )}
          {data?.demoTime && (
            <div className="notice warning" role="status">
              <Clock3 size={19} />
              <span>
                <strong>Mode uji lokal.</strong> Waktu aplikasi ditahan pada{" "}
                {new Intl.DateTimeFormat("id-ID", {
                  timeZone: "Asia/Jakarta",
                  hour: "2-digit",
                  minute: "2-digit",
                  hourCycle: "h23",
                }).format(new Date(data.demoTime))}{" "}
                WIB agar alur sesi dapat dicoba.
              </span>
            </div>
          )}
          {(!online || (stale && !loading && !!data)) && (
            <div className="notice warning" role="status">
              <WifiOff size={19} />
              <span>
                {!online
                  ? "Anda sedang offline."
                  : "Status belum dapat dipastikan."}{" "}
                Konfirmasi, peminjaman, dan pelepasan dinonaktifkan sampai
                status berhasil diperbarui.
              </span>
            </div>
          )}
          {error && (
            <div className="notice danger" role="alert">
              <Info size={19} />
              <span>{error}</span>
              <button
                className="text-button"
                disabled={!online || fetching}
                onClick={() => void refresh()}
              >
                Coba lagi
              </button>
            </div>
          )}
          {message && (
            <div className="notice success" role="status">
              <CheckCircle2 size={20} />
              <span>{message}</span>
              <button
                className="icon-button"
                aria-label="Tutup pesan"
                onClick={() => setMessage("")}
              >
                <X size={17} />
              </button>
            </div>
          )}
          {session && !session.shift && (
            <div className="notice neutral">
              <Clock3 size={19} />
              <span>
                <strong>Di luar sesi.</strong>{" "}
                {session.activeDay
                  ? "Peminjaman tersedia pukul 07.00–12.00 dan 13.00–18.00 WIB."
                  : "Hari ini bukan hari operasional kampus."}
              </span>
            </div>
          )}
          {viewer && session?.shift && !data?.canAct && (
            <div className="notice neutral">
              <Info size={19} />
              <span>
                Sesi kelas Anda adalah{" "}
                {viewer?.shift === "MORNING" ? "pagi" : "siang"}. Anda dapat
                melihat ruangan; tindakan tersedia saat sesi kelas Anda.
              </span>
            </div>
          )}
          {loading ? (
            <div
              className="loading-grid"
              role="status"
              aria-label="Memuat ruangan"
            >
              <div className="skeleton skeleton-large" />
              <div className="skeleton skeleton-large" />
              <div className="skeleton skeleton-small" />
            </div>
          ) : !data ? (
            <div className="empty-state">
              <DoorOpen size={32} />
              <h2>Belum dapat memuat ruangan</h2>
              <p>Periksa koneksi, lalu coba perbarui halaman.</p>
              <button
                className="button secondary"
                onClick={() => void refresh()}
                disabled={!online || fetching}
              >
                Coba kembali
              </button>
            </div>
          ) : page === "home" && viewer ? (
            <>
              <div className="dashboard-columns">
                <section
                  className={
                    "your-room panel " + (prompt ? "needs-confirmation" : "")
                  }
                  aria-labelledby="room-title"
                >
                  <div className="panel-top">
                    <span className="eyebrow">RUANGAN KELAS ANDA</span>
                    <span className="plain-meta">{session?.label}</span>
                  </div>
                  {prompt ? (
                    <>
                      <div className="confirmation-heading">
                        <span className="large-room-icon">
                          <DoorOpen size={28} />
                        </span>
                        <div>
                          <h2 id="room-title">Konfirmasi dulu, yuk.</h2>
                          <p>
                            Apakah kelas Anda menggunakan ruangan{" "}
                            <strong>{data.allocation!.code}</strong>?
                          </p>
                        </div>
                      </div>
                      <div className="deadline">
                        <Clock3 size={17} />
                        <span>
                          Jawab sebelum <strong>{session?.deadline} WIB</strong>
                        </span>
                      </div>
                      <div className="confirmation-actions">
                        <button
                          className="button primary"
                          disabled={!canAct}
                          onClick={() =>
                            void act({ type: "confirm", decision: "YES" })
                          }
                        >
                          <Check size={18} />
                          Ya, digunakan
                        </button>
                        <button
                          className="button secondary"
                          disabled={!canAct}
                          onClick={() =>
                            void act({ type: "confirm", decision: "NO" })
                          }
                        >
                          Tidak digunakan
                        </button>
                      </div>
                      <p className="helper-text">
                        Tanpa jawaban, hak alokasi dilepas setelah batas
                        konfirmasi.
                      </p>
                    </>
                  ) : current ? (
                    <>
                      <div className="current-room">
                        <div>
                          <Badge status="OCCUPIED" />
                          <h2 id="room-title">{current.code}</h2>
                          <p>
                            Lantai {current.floor} <span>·</span>{" "}
                            {current.program}
                          </p>
                        </div>
                        <span className="large-room-icon">
                          <DoorOpen size={36} />
                        </span>
                      </div>
                      <div className="room-session-line">
                        <Clock3 size={17} />
                        <span>
                          Digunakan hingga{" "}
                          <strong>{session?.endsAt} WIB</strong>
                        </span>
                      </div>
                      <button
                        className="button secondary full-width"
                        disabled={!canAct}
                        onClick={() => openModal("release")}
                      >
                        Selesai menggunakan ruangan
                      </button>
                      <p className="helper-text">
                        Selesai lebih awal? Lepaskan agar kelas lain bisa
                        menggunakan.
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="no-room-illustration">
                        <DoorOpen size={34} />
                      </div>
                      <h2 id="room-title">
                        {session?.shift
                          ? "Belum ada ruangan aktif"
                          : "Sampai jumpa di sesi berikutnya."}
                      </h2>
                      <p className="room-empty-copy">
                        {session?.shift
                          ? "Kelas Anda belum menggunakan ruangan. Temukan ruang yang tersedia untuk memulai."
                          : "Ruangan kelas Anda akan muncul saat sesi berlangsung."}
                      </p>
                      <Link className="button primary" href="/rooms">
                        Lihat ruangan
                      </Link>
                    </>
                  )}
                </section>
                <section
                  className="availability-panel panel"
                  aria-labelledby="availability-title"
                >
                  <div className="panel-top">
                    <span className="eyebrow">RUANG UNTUK BERSAMA</span>
                    <Layers size={18} />
                  </div>
                  <div className="availability-number">
                    <span>{session?.shift ? usableCount : "—"}</span>
                    <div>
                      <h2 id="availability-title">ruangan tersedia</h2>
                      <p>
                        {session?.shift
                          ? "di seluruh lantai"
                          : "Menunggu sesi aktif"}
                      </p>
                    </div>
                  </div>
                  <div className="floor-summary">
                    {floorList.map((f) => {
                      const all = data.rooms.filter((r) => r.floor === f.n);
                      const n = all.filter(
                        (r) => r.status === "AVAILABLE",
                      ).length;
                      return (
                        <Link
                          href={"/rooms?floor=" + f.n}
                          className="floor-row"
                          key={f.n}
                        >
                          <span className="floor-number">{f.n}</span>
                          <span>
                            <strong>Lantai {f.n}</strong>
                            <small>{f.p}</small>
                          </span>
                          <span className="floor-count">
                            {session?.shift ? (
                              <>
                                <strong>{n}</strong> / {all.length} tersedia
                              </>
                            ) : (
                              "Di luar sesi"
                            )}
                          </span>
                          <ChevronRight size={16} />
                        </Link>
                      );
                    })}
                  </div>
                </section>
              </div>
              <section className="rooms-preview">
                <div className="section-title">
                  <div>
                    <span className="eyebrow">PILIHAN RUANGAN</span>
                    <h2>
                      {session?.shift
                        ? "Ada ruang untuk kelas Anda."
                        : "Kenali ruang kampus."}
                    </h2>
                  </div>
                  <Link href="/rooms" className="text-link">
                    Lihat semua ruangan
                  </Link>
                </div>
                <div className="room-grid">
                  {data.rooms
                    .filter((r) => !session?.shift || r.status === "AVAILABLE")
                    .slice(0, 3)
                    .map((r) => (
                      <RoomCard
                        key={r.id}
                        room={r}
                        inSession={!!session?.shift}
                        onOpen={() => openModal(r)}
                      />
                    ))}
                </div>
                {session?.shift && count === 0 && (
                  <div className="empty-state compact">
                    <p>
                      Belum ada ruangan tersedia. Perbarui untuk melihat
                      perubahan.
                    </p>
                    <Link href="/rooms" className="text-link">
                      Lihat seluruh ruangan
                    </Link>
                  </div>
                )}
              </section>
              <div className="bottom-panels">
                <section className="reminder-card">
                  <span className="small-icon">
                    <ShieldCheck size={23} />
                  </span>
                  <div>
                    <h3>Pastikan kosong, baru pinjam.</h3>
                    <p>
                      Status berdasarkan konfirmasi komting. Tetap periksa
                      ruangan secara langsung sebelum menggunakan.
                    </p>
                  </div>
                </section>
                <section className="notification-card">
                  <Bell size={21} />
                  <div>
                    <h3>Jangan lewatkan konfirmasi.</h3>
                    <p>
                      {data.pushKey
                        ? "Aktifkan pengingat satu kali di awal sesi."
                        : "Buka beranda saat sesi dimulai untuk mengonfirmasi."}
                    </p>
                    {data.pushKey && (
                      <button
                        className="text-button"
                        onClick={() => void enableNotifications()}
                        disabled={!online}
                      >
                        Aktifkan notifikasi
                      </button>
                    )}
                    {notificationState && (
                      <p role="status" className="helper-text">
                        {notificationState}
                      </p>
                    )}
                  </div>
                </section>
              </div>
            </>
          ) : (
            <RoomsList
              data={data}
              filtered={filtered}
              floor={floor}
              setFloor={setFloor}
              availableOnly={availableOnly}
              setAvailableOnly={setAvailableOnly}
              onOpen={openModal}
            />
          )}
          <footer className="workspace-footer">
            <span>Ruang bersama, tanggung jawab bersama.</span>
            <div>
              {install && (
                <button
                  className="text-button"
                  onClick={async () => {
                    await install.prompt();
                    await install.userChoice;
                    setInstall(null);
                  }}
                >
                  <Download size={15} />
                  Pasang aplikasi
                </button>
              )}
              {viewer && (
                <button
                  className="text-button mobile-logout"
                  onClick={signout}
                  disabled={busy}
                >
                  <LogOut size={15} />
                  Keluar
                </button>
              )}
              <span>ROOMWISE</span>
            </div>
            {pwaHint && (
              <p className="helper-text" role="status">
                {pwaHint}
              </p>
            )}
          </footer>
        </main>
      </div>
      <nav className="bottom-nav" aria-label="Navigasi mobile">
        {nav}
      </nav>
      <dialog
        ref={dialog}
        className="room-dialog"
        aria-label={
          modal === "release"
            ? "Konfirmasi selesai menggunakan"
            : "Detail dan peminjaman ruangan"
        }
        onCancel={(e) => {
          e.preventDefault();
          closeModal();
        }}
        onClick={(e) => {
          if (e.target === dialog.current) closeModal();
        }}
        onClose={() => {
          if (!busy) setModal(null);
        }}
      >
        {modal && (
          <>
            <div className="dialog-header">
              <span className="eyebrow">
                {modal === "release" ? "SELESAI MENGGUNAKAN" : "DETAIL RUANGAN"}
              </span>
              <button
                className="icon-button"
                onClick={closeModal}
                disabled={busy}
                aria-label="Tutup dialog"
              >
                <X size={20} />
              </button>
            </div>
            <div className="dialog-body">
              {modal === "release" ? (
                <>
                  <span className="form-icon">
                    <DoorOpen size={26} />
                  </span>
                  <h2>Lepaskan {current?.code}?</h2>
                  <p>
                    Ruangan akan tersedia untuk kelas lain. Kelas Anda perlu
                    meminjam lagi jika ingin menggunakannya kembali.
                  </p>
                </>
              ) : (
                <>
                  <RoomDrawing floor={modal.floor} />
                  <div className="dialog-room-heading">
                    <div>
                      <h2>{modal.code}</h2>
                      <p>
                        Lantai {modal.floor} · {modal.program}
                      </p>
                    </div>
                    {session?.shift ? (
                      <Badge status={modal.status} />
                    ) : (
                      <span className="session-pill">Di luar sesi</span>
                    )}
                  </div>
                  <p className="room-reason">{modal.reason}</p>
                  <dl className="borrow-facts">
                    {viewer && (
                      <div>
                        <dt>Kelas peminjam</dt>
                        <dd>{className}</dd>
                      </div>
                    )}
                    <div>
                      <dt>Batas penggunaan</dt>
                      <dd>
                        {session?.endsAt
                          ? session.endsAt + " WIB"
                          : "Di luar sesi"}
                      </dd>
                    </div>
                  </dl>
                  {current && current.id !== modal.id && (
                    <div className="notice warning">
                      <Info size={18} />
                      <span>
                        {current.code} akan dilepas jika peminjaman ini
                        berhasil.
                      </span>
                    </div>
                  )}
                  {!current &&
                    prompt &&
                    data?.allocation?.roomId !== modal.id && (
                      <p className="helper-text">
                        Alokasi {data?.allocation?.code} yang belum dijawab akan
                        dilepas saat Anda berpindah.
                      </p>
                    )}
                  {modal.status === "AVAILABLE" && data?.canAct && (
                    <label className="check-label">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => setChecked(e.target.checked)}
                        disabled={busy}
                      />
                      <span>
                        Saya sudah memastikan ruangan kosong dan sesuai untuk
                        kelas saya.
                      </span>
                    </label>
                  )}
                </>
              )}
              {modalError && (
                <p role="alert" className="form-error">
                  {modalError}
                </p>
              )}
              {(!online || stale) && (
                <p className="form-error">
                  Status belum diperbarui. Sambungkan internet dan perbarui
                  sebelum melanjutkan.
                </p>
              )}
              <div className="dialog-actions">
                <button
                  className="button secondary"
                  onClick={closeModal}
                  disabled={busy}
                >
                  Kembali
                </button>
                {modal === "release" ? (
                  <button
                    className="button primary"
                    disabled={!canAct}
                    onClick={() => void act({ type: "release" })}
                  >
                    {busy ? <LoaderCircle size={17} className="spin" /> : null}
                    Ya, selesai
                  </button>
                ) : viewer ? (
                  <button
                    className="button primary"
                    disabled={
                      !canAct || modal.status !== "AVAILABLE" || !checked
                    }
                    onClick={() =>
                      void act({ type: "borrow", roomId: modal.id })
                    }
                  >
                    {busy ? <LoaderCircle size={17} className="spin" /> : null}
                    Pinjam ruangan
                  </button>
                ) : null}
              </div>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
function RoomCard({
  room,
  inSession,
  onOpen,
}: {
  room: Room;
  inSession: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      className="room-card"
      onClick={onOpen}
      aria-label={"Lihat ruangan " + room.code}
    >
      <div className={"room-number floor-" + room.floor}>
        <h3>C {room.code}</h3>
      </div>
      <div className="room-card-content">
        <div className="room-card-heading">
          {inSession ? (
            <Badge status={room.status} />
          ) : (
            <span className="plain-meta">Di luar sesi</span>
          )}
        </div>
        <p className="room-meta">
          Lantai {room.floor} <span>·</span> {room.program}
        </p>
        <p className="room-reason">{room.reason}</p>
        <span className="room-card-link">
          Lihat ruangan <ChevronRight size={15} />
        </span>
      </div>
    </button>
  );
}
function RoomsList({
  data,
  filtered,
  floor,
  setFloor,
  availableOnly,
  setAvailableOnly,
  onOpen,
}: {
  data: Snapshot;
  filtered: Room[];
  floor: string;
  setFloor: (v: string) => void;
  availableOnly: boolean;
  setAvailableOnly: (v: boolean) => void;
  onOpen: (r: Room) => void;
}) {
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("floor");
    if (value && ["1", "2", "3"].includes(value)) setFloor(value);
  }, [setFloor]);
  function choose(value: string) {
    setFloor(value);
    const url = new URL(window.location.href);
    if (value === "all") url.searchParams.delete("floor");
    else url.searchParams.set("floor", value);
    window.history.replaceState(null, "", url);
  }
  return (
    <>
      <div className="room-filter-bar">
        <div className="floor-tabs" aria-label="Filter lantai">
          {[
            ["all", "Semua lantai"],
            ["3", "Lantai 3"],
            ["2", "Lantai 2"],
            ["1", "Lantai 1"],
          ].map(([v, label]) => (
            <button
              key={v}
              aria-pressed={floor === v}
              className={floor === v ? "selected" : ""}
              onClick={() => choose(v)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="toggle-label">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
          />
          <span>Tersedia saja</span>
        </label>
      </div>
      <div className="results-meta">
        <p>
          <strong>{filtered.length}</strong> ruangan{" "}
          {availableOnly ? "tersedia" : "ditampilkan"}
        </p>
        <span>
          <Clock3 size={15} />
          {data.session.endsAt
            ? "Hingga " + data.session.endsAt + " WIB"
            : "Di luar sesi"}
        </span>
      </div>
      {filtered.length ? (
        <div className="room-grid all-rooms">
          {filtered.map((r) => (
            <RoomCard
              key={r.id}
              room={r}
              inSession={!!data.session.shift}
              onOpen={() => onOpen(r)}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <DoorOpen size={32} />
          <h2>Belum ada ruangan yang sesuai</h2>
          <p>Coba lantai lain atau tampilkan seluruh status ruangan.</p>
          <button
            className="button secondary"
            onClick={() => {
              choose("all");
              setAvailableOnly(false);
            }}
          >
            Reset filter
          </button>
        </div>
      )}
      <div className="notice neutral room-footnote">
        <Info size={19} />
        <span>
          Ketersediaan berdasarkan alokasi dan konfirmasi komting. Periksa
          kondisi ruangan secara langsung sebelum meminjam.
        </span>
      </div>
    </>
  );
}
