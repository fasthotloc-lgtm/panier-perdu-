import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/serveur";

// Point d'entrée du module WooCommerce installé chez le commerçant.
// Authentification : en-tête « x-panier-perdu-cle » = boutiques.cle_connexion.
// Trois messages possibles :
//   - test     : vérifie la clé (bouton « Tester la connexion » du module)
//   - panier   : un client a saisi son email au paiement puis n'a pas (encore) commandé
//   - commande : une commande est payée ; si une relance était partie, le panier compte comme récupéré

export const dynamic = "force-dynamic";

const EMAIL = /^[^\s@<>]{1,64}@[^\s@<>]{1,190}\.[a-z]{2,24}$/i;
const REF = /^[A-Za-z0-9_-]{8,64}$/;

const texte = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, max) : "";
const nombre = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n < 1_000_000 ? Math.round(n * 100) / 100 : 0;
};
const lienSur = (v: unknown) => {
  const s = texte(v, 500);
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
};
const reponse = (body: object, status = 200) => NextResponse.json(body, { status });

export async function POST(req: Request) {
  const cle = (req.headers.get("x-panier-perdu-cle") ?? "").trim();
  if (!/^[a-f0-9]{48}$/.test(cle)) return reponse({ ok: false, erreur: "cle_invalide" }, 401);

  const sb = supabaseAdmin();
  if (!sb) return reponse({ ok: false, erreur: "serveur_non_configure" }, 503);

  const { data: boutique } = await sb.from("boutiques").select("id, nom").eq("cle_connexion", cle).maybeSingle();
  if (!boutique) return reponse({ ok: false, erreur: "cle_inconnue" }, 401);

  let body: Record<string, unknown>;
  try {
    const brut = await req.text();
    if (brut.length > 50_000) return reponse({ ok: false, erreur: "trop_gros" }, 413);
    body = JSON.parse(brut);
  } catch {
    return reponse({ ok: false, erreur: "json_invalide" }, 400);
  }

  const type = body.type;

  if (type === "test") return reponse({ ok: true, boutique: boutique.nom });

  if (type === "panier") {
    const reference = texte(body.reference, 64);
    const email = texte(body.email, 254).toLowerCase();
    if (!REF.test(reference) || !EMAIL.test(email)) return reponse({ ok: false, erreur: "donnees_invalides" }, 400);

    const contenu = (Array.isArray(body.contenu) ? body.contenu : []).slice(0, 50).map((l) => {
      const ligne = (l ?? {}) as Record<string, unknown>;
      return { nom: texte(ligne.nom, 120), quantite: Math.min(999, Math.max(1, Math.floor(nombre(ligne.quantite)) || 1)), prix: nombre(ligne.prix) };
    }).filter((l) => l.nom);
    if (contenu.length === 0) return reponse({ ok: false, erreur: "panier_vide" }, 400);

    const champs = {
      email,
      prenom: texte(body.prenom, 60) || null,
      contenu,
      montant: nombre(body.montant),
      lien_reprise: lienSur(body.lien_reprise),
    };

    const { data: existant } = await sb
      .from("paniers")
      .select("id, statut")
      .eq("boutique", boutique.id)
      .eq("reference_externe", reference)
      .maybeSingle();

    if (!existant) {
      const { error } = await sb.from("paniers").insert({ boutique: boutique.id, reference_externe: reference, ...champs });
      if (error) return reponse({ ok: false, erreur: "enregistrement" }, 500);
    } else if (existant.statut === "en_attente") {
      // Le client modifie encore son panier : on repart de zéro pour le délai d'1 heure.
      await sb.from("paniers").update({ ...champs, abandonne_le: new Date().toISOString() }).eq("id", existant.id);
    } else if (existant.statut === "relance") {
      await sb.from("paniers").update(champs).eq("id", existant.id);
    }
    return reponse({ ok: true });
  }

  if (type === "commande") {
    const reference = texte(body.reference, 64);
    const email = texte(body.email, 254).toLowerCase();
    const montant = nombre(body.montant);

    let panier: { id: string; statut: string } | null = null;
    if (REF.test(reference)) {
      const { data } = await sb
        .from("paniers")
        .select("id, statut")
        .eq("boutique", boutique.id)
        .eq("reference_externe", reference)
        .maybeSingle();
      panier = data;
    }
    if (!panier && EMAIL.test(email)) {
      // Le client est revenu sans le lien (autre appareil) : on retrouve son panier récent par email.
      const depuis = new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString();
      const { data } = await sb
        .from("paniers")
        .select("id, statut")
        .eq("boutique", boutique.id)
        .eq("email", email)
        .in("statut", ["en_attente", "relance"])
        .gte("abandonne_le", depuis)
        .order("abandonne_le", { ascending: false })
        .limit(1);
      panier = data?.[0] ?? null;
    }
    if (!panier) return reponse({ ok: true, panier: false });

    if (panier.statut === "relance") {
      // Une relance est partie et le client a acheté : c'est du chiffre récupéré.
      await sb
        .from("paniers")
        .update({ statut: "recupere", recupere_le: new Date().toISOString(), montant_recupere: montant })
        .eq("id", panier.id);
    } else if (panier.statut === "en_attente") {
      // Le client a acheté avant toute relance : rien à relancer, rien à compter.
      await sb.from("paniers").update({ statut: "ignore" }).eq("id", panier.id);
    }
    return reponse({ ok: true, panier: true });
  }

  return reponse({ ok: false, erreur: "type_inconnu" }, 400);
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
