import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { desinscrire } from "@/lib/desinscription";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Ne plus recevoir ces rappels", robots: { index: false } };

type Params = { b?: string; e?: string; s?: string; fait?: string };

export default async function Desinscription({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const b = p.b ?? "";
  const e = p.e ?? "";
  const s = p.s ?? "";
  const boutique = await desinscrire(b, e, s, false);

  async function confirmer() {
    "use server";
    const ok = await desinscrire(b, e, s, true);
    const q = new URLSearchParams({ b, e, s, fait: ok ? "1" : "0" });
    redirect(`/desinscription?${q.toString()}`);
  }

  return (
    <main className="mx-auto max-w-xl px-5 py-12">
      {!boutique ? (
        <>
          <h1 className="titre text-4xl">Lien invalide.</h1>
          <p className="mt-4 text-lg">Ce lien de désinscription n'est pas valable. Répondez directement à l'email reçu pour demander à ne plus être contacté.</p>
        </>
      ) : p.fait === "1" ? (
        <>
          <h1 className="titre text-4xl">C'est noté.</h1>
          <p className="mt-4 text-lg">
            Vous ne recevrez plus de rappels de panier de la part de <strong>{boutique}</strong> à l'adresse {e}.
          </p>
        </>
      ) : (
        <>
          <h1 className="titre text-4xl">Ne plus recevoir ces rappels ?</h1>
          <p className="mt-4 text-lg">
            Vous ne recevrez plus de rappels de panier de la part de <strong>{boutique}</strong> à l'adresse {e}.
          </p>
          <form action={confirmer} className="mt-6">
            <button className="w-full min-h-14 rounded-md bg-encre px-5 text-lg font-bold text-papier">Confirmer</button>
          </form>
        </>
      )}
    </main>
  );
}
