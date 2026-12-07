import Stripe from "stripe";

// Client Stripe, utilisé uniquement côté serveur. La clé secrète ne quitte jamais le serveur.
export function stripe() {
  const cle = process.env.STRIPE_SECRET_KEY;
  if (!cle) throw new Error("STRIPE_SECRET_KEY manquante");
  return new Stripe(cle);
}
