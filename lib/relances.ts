// Modèles des deux relances, personnalisés avec le nom de la boutique.
// Les champs {prénom}, {produit} et {lien} seront remplis automatiquement à l'envoi.

export function nettoyerBoutique(brut: string) {
  const propre = brut.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 60);
  return propre || "votre boutique";
}

export function relances(boutiqueBrute: string) {
  const b = nettoyerBoutique(boutiqueBrute);
  return {
    premiere: {
      quand: "1 heure après l'abandon",
      objet: `Votre panier vous attend chez ${b}`,
      corps: `Bonjour {prénom},

Vous avez laissé {produit} dans votre panier chez ${b}. Nous l'avons gardé de côté pour vous.

Une question sur la taille, la livraison ou le paiement ? Répondez simplement à cet email : nous vous répondons dans la journée.

Reprendre ma commande : {lien}

À bientôt,
L'équipe ${b}`,
    },
    seconde: {
      quand: "24 heures après l'abandon",
      objet: `-10 % pour finir votre commande chez ${b}`,
      corps: `Bonjour {prénom},

Votre panier est toujours là, et nous aimerions vous aider à vous décider : avec le code RETOUR10, vous profitez de 10 % de réduction sur cette commande.

Le code est valable 48 heures.

Finaliser ma commande : {lien}

Merci de votre confiance,
L'équipe ${b}`,
    },
  };
}

// ---------------------------------------------------------------------------
// Envoi réel : remplit les champs et adapte la 2e relance au code promo choisi.

export type Promo = { code: string; pourcentage: number } | null;

export function seconde(boutiqueBrute: string, promo: Promo) {
  const b = nettoyerBoutique(boutiqueBrute);
  if (!promo) {
    return {
      objet: `Votre panier est toujours là chez ${b}`,
      corps: `Bonjour {prénom},

Votre panier est toujours là : {produit} vous attend chez ${b}.

Si quelque chose vous a fait hésiter, répondez simplement à cet email : nous serons ravis de vous aider.

Finaliser ma commande : {lien}

Merci de votre confiance,
L'équipe ${b}`,
    };
  }
  return {
    objet: `-${promo.pourcentage} % pour finir votre commande chez ${b}`,
    corps: `Bonjour {prénom},

Votre panier est toujours là, et nous aimerions vous aider à vous décider : avec le code ${promo.code}, vous profitez de ${promo.pourcentage} % de réduction sur cette commande.

Le lien ci-dessous l'applique automatiquement.

Finaliser ma commande : {lien}

Merci de votre confiance,
L'équipe ${b}`,
  };
}

export function remplir(modele: string, champs: { prenom: string | null; produit: string; lien: string }) {
  const prenom = (champs.prenom ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 40);
  return modele
    .replace("Bonjour {prénom},", prenom ? `Bonjour ${prenom},` : "Bonjour,")
    .replaceAll("{prénom}", prenom)
    .replaceAll("{produit}", champs.produit)
    .replaceAll("{lien}", champs.lien);
}

export function decrireProduits(contenu: { nom: string; quantite: number }[]) {
  const lignes = (contenu ?? []).filter((l) => l?.nom);
  if (lignes.length === 0) return "vos articles";
  const premier = `« ${lignes[0].nom.slice(0, 80)} »`;
  const autres = lignes.length - 1;
  return autres === 0 ? premier : `${premier} et ${autres} autre${autres > 1 ? "s" : ""} article${autres > 1 ? "s" : ""}`;
}
