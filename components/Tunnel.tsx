"use client";

import { useEffect, useState } from "react";
import { COMMANDES, PANIER, RELANCE, estimer, euros, type Option, type Reponses } from "@/lib/estimation";
import { relances } from "@/lib/relances";
import { GARANTIE, PRIX, SITE } from "@/lib/site";

type Etape = 0 | 1 | 2 | 3 | 4 | 5 | 6;
type Plan = "mensuel" | "annuel";
type Etat = { etape: Etape; rep: Reponses; boutique: string; plan: Plan };

const CLE = "pp-tunnel";
const DEPART: Etat = { etape: 0, rep: {}, boutique: "", plan: "annuel" };

export default function Tunnel() {
  const [etat, setEtat] = useState<Etat>(DEPART);
  const [annule, setAnnule] = useState(false);

  // Reprend là où la personne s'était arrêtée (ex. retour depuis Stripe).
  useEffect(() => {
    let sauve: Etat | null = null;
    try {
      const brut = sessionStorage.getItem(CLE);
      if (brut) sauve = JSON.parse(brut) as Etat;
    } catch {}
    const retour = new URLSearchParams(window.location.search).get("paiement") === "annule";
    if (retour) {
      setAnnule(true);
      setEtat({ ...(sauve ?? DEPART), etape: sauve?.rep.relance ? 6 : 0 });
      window.history.replaceState(null, "", "/");
    } else if (sauve && sauve.etape > 0) {
      setEtat(sauve);
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(CLE, JSON.stringify(etat));
    } catch {}
  }, [etat]);

  const aller = (etape: Etape) => {
    setEtat((e) => ({ ...e, etape }));
    window.scrollTo({ top: 0 });
  };
  const repondre = (cle: keyof Reponses, id: string, suivante: Etape) => {
    setEtat((e) => ({ ...e, rep: { ...e.rep, [cle]: id } }));
    setTimeout(() => aller(suivante), 160);
  };

  const { etape } = etat;
  return (
    <main className="mx-auto max-w-xl px-5 pt-5 pb-36">
      <header className="flex items-center justify-between">
        <button onClick={() => aller(0)} className="font-mono text-sm font-semibold tracking-tight">
          PANIER<span className="text-perte">·</span>PERDU
        </button>
        {etape >= 1 && etape <= 3 && (
          <button onClick={() => aller((etape - 1) as Etape)} className="text-sm text-gris py-2">
            ← Retour
          </button>
        )}
      </header>

      {etape === 0 && <Accueil onGo={() => aller(1)} />}
      {etape >= 1 && etape <= 3 && (
        <Question
          key={etape}
          n={etape}
          {...QUESTIONS[etape - 1]}
          choisi={etat.rep[QUESTIONS[etape - 1].cle]}
          onChoix={(id) => repondre(QUESTIONS[etape - 1].cle, id, (etape + 1) as Etape)}
        />
      )}
      {etape === 4 && <Resultat rep={etat.rep} onGo={() => aller(5)} />}
      {etape === 5 && (
        <AvantGout
          boutique={etat.boutique}
          setBoutique={(boutique) => setEtat((e) => ({ ...e, boutique }))}
          onGo={() => aller(6)}
        />
      )}
      {etape === 6 && <Paywall etat={etat} annule={annule} setPlan={(plan) => setEtat((e) => ({ ...e, plan }))} />}
    </main>
  );
}

/* ---------- Bouton collé en bas, sous le pouce ---------- */
function BarreAction({ children, note }: { children: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-trait bg-papier/95 backdrop-blur-sm px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-xl">
        {children}
        {note && <p className="mt-2 text-center text-xs text-gris">{note}</p>}
      </div>
    </div>
  );
}

function GrosBouton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className="w-full min-h-14 rounded-md bg-encre px-5 text-lg font-bold text-papier active:translate-y-px disabled:opacity-60"
    />
  );
}

