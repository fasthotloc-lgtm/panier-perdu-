import nodemailer from "nodemailer";

// Envoi via le compte Gmail de Panier Perdu (gratuit, jusqu'à ~500 emails par jour).
// Variables Vercel : GMAIL_MOT_DE_PASSE (mot de passe d'application, 16 lettres)
// et éventuellement GMAIL_ADRESSE (par défaut eat45190@gmail.com).

export const ADRESSE_ENVOI = (process.env.GMAIL_ADRESSE || "eat45190@gmail.com").trim();

let transport: any = null;

export function emailConfigure() {
  return Boolean(process.env.GMAIL_MOT_DE_PASSE?.trim());
}

function transporteur() {
  if (!transport) {
    transport = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: ADRESSE_ENVOI, pass: (process.env.GMAIL_MOT_DE_PASSE ?? "").replace(/\s+/g, "") },
    });
  }
  return transport;
}

const echapper = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Transforme le texte en HTML sobre : paragraphes + liens cliquables.
function enHtml(texte: string, pied: string) {
  const paragraphes = texte
    .split(/\n{2,}/)
    .map((p) => {
      // « Reprendre ma commande : https://… » devient un vrai bouton (une longue adresse brute fait « spam »).
      const bouton = p.trim().match(/^([^\n:]{2,60}) : (https?:\/\/\S+)$/);
      if (bouton) {
        return `<p style="margin:24px 0"><a href="${echapper(bouton[2])}" style="display:inline-block;background:#1c1b19;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 22px;border-radius:6px">${echapper(bouton[1])}</a></p>`;
      }
      return `<p style="margin:0 0 16px">${echapper(p).replace(/\n/g, "<br>")}</p>`;
    })
    .join("");
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#ffffff;font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#1c1b19"><div style="max-width:560px">${paragraphes}<p style="margin:32px 0 0;font-size:12px;color:#6b675f">${pied}</p></div></body></html>`;
}

export async function envoyer(o: {
  a: string;
  nomExpediteur: string;
  repondreA?: string | null;
  objet: string;
  texte: string;
  lienDesinscription: string;
  nomBoutique: string;
}) {
  const piedTexte = `Vous recevez ce message car vous avez commencé une commande chez ${o.nomBoutique}. Ne plus recevoir ces rappels : ${o.lienDesinscription}`;
  const piedHtml = `Vous recevez ce message car vous avez commencé une commande chez ${echapper(o.nomBoutique)}. <a href="${echapper(o.lienDesinscription)}" style="color:#6b675f">Ne plus recevoir ces rappels</a>.`;
  await transporteur().sendMail({
    from: { name: o.nomExpediteur.replace(/["<>\r\n]/g, "").slice(0, 60), address: ADRESSE_ENVOI },
    to: o.a,
    replyTo: o.repondreA || undefined,
    subject: o.objet.replace(/[\r\n]/g, " "),
    text: `${o.texte}\n\n--\n${piedTexte}`,
    html: enHtml(o.texte, piedHtml),
    headers: {
      "List-Unsubscribe": `<${o.lienDesinscription.replace("/desinscription?", "/api/desinscription?")}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  });
}
