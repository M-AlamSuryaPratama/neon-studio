import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "N3ON Studio Command Center",
  description: "AI Agent content production orchestration dashboard",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">{children}</body>
    </html>
  );
}
