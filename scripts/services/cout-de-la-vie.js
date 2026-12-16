/**
 * Coût de la vie à Ferremont — reprise de la macro d'Arnok (Dialog V1 → DialogV2).
 * Débite une semaine de vie de la bourse du personnage et met à jour son style de vie.
 */
import { CURRENCY_PATH, MONNAIE, esc, num, money, getFunds } from "../rules/commun.js";
import { STYLES_DE_VIE, styleParDefaut } from "../rules/temps-libre.js";
import { COUTS_VIE, payerSemaine } from "../rules/cout-de-la-vie.js";
import { LIFESTYLE_KEY, optionStyle } from "../rules/caracteristiques.js";
import { champsActeur } from "./caracteristiques.js";

const LIFESTYLE_PATH = "system.additionalStats.lifestyle.value";

/** Personnage visé : option `actor`, sinon l'unique jeton sélectionné, sinon le personnage assigné. */
function resoudreActeur(options) {
  if (options?.actor) return options.actor;
  const controlled = canvas?.tokens?.controlled ?? [];
  if (controlled.length > 1) return "plusieurs";
  return controlled[0]?.actor ?? game.user.character ?? null;
}

export async function coutDeLaVie(options = {}) {
  const actor = resoudreActeur(options);
  if (actor === "plusieurs") return ui.notifications.warn("Coût de la vie : sélectionnez un seul jeton.");
  if (!actor) return ui.notifications.warn("Coût de la vie : sélectionnez un jeton (ou assignez-vous un personnage).");
  if (!actor.isOwner) return ui.notifications.warn(`Coût de la vie : vous n'avez pas les droits sur ${actor.name}.`);

  const defaut = styleParDefaut(actor.system?.additionalStats?.lifestyle?.value);
  const options_ = STYLES_DE_VIE
    .map((nom, i) => `<option value="${i}" ${i === defaut ? "selected" : ""}>${nom} (${money(COUTS_VIE[i])})</option>`)
    .join("");

  const choix = await foundry.applications.api.DialogV2.wait({
    window: { title: "Coût de la vie à Ferremont", icon: "fa-solid fa-house" },
    position: { width: 380 },
    content: `<p>${esc(actor.name)} : bourse de ${money(getFunds(actor) ?? 0)} (${MONNAIE.nom}).</p>
      <div class="form-group"><label style="white-space:nowrap">Niveau de vie :</label>
        <select name="style">${options_}</select></div>`,
    buttons: [
      { action: "ok", label: "Valider", icon: "fa-solid fa-check", default: true, callback: (e, b) => Number(b.form.elements.style.value) },
      { action: "cancel", label: "Annuler", icon: "fa-solid fa-xmark" }
    ],
    rejectClose: false
  });
  if (!Number.isInteger(choix)) return;
  return appliquerCoutDeLaVie(actor, choix);
}

/** Débite la semaine (bourse relue sur la fiche), met à jour le style de vie s'il existe et publie le bilan. */
export async function appliquerCoutDeLaVie(actor, idx) {
  const avant = num(getFunds(actor));
  const paye = payerSemaine(avant, idx);
  if (!paye) return ui.notifications.error(`${actor.name} n'a même pas de quoi survivre à Ferremont.`);

  const style = STYLES_DE_VIE[paye.idx];
  const update = { [CURRENCY_PATH]: paye.reste };
  // Champ « Choix » : la valeur doit être l'option exactement comme elle est configurée (« standard », pas « Standard »),
  // d'abord dans la liste de la fiche (sa propre copie), sinon dans celle du monde.
  if (actor.system?.additionalStats?.lifestyle?.value !== undefined) {
    update[LIFESTYLE_PATH] = optionStyle(
      [actor.system.additionalStats.lifestyle.optionString, champsActeur()[LIFESTYLE_KEY]?.optionString], paye.idx);
  }
  await actor.update(update);

  const content = `
    <div style="color:#666666;font-style:italic;font-weight:600;margin-bottom:4px">Coût de la vie à Ferremont</div>
    <p><strong>${esc(actor.name)}</strong> a vécu une semaine avec un niveau de vie <strong>${style}</strong>.</p>
    <p>Coût : <strong>${money(paye.cout)}</strong><br>
      Bourse : ${money(avant)} → <strong>${money(paye.reste)}</strong></p>
    ${paye.reduit ? `<p style="color:#c25e00"><em>Niveau de vie réduit faute de moyens (${STYLES_DE_VIE[idx]} demandé).</em></p>` : ""}`;
  await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), content });
  return paye;
}
