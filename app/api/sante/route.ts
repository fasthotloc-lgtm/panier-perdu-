import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/serveur";

// Diagnostic : la clé secrète Supabase fonctionne-t-elle ? (ne révèle aucune donnée)
export const dynamic = "force-dynamic";

export async function GET() {
  const secret = process.env.SUPABASE_SECRET_KEY ?? "";
  const sb = supabaseAdmin();
  if (!sb) return NextResponse.json({ cle_secrete: "absente" });
  const { count, error } = await sb.from("abonnements").select("id", { count: "exact", head: true });
  return NextResponse.json({
    cle_secrete: secret.startsWith("sb_secret_") ? "format sb_secret" : secret.startsWith("eyJ") ? "format ancien (jwt)" : `format inattendu (commence par ${secret.slice(0, 3)}…)`,
    acces_base: error ? `erreur : ${error.message}` : "ok",
    abonnements: error ? null : count,
    stripe: process.env.STRIPE_SECRET_KEY ? "présente" : "absente",
    webhook: process.env.STRIPE_WEBHOOK_SECRET ? "présent" : "absent",
  });
}
