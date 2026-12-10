"use client";

import { useState } from "react";
import { supabaseNavigateur } from "@/lib/supabase/navigateur";

export default function FormulaireConnexion() {
  const [email, setEmail] = useState("");
  const [etat, setEtat] = useState<"repos" | "envoi" | "envoye" | "erreur">("repos");

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    const propre = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(propre)) {
      setEtat("erreur");
      return;
    }
    setEtat("envoi");
    try {
      const { error } = await supabaseNavigateur().auth.signInWithOtp({
        email: propre,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      setEtat(error ? "erreur" : "envoye");
    } catch {
      setEtat("erreur");
    }
  };

  if (etat === "envoye") {
    return (
      <div className="ticket mt-6 p-5">
        <p className="font-bold">Lien envoyé à {email.trim()}.</p>
        <p className="mt-2 text-[15px] leading-snug">
          Ouvre l'email « Ton lien de connexion Panier Perdu » et touche le bouton. Pense à regarder dans les indésirables.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={envoyer} className="mt-6" noValidate>
      <label className="block">
        <span className="text-sm font-semibold">Ton email</span>
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value.slice(0, 120))}
          placeholder="toi@taboutique.fr"
          className="mt-1 block w-full min-h-12 rounded-md border-2 border-trait bg-carte px-3 text-lg outline-none focus:border-encre"
        />
      </label>
      {etat === "erreur" && (
        <p className="mt-2 text-sm text-perte" role="alert">
          Vérifie l'adresse email, puis réessaie. Si ça persiste, écris à fasthotloc@gmail.com.
        </p>
      )}
      <button
        type="submit"
        disabled={etat === "envoi"}
        className="mt-4 w-full min-h-14 rounded-md bg-encre px-5 text-lg font-bold text-papier disabled:opacity-60"
      >
        {etat === "envoi" ? "Envoi du lien…" : "Recevoir mon lien de connexion"}
      </button>
    </form>
  );
}
