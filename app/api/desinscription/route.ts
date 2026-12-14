import { NextResponse } from "next/server";
import { desinscrire } from "@/lib/desinscription";

// Désinscription « en un clic » depuis la messagerie (en-tête List-Unsubscribe).
export async function POST(req: Request) {
  const u = new URL(req.url);
  const ok = await desinscrire(u.searchParams.get("b") ?? "", u.searchParams.get("e") ?? "", u.searchParams.get("s") ?? "", true);
  return NextResponse.json({ ok: Boolean(ok) }, { status: ok ? 200 : 400 });
}

export async function GET(req: Request) {
  const u = new URL(req.url);
  return NextResponse.redirect(`${u.origin}/desinscription${u.search}`);
}
