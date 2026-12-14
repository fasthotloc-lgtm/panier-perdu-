"use client";

import { useState } from "react";

export default function CopierCle({ cle }: { cle: string }) {
  const [copie, setCopie] = useState(false);
  return (
    <div className="mt-2 flex gap-2">
      <input
        readOnly
        value={cle}
        aria-label="Clé de connexion"
        onFocus={(e) => e.currentTarget.select()}
        className="min-h-12 w-full min-w-0 rounded-md border-2 border-trait bg-carte px-3 font-mono text-sm"
      />
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(cle);
            setCopie(true);
            setTimeout(() => setCopie(false), 2000);
          } catch {}
        }}
        className="min-h-12 shrink-0 rounded-md bg-encre px-4 font-bold text-papier"
      >
        {copie ? "Copiée" : "Copier"}
      </button>
    </div>
  );
}
