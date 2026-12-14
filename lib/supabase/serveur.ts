import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { SUPABASE_CLE_PUBLIQUE as CLE_PUBLIQUE, SUPABASE_URL as URL_SB } from "./config";

export const supabaseConfigure = () => Boolean(URL_SB && CLE_PUBLIQUE);

// Client lié à la session de la personne connectée (respecte la sécurité par ligne).
export async function supabaseServeur() {
  const jar = await cookies();
  return createServerClient(URL_SB!, CLE_PUBLIQUE!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (liste) => {
        try {
          liste.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // Appelé depuis une page : le middleware s'occupe de rafraîchir la session.
        }
      },
    },
  });
}

// Client administrateur, côté serveur uniquement (webhook, rattachement d'abonnement).
export function supabaseAdmin() {
  const secret = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!URL_SB || !secret) return null;
  return createClient(URL_SB, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
