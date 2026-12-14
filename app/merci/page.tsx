import type { Metadata } from "next";
import Link from "next/link";
import { stripe } from "@/lib/stripe";
import { relances } from "@/lib/relances";
import { GARANTIE, SITE } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Accès ouvert", robots: { index: false } };

// Le paiement est revérifié ici, auprès de Stripe, côté serveur.
async function verifier(sessionId?: string) {
  if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return null;
  try {
    const s = await stripe().checkout.sessions.retrieve(sessionId);
    if (s.status === "complete" && s.payment_status === "paid") return s;
  } catch (e) {
    console.error("[merci] vérification impossible", e);
  }
  return null;
}

export default async function Merci({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  const session = await verifier(session_id);

  if (!session) {
    return (
      <main className="mx-auto max-w-xl px-5 py-10">
        <h1 className="titre text-4xl">Paiement non confirmé.</h1>
        <p className="mt-4 text-lg">
          Nous n'avons pas pu confirmer ton paiement. Si ta carte a été débitée, écris à {SITE.contact} : on règle ça dans la journée.
        </p>
        <Link href="/" className="mt-8 inline-block rounded-md bg-encre px-5 py-4 font-bold text-papier">Revenir à l'accueil</Link>
      </main>
    );
  }

  const r = relances(session.metadata?.boutique ?? "");
  const email = session.customer_details?.email ?? "ton adresse";

  return (
    <main className="mx-auto max-w-xl px-5 py-8">
      <p className="font-mono text-sm font-semibold">PANIER<span className="text-perte">·</span>PERDU</p>
      <h1 className="titre mt-8 text-4xl">C'est réglé. Ta séquence est à toi.</h1>
      <p className="mt-4 text-lg leading-snug">Un reçu vient de partir à <strong>{email}</strong>.</p>

      <ol className="ticket mt-6 space-y-3 p-5 text-[15px] leading-snug">
        <li><strong>1. Ouvre ton espace</strong> (bouton ci-dessous, connexion par email) : le module à installer sur ta boutique t'y attend, avec un guide pas à pas de 5 minutes. Tu préfères qu'on l'installe pour toi ? Réponds simplement au reçu.</li>
        <li><strong>2. Dès l'installation</strong>, tes deux relances partent toutes seules à chaque panier abandonné.</li>
        <li><strong>3. Ton compteur</strong> affiche, en euros, ce qu'elles t'ont rapporté.</li>
      </ol>
      <p className="mt-3 text-sm text-gris">
        Engagement : ta boutique est branchée sous {GARANTIE.miseEnService} jours, sinon tu es remboursé d'office. Une question ? {SITE.contact}
      </p>

      <Link href="/connexion" className="mt-6 inline-block w-full rounded-md bg-encre px-5 py-4 text-center font-bold text-papier">
        Ouvrir mon espace
      </Link>

      <h2 className="mt-10 text-xl font-bold">Ta séquence complète</h2>
      {[r.premiere, r.seconde].map((m, i) => (
        <article key={m.objet} className="mt-4 rounded-md border border-trait bg-carte">
          <div className="border-b border-trait px-4 py-2 font-mono text-xs text-gris">RELANCE {i + 1} · {m.quand}</div>
          <div className="px-4 py-3">
            <p className="font-bold">{m.objet}</p>
            <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{m.corps}</p>
          </div>
        </article>
      ))}
    </main>
  );
}
