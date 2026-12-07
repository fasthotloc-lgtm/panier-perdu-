import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";

export const runtime = "nodejs";

// Stripe appelle cette adresse après chaque événement de paiement.
// La signature est vérifiée : personne ne peut simuler un paiement.
export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return NextResponse.json({ erreur: "Signature absente." }, { status: 400 });

  const brut = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(brut, signature, secret);
  } catch {
    return NextResponse.json({ erreur: "Signature invalide." }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object as Stripe.Checkout.Session;
      const url = s.custom_fields?.find((f) => f.key === "boutique_url")?.text?.value ?? "";
      // Étape 2 : enregistrement dans la base Supabase. Pour l'instant : journal Vercel + tableau de bord Stripe.
      console.log("[vente confirmée]", {
        session: s.id,
        email: s.customer_details?.email,
        boutique: s.metadata?.boutique,
        url,
        plan: s.metadata?.plan,
        montant: (s.amount_total ?? 0) / 100,
      });
      break;
    }
    case "invoice.payment_failed": {
      const f = event.data.object as Stripe.Invoice;
      console.log("[paiement échoué]", { client: f.customer_email, facture: f.id });
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      console.log("[résiliation]", { abonnement: sub.id });
      break;
    }
  }

  return NextResponse.json({ recu: true });
}