/* ---------- 1. Accueil ---------- */
function Accueil({ onGo }: { onGo: () => void }) {
  return (
    <section className="apparait">
      <h1 className="titre mt-8 text-[2.6rem] sm:text-6xl">{SITE.promesse}</h1>
      <p className="mt-4 text-lg leading-snug">
        Sur 10 clients qui remplissent un panier, <strong className="text-perte">7 partent sans payer</strong>. Sans relance,
        ces ventes sont perdues pour de bon.
      </p>

      <div className="ticket mt-7 p-5">
        <p className="font-mono text-xs uppercase tracking-widest text-gris">Exemple · boutique de 35 commandes/mois</p>
        <div className="mt-3 space-y-2 text-[15px]">
          <div className="ligne"><span>Paniers abandonnés</span><span>82</span></div>
          <div className="ligne"><span>Valeur laissée sur la table</span><span className="text-perte">4 510 €</span></div>
          <div className="ligne"><span>Récupéré avec 2 relances</span><span className="text-gain">≈ 180 €/mois</span></div>
        </div>
      </div>

      <ul className="mt-7 space-y-4">
        {[
          ["Deux relances écrites pour toi", "Un rappel une heure après, un second le lendemain. En bon français, au nom de ta boutique."],
          ["Un code promo, seulement si tu veux", "Sur la seconde relance uniquement, pour décider les hésitants."],
          ["Le chiffre récupéré, en euros", "Tu vois chaque mois combien les relances t'ont rapporté."],
        ].map(([t, d]) => (
          <li key={t} className="border-l-4 border-gain pl-4">
            <p className="font-bold">{t}</p>
            <p className="text-gris leading-snug">{d}</p>
          </li>
        ))}
      </ul>
      <p className="mt-7 text-sm text-gris">Pour les boutiques WooCommerce. 29 € par mois, relances illimitées, sans engagement.</p>

      <BarreAction note="3 questions · 1 minute · sans inscription">
        <GrosBouton onClick={onGo}>Commencer, c'est gratuit</GrosBouton>
      </BarreAction>
    </section>
  );
}

/* ---------- 2. Trois questions ---------- */
const QUESTIONS: { cle: keyof Reponses; titre: string; aide: string; options: Option[] }[] = [
  { cle: "commandes", titre: "Combien de commandes reçois-tu par mois ?", aide: "Une estimation suffit.", options: COMMANDES },
  { cle: "panier", titre: "Combien dépense un client, en moyenne, par commande ?", aide: "Ton panier moyen.", options: PANIER },
  { cle: "relance", titre: "Quand un client abandonne son panier, que se passe-t-il ?", aide: "Réponds franchement, personne ne juge.", options: RELANCE },
];

