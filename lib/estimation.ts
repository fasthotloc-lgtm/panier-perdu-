// Questions du tunnel et calcul de l'estimation.
// Hypothèses prudentes et affichées à l'utilisateur :
// - environ 70 % des paniers sont abandonnés (moyenne Baymard Institute) ;
// - deux relances récupèrent environ 4 % des paniers abandonnés.

export type Option = { id: string; label: string; valeur: number };

export const COMMANDES: Option[] = [
  { id: "c1", label: "Moins de 20", valeur: 12 },
  { id: "c2", label: "20 à 50", valeur: 35 },
  { id: "c3", label: "50 à 100", valeur: 75 },
  { id: "c4", label: "Plus de 100", valeur: 130 },
];

export const PANIER: Option[] = [
  { id: "p1", label: "Moins de 40 €", valeur: 30 },
  { id: "p2", label: "40 à 70 €", valeur: 55 },
  { id: "p3", label: "70 à 120 €", valeur: 95 },
  { id: "p4", label: "Plus de 120 €", valeur: 150 },
];

export const RELANCE: Option[] = [
  { id: "r1", label: "Rien, je ne le vois même pas", valeur: 0 },
  { id: "r2", label: "Je relance à la main, quand j'y pense", valeur: 1 },
  { id: "r3", label: "J'ai un plugin, sans savoir ce qu'il rapporte", valeur: 2 },
];

export const TAUX_ABANDON = 0.7;
export const TAUX_RECUPERATION = 0.04;

export type Reponses = { commandes?: string; panier?: string; relance?: string };

export function trouver(liste: Option[], id?: string) {
  return liste.find((o) => o.id === id);
}

export function estimer(r: Reponses) {
  const c = trouver(COMMANDES, r.commandes) ?? COMMANDES[1];
  const p = trouver(PANIER, r.panier) ?? PANIER[1];
  const rel = trouver(RELANCE, r.relance) ?? RELANCE[0];
  // commandes = 30 % des paniers créés -> paniers abandonnés = commandes × 70/30
  const abandonnes = Math.round((c.valeur * TAUX_ABANDON) / (1 - TAUX_ABANDON));
  const valeurPerdue = abandonnes * p.valeur;
  const ventesRecuperees = Math.max(1, Math.round(abandonnes * TAUX_RECUPERATION));
  const recupere = Math.max(10, Math.round((abandonnes * TAUX_RECUPERATION * p.valeur) / 10) * 10);
  const ratio = recupere / 29;
  return { c, p, rel, abandonnes, valeurPerdue, ventesRecuperees, recupere, ratio };
}

export function euros(n: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
}
