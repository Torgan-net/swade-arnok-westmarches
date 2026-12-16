/** Outils partagés par les trois macros. Aucune référence à Foundry. */

/** Bourse sur la fiche SWADE, partagée par la boutique, le temps libre et le butin. */
export const CURRENCY_PATH = "system.details.currency";
/** Monnaie de la campagne : « Silver Coin ($) ». */
export const MONNAIE = { nom: "Silver Coin", symbole: "$" };

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** Nombre saisi (virgule décimale acceptée) ; `d` si illisible. */
export const num = (v, d = 0) => {
  const n = Number(String(v ?? "").trim().replace(",", "."));
  return String(v ?? "").trim() !== "" && Number.isFinite(n) ? n : d;
};

export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

const NUM_FMT = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const fmt = (n) => NUM_FMT.format(round2(n));
export const money = (n) => `${fmt(n)} ${MONNAIE.symbole}`;
export const signed = (n) => (n < 0 ? `−${fmt(Math.abs(n))}` : `+${fmt(n)}`);

/** Lit une propriété par chemin pointé (« system.details.currency »). */
export const getPath = (obj, path) => path.split(".").reduce((o, k) => o?.[k], obj);

/** Bourse du personnage, ou null si la fiche n'a pas le champ. */
export function getFunds(actor) {
  const v = getPath(actor, CURRENCY_PATH);
  return v === undefined || v === null ? null : (Number(v) || 0);
}

/** Nombre de progressions du personnage (modes « expanded » et « legacy » de SWADE). */
export function getAdvances(actor) {
  const adv = actor?.system?.advances;
  if (!adv) return 0;
  const list = adv.list;
  if ((adv.mode ?? "expanded") !== "legacy") {
    if (list && typeof list.size === "number") return list.size;
    if (Array.isArray(list)) return list.length;
  }
  return Number(adv.value) || 0;
}

/** Rangs SWADE, du plus haut au plus bas (seuils en progressions). */
export const RANKS = [
  { min: 16, label: "Légendaire" },
  { min: 12, label: "Héroïque" },
  { min: 8, label: "Vétéran" },
  { min: 4, label: "Aguerri" },
  { min: 0, label: "Novice" }
];

export const rankLabel = (advances) => RANKS.find((r) => advances >= r.min)?.label ?? "Novice";

/** Rang en indice 0 (Novice) à 4 (Légendaire). */
export const rankIndex = (advances) => Math.max(0, Math.min(4, Math.floor((Number(advances) || 0) / 4)));
