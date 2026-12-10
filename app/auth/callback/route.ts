import { NextResponse } from "next/server";
import { supabaseServeur } from "@/lib/supabase/serveur";

// Le lien magique revient ici avec un code à échanger contre une session.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  if (code) {
    const sb = await supabaseServeur();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${url.origin}/compte`);
  }
  return NextResponse.redirect(`${url.origin}/connexion?erreur=lien`);
}
