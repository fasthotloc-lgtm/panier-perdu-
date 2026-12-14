import { supabaseAdmin } from "@/lib/supabase/serveur";
import { egal, jetonServeur, signature } from "@/lib/jeton";

// Vérifie le lien signé puis enregistre la désinscription. Renvoie le nom de la boutique, ou null.
export async function desinscrire(b: string, e: string, s: string, enregistrer: boolean) {
  const sb = supabaseAdmin();
  if (!sb || !/^[0-9a-f-]{36}$/.test(b) || !e || e.length > 254 || !/^[0-9a-f]{32}$/.test(s)) return null;
  const jeton = await jetonServeur(sb);
  if (!jeton || !egal(signature(jeton, b, e), s)) return null;
  const { data: boutique } = await sb.from("boutiques").select("nom").eq("id", b).maybeSingle();
  if (!boutique) return null;
  if (enregistrer) {
    const email = e.toLowerCase();
    await sb.from("desinscriptions").upsert({ boutique: b, email }, { onConflict: "boutique,email" });
    await sb.from("paniers").update({ statut: "ignore" }).eq("boutique", b).eq("email", email).in("statut", ["en_attente", "relance"]);
  }
  return boutique.nom as string;
}
