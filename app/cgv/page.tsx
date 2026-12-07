import type { Metadata } from "next";
import Juridique from "@/components/Juridique";
import { GARANTIE, PRIX, SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Conditions générales de vente", description: "Conditions générales de vente de Panier Perdu." };

export default function Page() {
  const e = SITE.editeur;
  return (
    <Juridique titre="Conditions générales de vente" maj="7 décembre 2026">
      <h2>1. Objet</h2>
      <p>
        Les présentes conditions encadrent la vente de l'abonnement Panier Perdu, édité par {e.nomPrenom} ({e.nomCommercial}), SIREN {e.siren}, ci-après « l'éditeur ». Panier Perdu relance automatiquement, par deux emails, les clients d'une boutique WooCommerce qui ont abandonné
        leur panier, propose un code de réduction facultatif sur la seconde relance et affiche le chiffre d'affaires récupéré.
      </p>
      <p>Le service est destiné aux professionnels exploitant une boutique en ligne.</p>

      <h2>2. Prix</h2>
      <ul>
        <li>Formule mensuelle : {PRIX.mensuel.montant} € TTC par mois.</li>
        <li>Formule annuelle : {PRIX.annuel.montant} € TTC par an.</li>
      </ul>
      <p>Les prix incluent la TVA au taux de 20 %. Les relances sont illimitées. Une facture est émise à chaque paiement.</p>

      <h2>3. Commande et paiement</h2>
      <p>
        La commande est passée en ligne. Le paiement est effectué par carte bancaire via Stripe, en début de période, puis renouvelé
        automatiquement à chaque échéance (mois ou année) jusqu'à résiliation.
      </p>

      <h2>4. Mise en service (offre fondateur)</h2>
      <p>
        L'éditeur s'engage à rendre le service opérationnel sur la boutique du client dans un délai de {GARANTIE.miseEnService} jours à compter
        du paiement, sous réserve que le client installe le module fourni. À défaut de mise en service dans ce délai du fait de l'éditeur, le
        client est remboursé intégralement, sans démarche de sa part.
      </p>

      <h2>5. Garantie satisfait ou remboursé</h2>
      <p>
        Pendant {GARANTIE.jours} jours à compter du premier paiement, le client peut demander le remboursement intégral, sans justification, par
        simple email à {SITE.contact}. Le remboursement est lancé sous {GARANTIE.delaiLancement} et apparaît sur le compte du client sous{" "}
        {GARANTIE.delaiBancaire}, selon sa banque. L'abonnement est alors résilié.
      </p>

      <h2>6. Durée et résiliation</h2>
      <p>
        L'abonnement est sans engagement. Le client peut le résilier à tout moment par email à {SITE.contact}. La résiliation prend effet à la fin
        de la période en cours, déjà payée ; aucun nouveau prélèvement n'a lieu. Hors garantie de l'article 5, la période en cours n'est pas
        remboursée au prorata.
      </p>

      <h2>7. Obligations du client</h2>
      <p>
        Le client s'engage à n'utiliser le service que pour relancer ses propres clients, dans le respect de la réglementation applicable,
        notamment le RGPD, et à informer ses clients de ces relances dans sa politique de confidentialité.
      </p>

      <h2>8. Responsabilité</h2>
      <p>
        L'éditeur est tenu d'une obligation de moyens. Les montants récupérés affichés avant la souscription sont des estimations et ne
        constituent pas une garantie de résultat. La responsabilité de l'éditeur est limitée aux sommes payées par le client au cours des douze
        derniers mois.
      </p>

      <h2>9. Données personnelles</h2>
      <p>Voir la politique de confidentialité, accessible en pied de page.</p>

      <h2>10. Droit applicable</h2>
      <p>
        Les présentes conditions sont soumises au droit français. En cas de litige, les parties recherchent d'abord une solution amiable ; à
        défaut, les tribunaux compétents sont ceux du ressort du siège de l'éditeur.
      </p>
    </Juridique>
  );
}
