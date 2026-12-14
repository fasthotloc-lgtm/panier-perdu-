import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { supabaseAdmin, supabaseConfigure, supabaseServeur } from "@/lib/supabase/serveur";
import { euros } from "@/lib/estimation";
import { SITE } from "@/lib/site";
import { enregistrerBoutique, enregistrerPromo } from "./actions";
import CopierCle from "@/components/CopierCle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mon espace", robots: { index: false } };

export default async function Compte() {
  if (!supabaseConfigure()) redirect("/connexion");
  const sb = await supabaseServeur();
  const { data } = await sb.auth.getUser();
  const user = data.user;
  if (!user?.email) redirect("/connexion");

  // Rattache automatiquement l'abonnement payé avec cet email.
  await supabaseAdmin()
    ?.from("abonnements")
    .update({ utilisateur: user.id })
    .eq("email", user.email.toLowerCase())
    .is("utilisateur", null);

  const [{ data: abos }, { data: boutiques }] = await Promise.all([
    sb.from("abonnements").select("formule, statut, boutique_url").order("cree_le", { ascending: false }).limit(1),
    sb.from("boutiques").select("id, nom, url, cle_connexion, code_promo_actif, code_promo, code_promo_pourcentage").limit(1),
  ]);
  const abo = abos?.[0];
  const boutique = boutiques?.[0];

  let recupere = 0;
  let detectes = 0;
  let relances = 0;
  if (boutique) {
    const { data: paniers } = await sb.from("paniers").select("statut, montant_recupere").eq("boutique", boutique.id);
    for (const p of paniers ?? []) {
      detectes++;
      if (p.statut !== "en_attente") relances++;
      if (p.statut === "recupere") recupere += Number(p.montant_recupere ?? 0);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-5 py-8">
      <header className="flex items-center justify-between">
        <Link href="/" className="font-mono text-sm font-semibold">
          PANIER<span className="text-perte">·</span>PERDU
        </Link>
        <form action="/auth/deconnexion" method="post">
          <button className="py-2 text-sm text-gris underline-offset-4 hover:underline">Se déconnecter</button>
        </form>
      </header>

      {!abo || abo.statut === "resilie" ? (
        <section className="mt-8">
          <h1 className="titre text-4xl">Aucun abonnement actif pour cet email.</h1>
          <p className="mt-4 text-lg leading-snug">
            Tu es connecté avec <strong>{user.email}</strong>. Si tu as payé avec une autre adresse, déconnecte-toi et
            reconnecte-toi avec celle-ci. Un doute ? Écris à {SITE.contact}.
          </p>
          <Link href="/" className="mt-8 inline-block rounded-md bg-encre px-5 py-4 font-bold text-papier">
            Calculer ce que ma boutique perd
          </Link>
        </section>
      ) : !boutique ? (
        <section className="mt-8">
          <p className="font-mono text-xs uppercase tracking-widest text-gris">Étape 1 sur 2</p>
          <h1 className="titre mt-3 text-4xl">Bienvenue. Présente-nous ta boutique.</h1>
          <p className="mt-3 text-lg leading-snug">Ces deux informations servent à écrire tes relances à son nom.</p>
          <form action={enregistrerBoutique} className="mt-6 space-y-4">
            <label className="block">
              <span className="text-sm font-semibold">Nom de la boutique</span>
              <input
                name="nom"
                required
                maxLength={80}
                placeholder="ex. Atelier Lune"
                className="mt-1 block w-full min-h-12 rounded-md border-2 border-trait bg-carte px-3 text-lg outline-none focus:border-encre"
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold">Adresse du site</span>
              <input
                name="url"
                required
                maxLength={200}
                defaultValue={abo.boutique_url ?? ""}
                inputMode="url"
                placeholder="ex. atelierlune.fr"
                className="mt-1 block w-full min-h-12 rounded-md border-2 border-trait bg-carte px-3 text-lg outline-none focus:border-encre"
              />
            </label>
            <button className="w-full min-h-14 rounded-md bg-encre px-5 text-lg font-bold text-papier">Enregistrer ma boutique</button>
          </form>
        </section>
      ) : (
        <section className="mt-8">
          <p className="font-mono text-xs uppercase tracking-widest text-gris">{boutique.url?.replace("https://", "")}</p>
          <h1 className="titre mt-2 text-4xl">{boutique.nom}</h1>

          <div className="ticket mt-6 p-5 text-[15px]">
            <p className="font-mono text-xs uppercase tracking-widest text-gris">Ton compteur</p>
            <div className="mt-3 space-y-2">
              <div className="ligne"><span>Chiffre récupéré</span><span className="text-gain">{euros(recupere)}</span></div>
              <div className="ligne"><span>Paniers abandonnés détectés</span><span>{detectes}</span></div>
              <div className="ligne"><span>Clients relancés</span><span>{relances}</span></div>
            </div>
            {detectes === 0 && (
              <p className="mt-4 text-sm text-gris leading-snug">
                Le compteur démarrera dès que le module sera installé sur ta boutique.
              </p>
            )}
          </div>

          {detectes === 0 && (
            <div className="mt-8 rounded-md border-2 border-encre bg-carte p-5">
              <h2 className="font-bold text-lg">Installer le module sur ta boutique</h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px] leading-snug">
                <li>
                  <a href="/panier-perdu-woocommerce.zip" download className="font-semibold underline underline-offset-4">
                    Télécharge le module
                  </a>{" "}
                  (fichier zip, ne l'ouvre pas).
                </li>
                <li>Dans WordPress : <strong>Extensions → Ajouter → Téléverser une extension</strong>, choisis le fichier, puis <strong>Activer</strong>.</li>
                <li>Va dans <strong>WooCommerce → Panier Perdu</strong>.</li>
                <li>Colle cette clé et touche <strong>Enregistrer et tester la connexion</strong> :</li>
              </ol>
              <CopierCle cle={boutique.cle_connexion} />
              <p className="mt-3 text-sm text-gris leading-snug">
                Garde cette clé pour toi : elle relie ta boutique à ton compte. Tu préfères qu'on l'installe ? Écris à {SITE.contact}.
              </p>
            </div>
          )}

          <form action={enregistrerPromo} className="mt-8 rounded-md border-2 border-trait bg-carte p-5">
            <h2 className="font-bold text-lg">Code promo dans la 2e relance</h2>
            <p className="mt-1 text-[15px] text-gris leading-snug">
              Facultatif. Sans code, la 2e relance est un simple rappel.
            </p>
            <label className="mt-4 flex items-center gap-3 text-[15px] font-semibold">
              <input type="checkbox" name="actif" defaultChecked={boutique.code_promo_actif} className="h-6 w-6 accent-encre" />
              Offrir une réduction
            </label>
            <div className="mt-3 flex gap-3">
              <label className="block flex-1">
                <span className="text-sm font-semibold">Code</span>
                <input
                  name="code"
                  maxLength={30}
                  defaultValue={boutique.code_promo ?? "RETOUR10"}
                  autoCapitalize="characters"
                  className="mt-1 block w-full min-h-12 rounded-md border-2 border-trait bg-papier px-3 font-mono uppercase outline-none focus:border-encre"
                />
              </label>
              <label className="block w-28">
                <span className="text-sm font-semibold">Réduction</span>
                <span className="mt-1 flex min-h-12 items-center rounded-md border-2 border-trait bg-papier px-3 focus-within:border-encre">
                  <input
                    name="pourcentage"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={50}
                    defaultValue={boutique.code_promo_pourcentage ?? 10}
                    className="w-full bg-transparent outline-none"
                  />
                  <span className="text-gris">%</span>
                </span>
              </label>
            </div>
            <p className="mt-3 text-sm text-gris leading-snug">
              Crée aussi ce code dans WooCommerce (<strong>Marketing → Codes promo</strong>) : le lien de la relance l'appliquera tout seul.
            </p>
            <button className="mt-4 w-full min-h-12 rounded-md bg-encre px-5 font-bold text-papier">Enregistrer</button>
          </form>

          <h2 className="mt-8 font-bold text-lg">Mise en route</h2>
          <ol className="mt-3 space-y-3 text-[15px]">
            <Etape fait texte="Abonnement actif" detail={abo.formule === "annuel" ? "Formule annuelle" : "Formule mensuelle"} />
            <Etape fait texte="Boutique enregistrée" detail={boutique.nom} />
            <Etape fait={detectes > 0} texte="Module WooCommerce installé" detail="5 minutes, en suivant les 4 étapes ci-dessus." />
            <Etape fait={relances > 0} texte="Première relance envoyée" detail="Elle part automatiquement au premier panier abandonné." />
          </ol>
          <p className="mt-8 text-sm text-gris">Une question, une résiliation ? Écris à {SITE.contact}.</p>
        </section>
      )}
    </main>
  );
}

function Etape({ fait, texte, detail }: { fait: boolean; texte: string; detail: string }) {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 font-mono text-xs ${
          fait ? "border-gain bg-gain text-papier" : "border-trait"
        }`}
      >
        {fait ? "✓" : ""}
      </span>
      <span>
        <span className="font-semibold">{texte}</span>
        <span className="sr-only">{fait ? " : fait" : " : à venir"}</span>
        <span className="block text-gris leading-snug">{detail}</span>
      </span>
    </li>
  );
}
