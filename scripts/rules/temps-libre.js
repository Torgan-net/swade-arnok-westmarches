/**
 * Temps libre (Downtime) — Terres Vestiges / Ferremont : tables et règles.
 * Règles pures, sans Foundry. Reprise de macro-downtime-custom 0.11.
 */

/** Réglages validés par le MJ. */
export const REGLES = Object.freeze({
  REPOS_JET_EN_PLUS: true,               // Se reposer : jet de guérison sans attendre les 5 jours, en plus du jet automatique
  REPOS_SANS_BLESSURE_CONVICTION: false, // règle FC : repos sans Blessure = Se ressourcer
  TRAVAIL_PROUESSE_DOUBLE: true,         // règle FC : gains doublés sur Prouesse
  ARCANES_MALUS_LANCEMENT: -2,           // règle FC : pouvoir étudié lancé à −2
  STYLE_DE_VIE_SUR_GUERISON: true,       // le modificateur de style de vie s'applique aussi à la guérison automatique
  APPLIQUER_REPORTS_SUR_FICHE: true      // Fatigue/Blessures « au début de la prochaine aventure » appliquées sur la fiche
});

/** Styles de vie (additional stat « lifestyle ») : Standard = 0, −1 / +1 par cran, plafonné à +4. */
export const STYLES_DE_VIE = ["À la rue", "Pauvre", "Standard", "Confortable", "Aisée", "Luxueux", "Super luxueux"];
export const IDX_STANDARD = STYLES_DE_VIE.indexOf("Standard");
export const modStyle = (idx) => Math.min(4, idx - IDX_STANDARD);
export const fmtMod = (v) => (v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : "0");

/** Style de vie lu sur la fiche (casse ignorée) ; Standard s'il est absent ou inconnu. */
export function styleParDefaut(valeur) {
  const i = STYLES_DE_VIE.findIndex((x) => x.toLowerCase() === String(valeur ?? "").trim().toLowerCase());
  return i === -1 ? IDX_STANDARD : i;
}

export const RANGS = [
  { label: "Novice", socialiser: 50, travail: 100 },
  { label: "Aguerri", socialiser: 100, travail: 200 },
  { label: "Vétéran", socialiser: 200, travail: 300 },
  { label: "Héroïque", socialiser: 400, travail: 400 },
  { label: "Légendaire", socialiser: 800, travail: 500 }
];

/**
 * Socialiser : majoration du coût selon le style de vie (base = Standard).
 * À la rue +50 %, Pauvre +25 %, Standard 0, Confortable +10 %, Aisée +20 %, Luxueux +120 %, Super luxueux +220 %.
 */
export const MAJORATION_SOCIALISER = [50, 25, 0, 10, 20, 120, 220];
const arrondi5 = (v) => Math.round(v / 5) * 5;
export const coutSocialiser = (rangIdx, styleIdx) =>
  arrondi5(RANGS[rangIdx].socialiser * (1 + MAJORATION_SOCIALISER[styleIdx] / 100));

export const ACTIVITES = [
  { id: "socialiser", label: "Socialiser" },
  { id: "ressourcer", label: "Se ressourcer" },
  { id: "reposer", label: "Se reposer" },
  { id: "travailler", label: "Travailler" },
  { id: "arcanes", label: "Recherche — Arcanes" },
  { id: "infos", label: "Recherche — Informations" },
  { id: "entrainer", label: "S'entraîner" }
];

export const ATTRIBUTS = [
  ["agility", "Agilité"], ["smarts", "Intellect"], ["spirit", "Âme"],
  ["strength", "Force"], ["vigor", "Vigueur"]
];

/** Référentiel VF officiel des Compétences SWADE (même table que l'export statblock). */
export const SKILL_TRANSLATION_FR = {
  athletics: "Athlétisme", fighting: "Combat", driving: "Conduite",
  "common knowledge": "Culture générale", stealth: "Discrétion", academics: "Éducation",
  electronics: "Électronique", riding: "Équitation", focus: "Focus", faith: "Foi",
  hacking: "Informatique", intimidation: "Intimidation", gambling: "Jeu", language: "Langue",
  spellcasting: "Magie", boating: "Navigation", occult: "Occultisme", notice: "Perception",
  performance: "Performance", persuasion: "Persuasion", piloting: "Pilotage", taunt: "Provocation",
  psionics: "Psioniques", research: "Recherche", repair: "Réparation",
  "weird science": "Science étrange", science: "Sciences", healing: "Soins",
  battle: "Stratégie", thievery: "Subterfuge", survival: "Survie", shooting: "Tir"
};

export const RESULTATS = {
  critique: "Échec critique", echec: "Échec", succes: "Succès", prouesse: "Prouesse"
};

/** Traduit le nom d'une Compétence ; une spécialité entre parenthèses est conservée. */
export function nomCompetence(item) {
  const nom = String(item?.name ?? "").trim();
  const m = nom.match(/^([^(]+?)\s*(\(.*\))?$/);
  const base = (m?.[1] ?? nom).toLowerCase();
  const fr = SKILL_TRANSLATION_FR[base]
    ?? SKILL_TRANSLATION_FR[String(item?.system?.swid ?? "").replace(/-/g, " ")];
  return fr ? `${fr}${m?.[2] ? ` ${m[2]}` : ""}` : nom;
}

/** Résultat proposé d'après le jet SWADE (le joueur le confirme ensuite, relances comprises). */
export function deviner(roll) {
  if (!roll) return "echec";
  if (roll.isCritfail) return "critique";
  const s = Number(roll.successes);
  if (Number.isFinite(s)) return s >= 2 ? "prouesse" : s === 1 ? "succes" : s < 0 ? "critique" : "echec";
  const t = Number(roll.total);
  if (!Number.isFinite(t)) return "echec";
  return t >= 8 ? "prouesse" : t >= 4 ? "succes" : "echec";
}

/** Guérison naturelle : Succès = −1 Blessure, Prouesse = −2, Échec critique = +1. */
export const deltaGuerison = (res) => ({ prouesse: -2, succes: -1, echec: 0, critique: 1 }[res] ?? 0);

/** Gain de Travailler selon le rang et le résultat (doublé sur Prouesse si la règle est active). */
export function gainTravail(rangIdx, res, regles = REGLES) {
  if (res !== "succes" && res !== "prouesse") return { montant: 0, double: false };
  const double = res === "prouesse" && regles.TRAVAIL_PROUESSE_DOUBLE;
  return { montant: RANGS[rangIdx].travail * (double ? 2 : 1), double };
}

/** Valeur bornée entre 0 et max ; `deborde` signale un dépassement (Incapacité). */
export function borner(valeur, delta, max) {
  const brut = valeur + delta;
  return { valeur: Math.max(0, Math.min(max, brut)), deborde: brut > max };
}

/**
 * Caractéristique additionnelle « Downtime » (texte) : clé « downtime » (renommée le 16/12/2026,
 * anciennement « dowtime »). Une fiche peut garder l'ancienne copie : « downtime » passe en premier.
 * @returns {string|null} la clé présente sur la fiche, ou null.
 */
export function cleDowntime(stats) {
  return ["downtime", "dowtime"].find((k) => stats?.[k]) ?? null;
}

/** Libellé de l'activité, tel qu'il est écrit dans Downtime (« Travailler », « S'entraîner »…). */
export const libelleActivite = (id) => ACTIVITES.find((a) => a.id === id)?.label ?? "";
