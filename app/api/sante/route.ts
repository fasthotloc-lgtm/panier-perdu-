import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/serveur";

// Diagnostic : la clé secrète Supabase fonctionne-t-elle ? (ne révèle aucune donnée)
export const dynamic = "force-dynamic";

export async function GET() {
  const secret = (process.env.SUPABASE_SECRET_KEY ?? "").trim();
  const brut = process.env.SUPABASE_SECRET_KEY ?? "";
  const sb = supabaseAdmin();
  if (!sb) return NextResponse.json({ cle_secrete: "absente" });
  const { data, error } = await sb.from("abonnements").select("id").limit(100);
  const count = data?.length ?? null;
  let http = "";
  try {
    const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "") || "https://lbujklruiepiwntdjpyx.supabase.co"}/rest/v1/abonnements?select=id&limit=1`, {
      headers: { apikey: secret, Authorization: `Bearer ${secret}` },
      cache: "no-store",
    });
    http = `${r.status} ${(await r.text()).slice(0, 160)}`;
  } catch (e) {
    http = `échec réseau : ${(e as Error).message}`;
  }
  return NextResponse.json({
    cle_secrete: secret.startsWith("sb_secret_") ? "format sb_secret" : secret.startsWith("eyJ") ? "format ancien (jwt)" : `format inattendu (commence par ${secret.slice(0, 3)}…)`,
    acces_base: error ? `erreur : ${error.message || error.code || "?"} ${error.details ?? ""} ${error.hint ?? ""}` : "ok",
    reponse_brute: http,
    longueur_cle: secret.length,
    espaces_autour: brut !== secret,
    abonnements: error ? null : count,
    stripe: process.env.STRIPE_SECRET_KEY ? "présente" : "absente",
    webhook: process.env.STRIPE_WEBHOOK_SECRET ? "présent" : "absent",
  });
}
