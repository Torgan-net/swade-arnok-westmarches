/**
 * Coût de la vie à Ferremont : dépense hebdomadaire selon le style de vie.
 * Règles pures, sans Foundry. Reprise de la macro « Coût de la vie à Ferremont » (Arnok).
 * Les styles de vie sont ceux du temps libre (STYLES_DE_VIE), dans le même ordre.
 */

/** Coût d'une semaine, en Silver Coin ($), par style de vie : À la rue … Super luxueux. */
export const COUTS_VIE = [0, 5, 20, 40, 60, 200, 500];

/**
 * Paie une semaine au style `idx` ; faute de moyens, le style descend jusqu'au premier abordable.
 * @returns {{ idx: number, cout: number, reste: number, reduit: boolean } | null} null si rien n'est abordable.
 */
export function payerSemaine(fonds, idx) {
  for (let i = idx; i >= 0; i--) {
    const reste = fonds - COUTS_VIE[i];
    if (reste >= 0) return { idx: i, cout: COUTS_VIE[i], reste, reduit: i !== idx };
  }
  return null;
}
