import type { Metadata, Viewport } from "next";
import "./globals.css";
import { DataProvider } from "@/components/DataProvider";
import { BottomNav } from "@/components/BottomNav";
import { SWRegister } from "@/components/SWRegister";

export const metadata: Metadata = {
  title: "HOCKEY WEATHER",
  description: "Lluvias, tormentas, granizo y alertas oficiales para Alberdi, Rosario y Tío Rolo.",
  applicationName: "HOCKEY WEATHER",
  appleWebApp: { capable: true, title: "Hockey Weather", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#040915",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR">
      <body>
        <DataProvider>
          <div className="mx-auto max-w-3xl px-4 pb-28">{children}</div>
          <BottomNav />
        </DataProvider>
        <SWRegister />
      </body>
    </html>
  );
}
