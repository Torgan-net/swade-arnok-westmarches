/**
 * Caractéristiques additionnelles du système SWADE utilisées par les macros.
 * Règles pures, sans Foundry.
 *
 * Structure relevée dans le monde d'Arnok (16/12/2026) :
 *   monde : game.settings.get("swade", "settingFields").actor.lifestyle
 *           = { label: "Style de vie", dtype: "Selection", optionString: "à la rue;pauvre;…" }
 *   fiche : actor.system.additionalStats.lifestyle
 *           = { label, dtype, hasMaxValue: false, optionString, value: "Standard" }
 * Chaque fiche garde sa propre copie de la définition : un changement du réglage du monde
 * ne se répercute pas sur les fiches existantes.
 */
import { STYLES_DE_VIE, IDX_STANDARD } from "./temps-libre.js";

export const LIFESTYLE_KEY = "lifestyle";

/** Définition créée si le champ manque (options en minuscules, comme dans le monde d'Arnok). */
export const LIFESTYLE_FIELD = Object.freeze({
  label: "Style de vie",
  dtype: "Selection",
  optionString: STYLES_DE_VIE.map((s) => s.toLowerCase()).join(";")
});

const cle = (s) => String(s ?? "").trim().toLowerCase();
const options = (optionString) => String(optionString ?? "").split(";").map((s) => s.trim()).filter(Boolean);

/**
 * Examine les champs « acteur » du réglage SWADE.
 * @returns {{ manquant: boolean, problemes: string[] }}
 */
export function examinerChamps(actorFields) {
  const champ = actorFields?.[LIFESTYLE_KEY];
  if (!champ) return { manquant: true, problemes: [] };
  const problemes = [];
  if (champ.dtype !== "Selection") {
    problemes.push(`le champ « ${LIFESTYLE_KEY} » devrait être de type Choix (il est de type ${champ.dtype ?? "inconnu"}).`);
  } else {
    const presentes = new Set(options(champ.optionString).map(cle));
    const absentes = STYLES_DE_VIE.filter((s) => !presentes.has(cle(s)));
    if (absentes.length) problemes.push(`options manquantes dans « ${LIFESTYLE_KEY} » : ${absentes.join(", ")}.`);
  }
  return { manquant: false, problemes };
}

/**
 * Valeur à écrire pour le style `idx` : l'option telle qu'elle est configurée (« standard »).
 * `sources` : une optionString, ou plusieurs par ordre de préférence (fiche, puis monde).
 * À défaut, le libellé des macros.
 */
export function optionStyle(sources, idx) {
  const voulu = cle(STYLES_DE_VIE[idx]);
  for (const s of [sources].flat()) {
    const o = options(s).find((x) => cle(x) === voulu);
    if (o) return o;
  }
  return STYLES_DE_VIE[idx];
}

const P = `system.additionalStats.${LIFESTYLE_KEY}`;

/**
 * Compare la copie de la fiche (`system.additionalStats`) à la définition du monde.
 * @returns {{ changes: object, raisons: string[] } | null} null si la fiche est conforme.
 * `changes` : chemins pointés à écrire sur l'acteur. Une valeur vide ou inconnue n'est pas modifiée.
 */
export function examinerActeur(stats, champMonde) {
  const stat = stats?.[LIFESTYLE_KEY];
  if (!stat) {
    return {
      changes: { [P]: {
        label: champMonde.label, dtype: champMonde.dtype, hasMaxValue: false,
        optionString: champMonde.optionString, value: optionStyle(champMonde.optionString, IDX_STANDARD)
      } },
      raisons: ["style de vie absent de la fiche : ajouté (Standard)"]
    };
  }
  const changes = {};
  const raisons = [];
  for (const k of ["label", "dtype", "optionString"]) {
    if (stat[k] !== champMonde[k]) changes[`${P}.${k}`] = champMonde[k];
  }
  if (Object.keys(changes).length) raisons.push("définition du style de vie alignée sur les réglages SWADE");
  const valeur = String(stat.value ?? "");
  if (valeur.trim()) {
    const option = options(champMonde.optionString).find((o) => cle(o) === cle(valeur));
    if (!option) raisons.push(`valeur « ${valeur} » inconnue, laissée telle quelle`);
    else if (option !== valeur) {
      changes[`${P}.value`] = option;
      raisons.push(`valeur « ${valeur} » → « ${option} »`);
    }
  }
  return raisons.length ? { changes, raisons } : null;
}

const S = "system.additionalStats";

/**
 * Migration de la caractéristique « Downtime » : clé « dowtime » (faute) renommée « downtime » dans le monde
 * le 16/12/2026. Chaque fiche gardant sa copie, l'ancienne valeur est reportée sous la nouvelle clé,
 * puis l'ancienne clé est supprimée (« -=dowtime »). Une valeur déjà présente sous « downtime » est conservée.
 * @returns {{ changes: object, raisons: string[] } | null} null si la fiche n'a pas l'ancienne clé.
 */
export function migrerDowntime(stats, champMonde) {
  const ancien = stats?.dowtime;
  if (!ancien) return null;
  const valeur = String(ancien.value ?? "");
  const nouveau = stats.downtime;
  const changes = {};
  const raisons = [];
  if (!nouveau) {
    changes[`${S}.downtime`] = {
      label: champMonde?.label ?? ancien.label ?? "Downtime",
      dtype: champMonde?.dtype ?? ancien.dtype ?? "String",
      hasMaxValue: champMonde?.hasMaxValue ?? ancien.hasMaxValue ?? false,
      value: valeur
    };
    raisons.push(`Downtime : « dowtime » renommé « downtime »${valeur ? ` (valeur « ${valeur} » conservée)` : ""}`);
  } else if (!String(nouveau.value ?? "").trim() && valeur.trim()) {
    changes[`${S}.downtime.value`] = valeur;
    raisons.push(`Downtime : valeur « ${valeur} » reportée de « dowtime » vers « downtime », ancienne clé supprimée`);
  } else {
    raisons.push(`Downtime : ancienne clé « dowtime » supprimée${valeur && valeur !== nouveau.value ? ` (sa valeur « ${valeur} » est abandonnée, « downtime » vaut déjà « ${nouveau.value} »)` : ""}`);
  }
  changes[`${S}.-=dowtime`] = null;
  return { changes, raisons };
}
