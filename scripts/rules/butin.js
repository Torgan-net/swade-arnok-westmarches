/**
 * Butin d'expédition : calcul des parts. Règles pures, sans Foundry. Reprise de macro-reward 1.1.0.
 */
import { round2 } from "./commun.js";

export const DEFAULT_AMOUNT = 100;

export const MODES = {
  uniforme: { hint: "chaque PJ reçoit le montant standard.", label: "part identique" },
  individuel: { hint: "saisissez un montant propre à chaque PJ.", label: "parts individuelles" },
  ajustement: { hint: "montant standard, avec bonus ou malus pour certains PJ.", label: "part standard ± ajustements" }
};

/** Part d'un participant : `row` porte `custom` (mode individuel) et `delta` (mode ajustement). */
export function gainOf(mode, standard, row) {
  switch (mode) {
    case "individuel": return round2(row.custom);
    case "ajustement": return round2(standard + row.delta);
    default: return round2(standard);
  }
}

/** Nouvelle bourse : jamais négative ; `clamped` signale qu'elle a été ramenée à 0. */
export function apres(bourse, gain) {
  const brut = round2(bourse + gain);
  return { after: Math.max(0, brut), clamped: brut < 0 };
}
