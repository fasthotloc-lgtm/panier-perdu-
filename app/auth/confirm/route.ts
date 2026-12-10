import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseServeur } from "@/lib/supabase/serveur";

// Lien magique « universel » : fonctionne même si l'email est ouvert dans une autre app que Safari.
// Modèle d'email Supabase : {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email
export async function GET(req: Request) {
  const url = new URL(req.url);
  const token_hash = url.searchParams.get("token_hash");
  const type = (url.searchParams.get("type") ?? "email") as EmailOtpType;
  if (token_hash && /^[\w-]{10,200}$/.test(token_hash)) {
    const sb = await supabaseServeur();
    const { error } = await sb.auth.verifyOtp({ token_hash, type });
    if (!error) return NextResponse.redirect(`${url.origin}/compte`);
  }
  return NextResponse.redirect(`${url.origin}/connexion?erreur=lien`);
}
