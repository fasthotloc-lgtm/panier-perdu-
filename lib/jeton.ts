import { createHmac, timingSafeEqual } from "node:crypto";

// Jeton secret stocké dans la table « reglages » (créée par 002_relances.sql).
// Il protège l'appel automatique des relances et signe les liens de désinscription.
let cache: string | null = null;

export async function jetonServeur(sb: any): Promise<string | null> {
  if (cache) return cache;
  const { data } = await sb.from("reglages").select("valeur").eq("cle", "jeton_cron").maybeSingle();
  cache = data?.valeur ?? null;
  return cache;
}

export function egal(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function signature(jeton: string, boutique: string, email: string) {
  return createHmac("sha256", jeton).update(`${boutique}|${email.toLowerCase()}`).digest("hex").slice(0, 32);
}
