import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import "../globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-poppins", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Admin | Nepal Online Sewa", template: "%s | Admin | Nepal Online Sewa" },
  robots: { index: false, follow: false },
  icons: { icon: "/brand/logo.jpg" },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable} antialiased`}>
      <body className="min-h-screen bg-[#fff6dc] font-sans">{children}</body>
    </html>
  );
}
