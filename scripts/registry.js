import { boutique } from "./services/boutique.js";
import { tempsLibre } from "./services/temps-libre.js";
import { butin } from "./services/butin.js";
import { coutDeLaVie } from "./services/cout-de-la-vie.js";

/** Une entrée par macro : la clé sert à SAW.run() et au nom de l'icône. */
export const MACROS = {
  boutique: { name: "Boutique de Ferremont", gm: false, run: boutique },
  "temps-libre": { name: "Temps libre", gm: false, run: tempsLibre },
  butin: { name: "Butin d'expédition", gm: true, run: butin },
  "cout-de-la-vie": { name: "Coût de la vie à Ferremont", gm: false, run: coutDeLaVie }
};
