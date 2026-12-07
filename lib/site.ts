// Informations du site et de l'éditeur.
// Les champs entre crochets sont à compléter avec ton Kbis avant la mise en vente.
export const SITE = {
  nom: "Panier Perdu",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://panier-perdu-lime-seven.vercel.app",
  promesse: "Récupère les paniers abandonnés de ta boutique WooCommerce.",
  description:
    "Deux relances automatiques, écrites et personnalisées, pour les petites boutiques WooCommerce. 29 € par mois, relances illimitées, sans engagement.",
  contact: "[EMAIL DE CONTACT]",
  editeur: {
    nomCommercial: "FASTHOTLOC45",
    forme: "Entrepreneur individuel (micro-entreprise)",
    nomPrenom: "[NOM ET PRÉNOM DU KBIS]",
    adresse: "[ADRESSE DU SIÈGE DU KBIS]",
    siret: "[NUMÉRO SIRET]",
    tva: "[NUMÉRO DE TVA INTRACOMMUNAUTAIRE]",
    rcs: "[VILLE D'IMMATRICULATION RCS, si indiquée sur le Kbis]",
  },
  hebergeur: {
    nom: "Vercel Inc.",
    adresse: "440 N Barranca Ave #4133, Covina, CA 91723, États-Unis",
    site: "https://vercel.com",
  },
} as const;

export const PRIX = {
  mensuel: { montant: 29, libelle: "Mensuel", periode: "mois", parJour: "0,97" },
  annuel: { montant: 290, libelle: "Annuel", periode: "an", parJour: "0,79", parMois: "24,17" },
} as const;

export const GARANTIE = {
  jours: 30,
  delaiLancement: "2 jours ouvrés",
  delaiBancaire: "5 à 10 jours",
  miseEnService: 14,
} as const;
