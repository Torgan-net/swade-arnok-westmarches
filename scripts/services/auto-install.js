import { ID, VERSION } from "../constants.js";
import { installMacros } from "./installer.js";

/** Après une mise à jour, le MJ actif installe les macros. Une macro supprimée à la main n'est recréée qu'à la version suivante. */
export async function autoInstall() {
  if (!game.user.isGM || !game.users.activeGM?.isSelf) return;
  if (game.settings.get(ID, "installedVersion") === VERSION) return;
  await installMacros({ quiet: true });
  await game.settings.set(ID, "installedVersion", VERSION);
}
