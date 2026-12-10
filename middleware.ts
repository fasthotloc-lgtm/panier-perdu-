import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_CLE_PUBLIQUE, SUPABASE_URL } from "@/lib/supabase/config";

// Garde la session Supabase à jour sur l'espace client.
export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const url = SUPABASE_URL;
  const cle = SUPABASE_CLE_PUBLIQUE;

  const sb = createServerClient(url, cle, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (liste) => {
        liste.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        liste.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  await sb.auth.getUser();
  return res;
}

export const config = { matcher: ["/compte/:path*"] };
