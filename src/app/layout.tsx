import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/crimson-text/600.css";
import "@fontsource/crimson-text/400-italic.css";
import "./globals.css";
export const metadata: Metadata = {
  title: {
    default: "ROOMWISE — Ruang untuk kelas Anda",
    template: "%s · ROOMWISE",
  },
  description:
    "Konfirmasi, temukan, dan pinjam ruangan lintas prodi. Satu gedung, lebih banyak kemungkinan.",
  applicationName: "ROOMWISE",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "ROOMWISE" },
  icons: { icon: "/icon.svg", apple: "/icons/icon-192.png" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#6d28d9",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#main">
          Lewati ke konten
        </a>
        {children}
      </body>
    </html>
  );
}
