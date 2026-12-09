import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Balanz — สุขภาพดี ในแบบของคุณ",
  description: "ดูแลอาหาร การเคลื่อนไหว และสมดุลของคุณ ด้วยบันทึกสุขภาพที่เรียบง่าย",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Balanz" },
};
export const viewport: Viewport = { themeColor: "#f6f7fb", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('balanz-theme');document.documentElement.dataset.theme=t==='light'||t==='dark'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}catch(e){document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}` }}/></head><body>{children}</body></html>;
}
