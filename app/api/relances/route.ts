import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/serveur";
import { emailConfigure, envoyer } from "@/lib/email";
import { egal, jetonServeur, signature } from "@/lib/jeton";
import { decrireProduits, relances, remplir, seconde } from "@/lib/relances";
import { SITE } from "@/lib/site";

// Appelé toutes les 10 minutes par Supabase (pg_cron) : envoie les relances dues.
//   Relance 1 : 1 heure après l'abandon.
//   Relance 2 : 24 heures après l'abandon (23 h après la 1re), avec le code promo si la boutique l'a activé.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const PAR_PASSAGE = 20;
const H = 3600 * 1000;

type Boutique = {
  id: string;
  nom: string;
  proprietaire: string;
  code_promo_actif: boolean;
  code_promo: string | null;
  code_promo_pourcentage: number | null;
};

export async function POST(req: Request) {
  const sb = supabaseAdmin();
  if (!sb) return NextResponse.json({ ok: false, erreur: "base" }, { status: 503 });
  const jeton = await jetonServeur(sb);
  const recu = req.headers.get("x-jeton") ?? "";
  if (!jeton || !recu || !egal(recu, jeton)) return NextResponse.json({ ok: false }, { status: 401 });
  if (!emailConfigure()) return NextResponse.json({ ok: false, erreur: "gmail_non_configure" }, { status: 503 });

  const maintenant = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  const champsBoutique = "boutiques!inner(id, nom, proprietaire, code_promo_actif, code_promo, code_promo_pourcentage)";

  const [{ data: dues1 }, { data: dues2 }] = await Promise.all([
    sb
      .from("paniers")
      .select(`id, email, prenom, contenu, lien_reprise, ${champsBoutique}`)
      .eq("statut", "en_attente")
      .is("relance1_le", null)
      .lte("abandonne_le", iso(maintenant - 1 * H))
      .gte("abandonne_le", iso(maintenant - 72 * H))
      .order("abandonne_le")
      .limit(PAR_PASSAGE),
    sb
      .from("paniers")
      .select(`id, email, prenom, contenu, lien_reprise, ${champsBoutique}`)
      .eq("statut", "relance")
      .is("relance2_le", null)
      .lte("relance1_le", iso(maintenant - 23 * H))
      .gte("relance1_le", iso(maintenant - 7 * 24 * H))
      .order("relance1_le")
      .limit(PAR_PASSAGE),
  ]);

  const taches = [
    ...(dues1 ?? []).map((p: any) => ({ ...p, rang: 1 as const })),
    ...(dues2 ?? []).map((p: any) => ({ ...p, rang: 2 as const })),
  ].slice(0, PAR_PASSAGE);

  // Seules les boutiques dont l'abonnement est actif sont relancées.
  const proprietaires = [...new Set(taches.map((t) => (t.boutiques as Boutique).proprietaire))];
  const actifs = new Set<string>();
  const emailsCommercants = new Map<string, string>();
  if (proprietaires.length) {
    const { data: abos } = await sb.from("abonnements").select("utilisateur").in("utilisateur", proprietaires).eq("statut", "actif");
    for (const a of abos ?? []) if (a.utilisateur) actifs.add(a.utilisateur);
    await Promise.all(
      [...actifs].map(async (id) => {
        const { data } = await sb.auth.admin.getUserById(id);
        if (data.user?.email) emailsCommercants.set(id, data.user.email);
      }),
    );
  }

  let envoyees = 0;
  let ignorees = 0;
  const erreurs: string[] = [];

  for (const t of taches) {
    const b = t.boutiques as Boutique;
    const colonne = t.rang === 1 ? "relance1_le" : "relance2_le";

    if (!actifs.has(b.proprietaire) || !t.lien_reprise) {
      ignorees++;
      continue;
    }

    const { data: desinscrit } = await sb
      .from("desinscriptions")
      .select("email")
      .eq("boutique", b.id)
      .eq("email", t.email)
      .maybeSingle();
    if (desinscrit) {
      await sb.from("paniers").update({ statut: "ignore" }).eq("id", t.id);
      ignorees++;
      continue;
    }

    // On « réserve » le panier avant d'envoyer : jamais deux fois la même relance.
    const { data: reserve } = await sb
      .from("paniers")
      .update({ [colonne]: new Date().toISOString(), ...(t.rang === 1 ? { statut: "relance" } : {}) })
      .eq("id", t.id)
      .is(colonne, null)
      .select("id");
    if (!reserve?.length) continue;

    const promo =
      t.rang === 2 && b.code_promo_actif && b.code_promo && b.code_promo_pourcentage
        ? { code: b.code_promo, pourcentage: b.code_promo_pourcentage }
        : null;
    const modele = t.rang === 1 ? relances(b.nom).premiere : seconde(b.nom, promo);
    let lien = t.lien_reprise as string;
    if (promo) {
      const u = new URL(lien);
      u.searchParams.set("code", promo.code);
      lien = u.toString();
    }
    const lienDesinscription = `${SITE.url}/desinscription?b=${b.id}&e=${encodeURIComponent(t.email)}&s=${signature(jeton, b.id, t.email)}`;

    try {
      await envoyer({
        a: t.email,
        nomExpediteur: b.nom,
        repondreA: emailsCommercants.get(b.proprietaire),
        objet: modele.objet,
        texte: remplir(modele.corps, { prenom: t.prenom, produit: decrireProduits(t.contenu), lien }),
        lienDesinscription,
        nomBoutique: b.nom,
      });
      envoyees++;
    } catch (e) {
      // Échec d'envoi : on annule la réservation pour réessayer au prochain passage.
      await sb
        .from("paniers")
        .update({ [colonne]: null, ...(t.rang === 1 ? { statut: "en_attente" } : {}) })
        .eq("id", t.id);
      erreurs.push((e as Error).message.slice(0, 120));
      if (erreurs.length >= 3) break;
    }
  }

  return NextResponse.json({ ok: true, envoyees, ignorees, erreurs });
}
