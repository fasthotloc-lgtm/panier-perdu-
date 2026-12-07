"use client";

import Link from "next/link";

export default function Erreur({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-5 py-16">
      <p className="font-mono text-sm text-gris">ERREUR</p>
      <h1 className="titre mt-3 text-4xl">Quelque chose a coincé.</h1>
      <p className="mt-4 text-lg">Aucun paiement n'a été effectué. Réessaie, ou reviens à l'accueil.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button onClick={reset} className="rounded-md bg-encre px-5 py-4 font-bold text-papier">Réessayer</button>
        <Link href="/" className="rounded-md border-2 border-encre px-5 py-4 font-bold">Revenir à l'accueil</Link>
      </div>
    </main>
  );
}
