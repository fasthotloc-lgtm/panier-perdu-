import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-plex", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.nom} : ${SITE.promesse}`, template: `%s · ${SITE.nom}` },
  description: SITE.description,
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: SITE.nom,
    title: SITE.promesse,
    description: SITE.description,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: SITE.promesse }],
  },
  twitter: { card: "summary_large_image", title: SITE.promesse, description: SITE.description, images: ["/og.png"] },
};

export const viewport: Viewport = { themeColor: "#f5f1e8", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${archivo.variable} ${plex.variable}`}>
      <body className="min-h-dvh flex flex-col antialiased">
        <div className="flex-1">{children}</div>
        <footer className="border-t border-trait px-5 pt-6 pb-32 text-sm text-gris">
          <div className="mx-auto max-w-xl flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/compte" className="underline-offset-4 hover:underline">Mon espace</Link>
            <Link href="/mentions-legales" className="underline-offset-4 hover:underline">Mentions légales</Link>
            <Link href="/cgv" className="underline-offset-4 hover:underline">CGV</Link>
            <Link href="/confidentialite" className="underline-offset-4 hover:underline">Confidentialité</Link>
            <span>© {new Date().getFullYear()} {SITE.nom}</span>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
