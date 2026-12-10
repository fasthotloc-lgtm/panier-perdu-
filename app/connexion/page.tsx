import type { Metadata } from "next";
import Link from "next/link";
import FormulaireConnexion from "./FormulaireConnexion";

export const metadata: Metadata = { title: "Connexion", robots: { index: false } };

export default async function Connexion({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  return (
    <main className="mx-auto max-w-xl px-5 py-8">
      <Link href="/" className="font-mono text-sm font-semibold">
        PANIER<span className="text-perte">·</span>PERDU
      </Link>
      <h1 className="titre mt-8 text-4xl">Accède à ton espace.</h1>
      <p className="mt-3 text-lg leading-snug">
        Entre l'email utilisé pour ton abonnement. Tu reçois un lien de connexion, sans mot de passe.
      </p>
      {erreur && (
        <p className="mt-5 rounded-md border-2 border-perte bg-carte px-4 py-3 text-[15px]" role="alert">
          Ce lien de connexion a expiré ou a déjà servi. Demande-en un nouveau ci-dessous.
        </p>
      )}
      <FormulaireConnexion />
    </main>
  );
}
