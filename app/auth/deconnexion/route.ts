import { NextResponse } from "next/server";
import { supabaseServeur } from "@/lib/supabase/serveur";

export async function POST(req: Request) {
  const sb = await supabaseServeur();
  await sb.auth.signOut();
  return NextResponse.redirect(`${new URL(req.url).origin}/`, { status: 303 });
}
