import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Farell Boost — Growth, made measurable",
  description: "The operating system for social growth, campaigns and client acquisition.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}