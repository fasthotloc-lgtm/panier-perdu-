import { redirect } from "next/navigation";
import Tunnel from "@/components/Tunnel";

// Si Supabase renvoie le lien magique sur l'accueil, on le fait suivre vers la connexion.
export default async function Page({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  if (code && /^[\w-]{6,200}$/.test(code)) redirect(`/auth/callback?code=${code}`);
  return <Tunnel />;
}
