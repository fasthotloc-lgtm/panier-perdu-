import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const URL_SB = process.env.NEXT_PUBLIC_SUPABASE_URL;
const CLE_PUBLIQUE = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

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
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!URL_SB || !secret) return null;
  return createClient(URL_SB, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