function Question(props: { n: number; titre: string; aide: string; options: Option[]; choisi?: string; onChoix: (id: string) => void }) {
  return (
    <section className="apparait mt-6">
      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-trait" role="progressbar" aria-valuenow={props.n} aria-valuemin={1} aria-valuemax={3}>
          <div className="h-full bg-gain transition-all" style={{ width: `${(props.n / 3) * 100}%` }} />
        </div>
        <span className="font-mono text-sm">{props.n}/3</span>
      </div>
      <h2 className="titre mt-8 text-4xl">{props.titre}</h2>
      <p className="mt-2 text-gris">{props.aide}</p>
      <div className="mt-7 space-y-3">
        {props.options.map((o) => (
          <button
            key={o.id}
            onClick={() => props.onChoix(o.id)}
            className={`flex w-full min-h-14 items-center justify-between rounded-md border-2 px-4 py-3 text-left text-lg font-semibold transition-colors ${
              props.choisi === o.id ? "border-encre bg-encre text-papier" : "border-trait bg-carte active:border-encre"
            }`}
          >
            {o.label}
            <span aria-hidden className="font-mono">→</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ---------- 3. Résultat personnalisé ---------- */
function Resultat({ rep, onGo }: { rep: Reponses; onGo: () => void }) {
  const e = estimer(rep);
  const situation =
    e.rel.valeur === 0
      ? "et aujourd'hui, personne ne relance ces clients"
      : e.rel.valeur === 1
        ? "et tu relances à la main, quand tu as le temps"
        : "et tu as un plugin, sans savoir ce qu'il rapporte";
  const recupereAujourdhui = e.rel.valeur === 0 ? "0 €" : e.rel.valeur === 1 ? "presque rien" : "inconnu";
  return (
    <section className="apparait mt-6">
      <p className="font-mono text-xs uppercase tracking-widest text-gris">Ton résultat</p>
      <h2 className="titre mt-3 text-4xl">
        Chaque mois, <span className="text-perte">{euros(e.valeurPerdue)}</span> de paniers repartent sans payer.
      </h2>
      <p className="mt-4 leading-snug">
        Tu as dit : <strong>{e.c.label.toLowerCase()} commandes</strong> par mois, un panier moyen de{" "}
        <strong>{e.p.label.toLowerCase()}</strong>, {situation}.
      </p>

      <div className="ticket mt-6 p-5 text-[15px]">
        <div className="space-y-2">
          <div className="ligne"><span>Paniers abandonnés / mois</span><span>≈ {e.abandonnes}</span></div>
          <div className="ligne"><span>Valeur de ces paniers</span><span className="text-perte">{euros(e.valeurPerdue)}</span></div>
          <div className="ligne"><span>Récupéré aujourd'hui</span><span>{recupereAujourdhui}</span></div>
        </div>
        <div className="my-4 border-t-2 border-dashed border-trait" />
        <p className="font-bold">Avec Panier Perdu</p>
        <div className="mt-2 space-y-2">
          <div className="ligne"><span>Ventes récupérées / mois</span><span>≈ {e.ventesRecuperees}</span></div>
          <div className="ligne"><span>Chiffre récupéré / mois</span><span className="text-gain">≈ {euros(e.recupere)}</span></div>
          <div className="ligne"><span>Abonnement</span><span>29 €</span></div>
        </div>
      </div>

      <p className="mt-5 text-lg leading-snug">
        {e.ratio >= 1.5 ? (
          <>Pour 29 € par mois, tu récupères environ <strong className="text-gain">{Math.floor(e.ratio)} fois</strong> le prix de l'abonnement.</>
        ) : (
          <>À ta taille, <strong className="text-gain">une seule vente récupérée</strong> paie déjà le mois.</>
        )}
      </p>
      <p className="mt-3 text-xs text-gris leading-relaxed">
        Estimation prudente : 4 % des paniers abandonnés récupérés. Taux d'abandon moyen d'environ 70 % (Baymard Institute). Ton résultat réel
        s'affichera, en euros, dans ton compteur.
      </p>

      <BarreAction>
        <GrosBouton onClick={onGo}>Voir mes relances</GrosBouton>
      </BarreAction>
    </section>
  );
}

/* ---------- 4. Avant-goût gratuit ---------- */
function AvantGout({ boutique, setBoutique, onGo }: { boutique: string; setBoutique: (s: string) => void; onGo: () => void }) {
  const r = relances(boutique);
  const [copie, setCopie] = useState(false);
  const copier = async () => {
    try {
      await navigator.clipboard.writeText(`Objet : ${r.premiere.objet}\n\n${r.premiere.corps}`);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {}
  };
  return (
    <section className="apparait mt-6">
      <p className="font-mono text-xs uppercase tracking-widest text-gris">Ton avant-goût</p>
      <h2 className="titre mt-3 text-4xl">Voici ta première relance, prête à partir.</h2>

      <label className="mt-6 block">
        <span className="text-sm font-semibold">Le nom de ta boutique</span>
        <input
          value={boutique}
          onChange={(ev) => setBoutique(ev.target.value.slice(0, 60))}
          placeholder="ex. Atelier Lune"
          autoComplete="organization"
          className="mt-1 block w-full min-h-12 rounded-md border-2 border-trait bg-carte px-3 text-lg outline-none focus:border-encre"
        />
      </label>

      <Email numero={1} quand={r.premiere.quand} objet={r.premiere.objet} corps={r.premiere.corps} />
      <button onClick={copier} className="mt-2 text-sm font-semibold underline underline-offset-4">
        {copie ? "Copiée ✓" : "Copier cette relance"}
      </button>

      <div className="relative mt-6">
        <div className="flou" aria-hidden>
          <Email numero={2} quand={r.seconde.quand} objet={r.seconde.objet} corps={r.seconde.corps} />
        </div>
        <Verrou texte="Relance n° 2 avec code promo -10 %" />
      </div>

      <ul className="mt-6 space-y-2 text-[15px]">
        {["Envoi automatique à chaque panier abandonné", "Code promo créé sur ta boutique", "Compteur du chiffre récupéré, en euros"].map((t) => (
          <li key={t} className="flex items-center gap-3 text-gris">
            <Cadenas />
            {t}
          </li>
        ))}
      </ul>

      <BarreAction>
        <GrosBouton onClick={onGo}>Garder ma séquence</GrosBouton>
      </BarreAction>
    </section>
  );
}

function Email({ numero, quand, objet, corps }: { numero: number; quand: string; objet: string; corps: string }) {
  return (
    <article className="mt-4 rounded-md border border-trait bg-carte">
      <div className="border-b border-trait px-4 py-2 font-mono text-xs text-gris">
        RELANCE {numero} · {quand}
      </div>
      <div className="px-4 py-3">
        <p className="font-bold">{objet}</p>
        <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{corps}</p>
      </div>
    </article>
  );
}

function Cadenas() {
  return (
    <svg aria-hidden width="14" height="16" viewBox="0 0 14 16" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
      <rect x="1" y="7" width="12" height="8" rx="1" />
      <path d="M4 7V4.5a3 3 0 0 1 6 0V7" />
    </svg>
  );
}

function Verrou({ texte }: { texte: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <span className="flex items-center gap-2 rounded-md bg-encre px-4 py-2 text-sm font-semibold text-papier"><Cadenas /> {texte}</span>
    </div>
  );
}

/* ---------- 5. Paywall ---------- */
function Paywall({ etat, annule, setPlan }: { etat: Etat; annule: boolean; setPlan: (p: Plan) => void }) {
  const e = estimer(etat.rep);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");

  const payer = async () => {
    setChargement(true);
    setErreur("");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: etat.plan, boutique: etat.boutique, ...etat.rep }),
      });
      const data = (await res.json()) as { url?: string; erreur?: string };
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setErreur(data.erreur ?? "Le paiement n'a pas pu démarrer. Aucun montant n'a été débité.");
    } catch {
      setErreur("Connexion impossible. Vérifie ton réseau et réessaie. Aucun montant n'a été débité.");
    }
    setChargement(false);
  };

  return (
    <section className="apparait mt-6">
      {annule && (
        <p className="mb-5 rounded-md border-2 border-perte bg-carte px-4 py-3 text-[15px]">
          Le paiement n'a pas abouti : <strong>aucun montant n'a été débité</strong>. Ta séquence t'attend toujours ci-dessous.
        </p>
      )}

      {/* 1. Ce qui a été fait */}
      <h2 className="titre text-4xl">Ta séquence de relances est prête.</h2>
      {/* 2. Gain comparé au prix */}
      <p className="mt-3 text-lg leading-snug">
        {e.ratio >= 2 ? (
          <>
            Elle peut te rapporter environ <strong className="text-gain">{euros(e.recupere)} par mois</strong>, soit{" "}
            <strong className="text-gain">{Math.floor(e.ratio)} fois</strong> son prix.
          </>
        ) : (
          <>
            <strong className="text-gain">Une seule vente récupérée par mois</strong> suffit à la payer. Le reste, c'est du chiffre
            d'affaires en plus.
          </>
        )}
      </p>

      {/* 4. Garantie, visible sans défiler */}
      <div className="mt-4 rounded-md border-2 border-gain bg-carte px-4 py-3 text-[15px] leading-snug">
        <p className="font-bold text-gain">Satisfait ou remboursé {GARANTIE.jours} jours</p>
        <p className="mt-1">
          Un email à {SITE.contact} suffit, sans justification. Remboursement intégral lancé sous {GARANTIE.delaiLancement}, visible sur ton compte
          sous {GARANTIE.delaiBancaire}. Et si ta boutique n'est pas branchée sous {GARANTIE.miseEnService} jours, tu es remboursé d'office.
        </p>
      </div>

      {/* 3. Formules */}
      <fieldset className="mt-5 space-y-3">
        <legend className="sr-only">Choisis ta formule</legend>
        <Formule
          actif={etat.plan === "annuel"}
          onClick={() => setPlan("annuel")}
          titre="Annuel"
          badge="2 mois offerts"
          prix={`${PRIX.annuel.parMois} €`}
          sous={`par mois, soit ${PRIX.annuel.montant} € par an · ${PRIX.annuel.parJour} € par jour`}
        />
        <Formule
          actif={etat.plan === "mensuel"}
          onClick={() => setPlan("mensuel")}
          titre="Mensuel"
          prix={`${PRIX.mensuel.montant} €`}
          sous={`par mois · ${PRIX.mensuel.parJour} € par jour`}
        />
      </fieldset>
      <p className="mt-2 text-xs text-gris">Prix TTC, TVA 20 % incluse. Offre fondateur : mise en service sous 14 jours.</p>

      {/* 7. Questions fréquentes */}
      <div className="mt-8">
        <h3 className="font-bold text-lg">Questions fréquentes</h3>
        {FAQ.map(([q, r]) => (
          <details key={q} className="border-b border-trait py-3">
            <summary className="cursor-pointer font-semibold">{q}</summary>
            <p className="mt-2 text-[15px] leading-relaxed text-gris">{r}</p>
          </details>
        ))}
      </div>

      {/* 5 + 6. Paiement et sans engagement, collés au bouton */}
      <BarreAction
        note={
          <>
            <strong className="text-encre">Sans engagement, résiliable à tout moment.</strong> En payant, tu acceptes les{" "}
            <a href="/cgv" className="underline">CGV</a>.
          </>
        }
      >
        {erreur && <p className="mb-2 text-sm text-perte" role="alert">{erreur}</p>}
        <GrosBouton onClick={payer} disabled={chargement}>
          {chargement
            ? "Ouverture du paiement sécurisé…"
            : etat.plan === "annuel"
              ? `Garder ma séquence · ${PRIX.annuel.montant} €/an`
              : `Garder ma séquence · ${PRIX.mensuel.montant} €/mois`}
        </GrosBouton>
      </BarreAction>
    </section>
  );
}

function Formule(props: { actif: boolean; onClick: () => void; titre: string; badge?: string; prix: string; sous: string }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      aria-pressed={props.actif}
      className={`relative flex w-full items-center gap-4 rounded-md border-2 px-4 py-4 text-left ${
        props.actif ? "border-encre bg-carte" : "border-trait"
      }`}
    >
      <span aria-hidden className={`h-5 w-5 shrink-0 rounded-full border-2 ${props.actif ? "border-encre bg-encre shadow-[inset_0_0_0_3px_var(--color-carte)]" : "border-trait"}`} />
      <span className="flex-1">
        <span className="flex items-center gap-2 font-bold">
          {props.titre}
          {props.badge && <span className="rounded bg-gain px-2 py-0.5 text-xs font-semibold text-papier">{props.badge}</span>}
        </span>
        <span className="block text-sm text-gris">{props.sous}</span>
      </span>
      <span className="font-mono text-xl font-semibold">{props.prix}</span>
    </button>
  );
}

const FAQ: [string, string][] = [
  [
    "Est-ce que ça marche pour ma boutique ?",
    "Oui si ta boutique tourne sous WooCommerce, quelle que soit sa taille. Même avec quelques dizaines de commandes par mois, une seule vente récupérée paie l'abonnement. Si tu es sur Shopify, attends la prochaine version.",
  ],
  [
    "Combien de temps ça me prend ?",
    "Environ 5 minutes, une seule fois : tu installes un petit module sur ta boutique en suivant un guide pas à pas. Ensuite, tout part tout seul.",
  ],
  [
    "Et si je veux arrêter ?",
    "Un email suffit, sans justification. L'abonnement s'arrête à la fin de la période payée, et tu ne seras plus débité. Pendant les 30 premiers jours, tu es remboursé intégralement.",
  ],
  [
    "Je paie pour quoi, exactement ?",
    "Pour deux relances écrites et envoyées automatiquement à chaque panier abandonné, un code promo facultatif sur la seconde, et un compteur qui affiche en euros ce que ces relances t'ont rapporté. Relances illimitées.",
  ],
];
