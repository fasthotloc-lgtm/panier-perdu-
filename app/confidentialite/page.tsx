import type { Metadata } from "next";
import Juridique from "@/components/Juridique";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Politique de confidentialité", description: "Comment Panier Perdu traite tes données." };

export default function Page() {
  return (
    <Juridique titre="Politique de confidentialité" maj="7 décembre 2026">
      <p>
        Responsable du traitement : {SITE.editeur.nomPrenom} ({SITE.editeur.nomCommercial}), {SITE.editeur.adresse}. Contact : {SITE.contact}
      </p>

      <h2>Données collectées</h2>
      <ul>
        <li>Réponses aux trois questions et nom de boutique : conservées uniquement dans ton navigateur, puis transmises à Stripe si tu passes commande.</li>
        <li>Lors du paiement : nom, email, adresse de facturation et adresse de ta boutique. Les données de carte sont traitées par Stripe et ne nous sont jamais transmises.</li>
        <li>Mesure d'audience : Vercel Web Analytics, sans cookie et sans identification personnelle.</li>
      </ul>

      <h2>Finalités et bases légales</h2>
      <ul>
        <li>Exécution de l'abonnement et facturation : exécution du contrat.</li>
        <li>Obligations comptables : obligation légale.</li>
        <li>Statistiques de visite anonymes : intérêt légitime.</li>
      </ul>

      <h2>Durées de conservation</h2>
      <p>Données clients : pendant l'abonnement puis 3 ans. Pièces comptables : 10 ans, comme l'exige la loi.</p>

      <h2>Sous-traitants</h2>
      <ul>
        <li>Stripe (paiement), Irlande et États-Unis.</li>
        <li>Vercel (hébergement et mesure d'audience), États-Unis.</li>
      </ul>
      <p>Ces transferts hors Union européenne sont encadrés par les clauses contractuelles types de la Commission européenne.</p>

      <h2>Données des clients de ta boutique</h2>
      <p>
        Une fois le service branché, Panier Perdu traite l'email, le prénom et le contenu du panier de tes clients pour leur envoyer les deux
        relances. Pour ces données, tu restes responsable du traitement et nous agissons en sous-traitant, uniquement sur tes instructions.
      </p>

      <h2>Tes droits</h2>
      <p>
        Tu peux accéder à tes données, les rectifier, les effacer, t'opposer à leur traitement ou en demander la portabilité en écrivant à{" "}
        {SITE.contact}. Tu peux aussi saisir la CNIL (www.cnil.fr).
      </p>
    </Juridique>
  );
}
