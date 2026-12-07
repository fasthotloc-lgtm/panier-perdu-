import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-5 py-16">
      <p className="font-mono text-sm text-gris">ERREUR 404</p>
      <h1 className="titre mt-3 text-4xl">Cette page s'est perdue en route.</h1>
      <p className="mt-4 text-lg">Pas tes paniers, heureusement. Reviens à l'accueil pour calculer ce que ta boutique laisse filer.</p>
      <Link href="/" className="mt-8 inline-block rounded-md bg-encre px-5 py-4 font-bold text-papier">Revenir à l'accueil</Link>
    </main>
  );
}
