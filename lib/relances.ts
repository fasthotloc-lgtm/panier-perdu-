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
