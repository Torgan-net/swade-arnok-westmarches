import { ID, FOLDER_NAME } from "../constants.js";
import { MACROS } from "../registry.js";

/** Crée les macros manquantes, met à jour les autres sans les déplacer. */
export async function installMacros({ quiet = false } = {}) {
  const wanted = Object.entries(MACROS).map(([key, m]) => ({
    key,
    shared: !m.gm,
    data: {
      name: m.name,
      command: `game.modules.get("${ID}")?.api.run("${key}");`,
      img: `modules/${ID}/assets/icons/${key}.svg`
    }
  }));
  const creates = [];
  const updates = [];
  for (const { key, data, shared } of wanted) {
    const found = game.macros.find((m) => m.flags?.[ID]?.key === key);
    // Une macro ouverte aux joueurs doit être visible d'eux (Observateur) : sinon ni hotbar ni lien de chat.
    if (!found) creates.push({ ...data, type: "script", flags: { [ID]: { key } }, ...(shared ? { ownership: { default: 2 } } : {}) });
    else if (Object.entries(data).some(([k, v]) => found[k] !== v)) updates.push({ _id: found.id, ...data });
  }
  if (creates.length) {
    const folder = game.folders.find((f) => f.type === "Macro" && f.name === FOLDER_NAME)
      ?? await Folder.create({ name: FOLDER_NAME, type: "Macro" });
    await Macro.createDocuments(creates.map((c) => ({ ...c, folder: folder.id })));
  }
  if (updates.length) await Macro.updateDocuments(updates);
  if (!quiet || creates.length || updates.length) ui.notifications.info(`SAW : ${creates.length} macro(s) créée(s), ${updates.length} mise(s) à jour.`);
}
