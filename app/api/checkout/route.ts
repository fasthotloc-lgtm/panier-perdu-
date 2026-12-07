import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { COMMANDES, PANIER, RELANCE, trouver } from "@/lib/estimation";
import { nettoyerBoutique } from "@/lib/relances";

export const runtime = "nodejs";

// Crée une session Stripe Checkout. Tout est validé ici, côté serveur.
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ erreur: "Requête invalide." }, { status: 400 });
  }

  const plan = body.plan === "mensuel" || body.plan === "annuel" ? body.plan : null;
  if (!plan) return NextResponse.json({ erreur: "Formule inconnue." }, { status: 400 });

  const prix = plan === "mensuel" ? process.env.STRIPE_PRICE_MENSUEL : process.env.STRIPE_PRICE_ANNUEL;
  if (!prix || !process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json({ erreur: "Le paiement n'est pas encore activé. Réessaie dans quelques minutes." }, { status: 503 });
  }

  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const commandes = trouver(COMMANDES, str(body.commandes))?.label ?? "non précisé";
  const panier = trouver(PANIER, str(body.panier))?.label ?? "non précisé";
  const relance = trouver(RELANCE, str(body.relance))?.label ?? "non précisé";
  const boutique = nettoyerBoutique(str(body.boutique));

  const origine = new URL(req.url).origin;
  const metadata = { boutique, commandes, panier, relance, plan };

  try {
    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: prix, quantity: 1 }],
      locale: "fr",
      success_url: `${origine}/merci?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origine}/?paiement=annule`,
      billing_address_collection: "required",
      custom_fields: [
        {
          key: "boutique_url",
          label: { type: "custom", custom: "Adresse de ta boutique (ex. maboutique.fr)" },
          type: "text",
          text: { minimum_length: 4, maximum_length: 120 },
        },
      ],
      metadata,
      subscription_data: { metadata },
    });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("[checkout] erreur Stripe", e);
    return NextResponse.json({ erreur: "Le paiement n'a pas pu démarrer. Aucun montant n'a été débité." }, { status: 502 });
  }
}
