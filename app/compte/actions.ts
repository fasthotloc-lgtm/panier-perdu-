"use server";

import { revalidatePath } from "next/cache";
import { supabaseServeur } from "@/lib/supabase/serveur";

function normaliserUrl(brut: string) {
  const s = brut.trim().slice(0, 200);
  if (!s) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (!u.hostname.includes(".")) return null;
    return `https://${u.hostname}`;
  } catch {
    return null;
  }
}

export async function enregistrerBoutique(formData: FormData) {
  const nom = String(formData.get("nom") ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 80);
  const url = normaliserUrl(String(formData.get("url") ?? ""));
  if (!nom || !url) return;

  const sb = await supabaseServeur();
  const { data } = await sb.auth.getUser();
  if (!data.user) return;

  // Une seule boutique par compte pour le MVP.
  const { count } = await sb.from("boutiques").select("id", { count: "exact", head: true });
  if ((count ?? 0) > 0) return;

  await sb.from("boutiques").insert({ proprietaire: data.user.id, nom, url });
  revalidatePath("/compte");
}

export async function enregistrerPromo(formData: FormData) {
  const actif = formData.get("actif") === "on";
  const code = String(formData.get("code") ?? "").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 30);
  const pct = Math.round(Number(formData.get("pourcentage")));
  if (actif && (!code || !(pct >= 1 && pct <= 50))) return;

  const sb = await supabaseServeur();
  const { data } = await sb.auth.getUser();
  if (!data.user) return;
  await sb
    .from("boutiques")
    .update({ code_promo_actif: actif, code_promo: code || null, code_promo_pourcentage: pct >= 1 && pct <= 50 ? pct : null })
    .eq("proprietaire", data.user.id);
  revalidatePath("/compte");
}
