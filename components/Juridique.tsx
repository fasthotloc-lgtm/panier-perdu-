import Link from "next/link";

export default function Juridique({ titre, maj, children }: { titre: string; maj: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-xl px-5 py-8">
      <Link href="/" className="font-mono text-sm font-semibold">
        PANIER<span className="text-perte">·</span>PERDU
      </Link>
      <h1 className="titre mt-8 text-4xl">{titre}</h1>
      <p className="mt-2 text-sm text-gris">Dernière mise à jour : {maj}</p>
      <div className="mt-6 space-y-4 text-[15px] leading-relaxed [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </main>
  );
}
