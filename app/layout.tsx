import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FARELL BOOST — Pilotez votre croissance",
  description: "La plateforme de pilotage de vos campagnes, prospects, contenus et commandes.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}