import type { Metadata } from "next";
import Juridique from "@/components/Juridique";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Mentions légales", description: "Mentions légales du site Panier Perdu." };

export default function Page() {
  const e = SITE.editeur;
  return (
    <Juridique titre="Mentions légales" maj="7 décembre 2026">
      <h2>Éditeur du site</h2>
      <p>
        {e.nomPrenom}, {e.forme}, exerçant sous le nom commercial {e.nomCommercial}.<br />
        Adresse : {e.adresse}<br />
        SIREN : {e.siren}<br />
        Immatriculation : {e.rcs}<br />
        TVA intracommunautaire : {e.tva}<br />
        Contact : {SITE.contact}
      </p>
      <p>Directeur de la publication : {e.nomPrenom}.</p>

      <h2>Hébergement</h2>
      <p>
        {SITE.hebergeur.nom}, {SITE.hebergeur.adresse}. Site : {SITE.hebergeur.site}
      </p>

      <h2>Propriété intellectuelle</h2>
      <p>
        Les textes, modèles de relance et éléments graphiques du site sont la propriété de l'éditeur. Toute reproduction sans autorisation est
        interdite, à l'exception des modèles de relance fournis aux clients pour leur propre boutique.
      </p>

      <h2>Paiements</h2>
      <p>Les paiements sont traités par Stripe Payments Europe Ltd. Aucune donnée de carte bancaire n'est conservée par l'éditeur.</p>
    </Juridique>
  );
}
