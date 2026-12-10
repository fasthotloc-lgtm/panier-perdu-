import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase/serveur";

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

  const db = supabaseAdmin();
  const idDe = (v: unknown) => (typeof v === "string" ? v : (v as { id?: string } | null)?.id ?? null);

  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object as Stripe.Checkout.Session;
      const url = s.custom_fields?.find((f) => f.key === "boutique_url")?.text?.value ?? null;
      const email = s.customer_details?.email?.toLowerCase() ?? null;
      console.log("[vente confirmée]", { session: s.id, email, url, plan: s.metadata?.plan, montant: (s.amount_total ?? 0) / 100 });
      if (db && email) {
        const { error } = await db.from("abonnements").upsert(
          {
            email,
            stripe_customer_id: idDe(s.customer),
            stripe_subscription_id: idDe(s.subscription),
            formule: s.metadata?.plan === "annuel" ? "annuel" : "mensuel",
            statut: "actif",
            boutique_url: url?.slice(0, 200) ?? null,
            maj_le: new Date().toISOString(),
          },
          { onConflict: "stripe_subscription_id" },
        );
        if (error) {
          console.error("[webhook] enregistrement abonnement", error);
          return NextResponse.json({ erreur: "base" }, { status: 500 });
        }
      }
      break;
    }
    case "invoice.payment_failed": {
      const f = event.data.object as Stripe.Invoice & { subscription?: unknown; parent?: { subscription_details?: { subscription?: unknown } } };
      const sub = idDe(f.parent?.subscription_details?.subscription ?? f.subscription);
      console.log("[paiement échoué]", { client: f.customer_email, abonnement: sub });
      if (db && sub) await db.from("abonnements").update({ statut: "impaye", maj_le: new Date().toISOString() }).eq("stripe_subscription_id", sub);
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      console.log("[résiliation]", { abonnement: sub.id });
      if (db) await db.from("abonnements").update({ statut: "resilie", maj_le: new Date().toISOString() }).eq("stripe_subscription_id", sub.id);
      break;
    }
  }

  return NextResponse.json({ recu: true });
}
