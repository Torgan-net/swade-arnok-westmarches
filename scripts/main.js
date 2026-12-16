import { ID, DEFAULT_PRICE_FILE } from "./constants.js";
import { createApi } from "./api.js";
import { autoInstall } from "./services/auto-install.js";
import { verifierCaracteristiques } from "./services/caracteristiques.js";

Hooks.once("init", () => {
  const api = createApi();
  game.modules.get(ID).api = api;
  globalThis.SAW = api;
  game.settings.register(ID, "installedVersion", { scope: "world", config: false, type: String, default: "" });
  game.settings.register(ID, "priceFile", {
    name: "Liste de prix de la boutique",
    hint: "Fichier CSV lu par la Boutique de Ferremont. Par défaut, la liste livrée avec le module ; une liste déposée dans les données de Foundry peut la remplacer.",
    scope: "world",
    config: true,
    type: String,
    filePicker: "any",
    default: DEFAULT_PRICE_FILE
  });
});

Hooks.once("ready", () => {
  autoInstall().catch((err) => console.error("SAW | installation automatique", err));
  // Un seul MJ vérifie les caractéristiques additionnelles SWADE (silencieux si tout est en place).
  if (game.user.isGM && game.users.activeGM?.isSelf) {
    verifierCaracteristiques({ quiet: true }).catch((err) => console.error("SAW | caractéristiques additionnelles", err));
  }
  Hooks.callAll(`${ID}.ready`, game.modules.get(ID).api);
});
