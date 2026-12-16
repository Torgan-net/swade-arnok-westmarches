/**
 * Caractéristiques additionnelles du système SWADE (« Caractéristiques additionnelles » → Personnages).
 * 1. Monde : « Style de vie » doit exister ; s'il manque, il est créé après confirmation du MJ ;
 *    s'il est incompatible, il est seulement signalé.
 * 2. Fiches des PJ (chaque fiche garde sa propre copie des définitions), après une seule confirmation :
 *    - style de vie aligné sur le monde (options, casse de la valeur, champ absent ajouté) ;
 *    - « dowtime » migré vers « downtime » (clé renommée dans le monde le 16/12/2026).
 */
import { LIFESTYLE_KEY, LIFESTYLE_FIELD, examinerChamps, examinerActeur, migrerDowntime } from "../rules/caracteristiques.js";
import { esc } from "../rules/commun.js";

const SETTING = ["swade", "settingFields"];

export const champsActeur = () => game.settings.get(...SETTING)?.actor ?? {};

export async function verifierCaracteristiques({ quiet = false } = {}) {
  if (!game.user.isGM) return ui.notifications.warn("Caractéristiques additionnelles : réservé au MJ.");
  return verifierFiches({ quiet, styleDeVie: await verifierMonde() });
}

/** @returns {Promise<boolean>} true si « Style de vie » est en place dans le monde. */
async function verifierMonde() {
  const { manquant, problemes } = examinerChamps(champsActeur());
  if (problemes.length) {
    ui.notifications.warn(`SAW : caractéristiques additionnelles SWADE à vérifier : ${problemes.join(" ")}`, { permanent: true });
    return false;
  }
  if (!manquant) return true;

  const ok = await foundry.applications.api.DialogV2.confirm({
    window: { title: "SWADE Arnok's West Marches" },
    content: `<p>La caractéristique additionnelle <strong>${LIFESTYLE_FIELD.label}</strong> (clé <code>${LIFESTYLE_KEY}</code>, type Choix)
      n'existe pas dans les réglages du système SWADE. Le temps libre et le coût de la vie s'en servent.</p>
      <p>La créer maintenant ? Les autres caractéristiques ne sont pas modifiées.</p>`,
    rejectClose: false
  });
  if (!ok) {
    ui.notifications.warn("SAW : style de vie non créé. Relancer la vérification : SAW.verifier()");
    return false;
  }
  const fields = foundry.utils.deepClone(game.settings.get(...SETTING) ?? {});
  fields.actor = { ...(fields.actor ?? {}), [LIFESTYLE_KEY]: { ...LIFESTYLE_FIELD } };
  await game.settings.set(...SETTING, fields);
  ui.notifications.info("SAW : caractéristique « Style de vie » créée dans les réglages SWADE.");
  return true;
}

/** Fiches des PJ (personnages appartenant à un joueur). */
async function verifierFiches({ quiet, styleDeVie }) {
  const champs = champsActeur();
  // Migration seulement si le monde a bien été renommé (nouvelle clé présente, ancienne absente).
  const migrer = Boolean(champs.downtime) && !champs.dowtime;

  const examens = game.actors
    .filter((a) => a.type === "character" && a.hasPlayerOwner)
    .map((a) => {
      const stats = a.system?.additionalStats;
      const rs = [
        styleDeVie ? examinerActeur(stats, champs[LIFESTYLE_KEY]) : null,
        migrer ? migrerDowntime(stats, champs.downtime) : null
      ].filter(Boolean);
      return {
        actor: a,
        changes: Object.assign({}, ...rs.map((r) => r.changes)),
        raisons: rs.flatMap((r) => r.raisons)
      };
    })
    .filter((x) => x.raisons.length);
  const avecChanges = examens.filter((x) => Object.keys(x.changes).length);

  if (!avecChanges.length) {
    const aVoir = examens.map((x) => `${x.actor.name} : ${x.raisons.join(", ")}`);
    if (aVoir.length) ui.notifications.warn(`SAW : style de vie à vérifier à la main. ${aVoir.join(" ; ")}`, { permanent: true });
    else if (!quiet && styleDeVie) ui.notifications.info("SAW : caractéristiques additionnelles SWADE en place, fiches des PJ à jour.");
    return styleDeVie;
  }

  const liste = examens.map((x) => `<li><strong>${esc(x.actor.name)}</strong> : ${esc(x.raisons.join(" ; "))}</li>`).join("");
  const ok = await foundry.applications.api.DialogV2.confirm({
    window: { title: "SWADE Arnok's West Marches" },
    position: { width: 560 },
    content: `<p>Chaque fiche garde sa propre copie des caractéristiques additionnelles. Ces fiches de PJ ne correspondent plus aux réglages SWADE :</p>
      <ul style="max-height:260px;overflow:auto">${liste}</ul>
      <p>Les mettre à jour ? Seuls le style de vie et Downtime sont modifiés.</p>`,
    rejectClose: false
  });
  if (!ok) {
    ui.notifications.warn("SAW : fiches non mises à jour. Relancer la vérification : SAW.verifier()");
    return false;
  }
  await Actor.updateDocuments(avecChanges.map((x) => ({ _id: x.actor.id, ...x.changes })));
  ui.notifications.info(`SAW : caractéristiques additionnelles mises à jour sur ${avecChanges.length} fiche(s).`);
  return styleDeVie;
}
