import test from "node:test";
import assert from "node:assert/strict";
import { installStubs } from "../helpers/foundry-stubs.js";
import { installMacros } from "../../scripts/services/installer.js";

const ID = "swade-arnok-westmarches";

test("crée le dossier et les macros avec appel et icône", async () => {
  const log = installStubs();
  await installMacros();
  assert.equal(log.createdFolders[0].name, "SWADE Arnok's West Marches");
  assert.deepEqual(log.createdMacros.map((m) => m.flags[ID].key), ["boutique", "temps-libre", "butin", "cout-de-la-vie"]);
  const m = log.createdMacros[0];
  assert.equal(m.command, `game.modules.get("${ID}")?.api.run("boutique");`);
  assert.equal(m.img, `modules/${ID}/assets/icons/boutique.svg`);
  assert.equal(m.folder, "F1");
});

test("relancé : met à jour sans doublon ni déplacement", async () => {
  const old = { id: "M1", name: "ancien", command: "x", img: "y", flags: { [ID]: { key: "butin" } } };
  const log = installStubs({ macros: [old] });
  await installMacros();
  assert.equal(log.createdMacros.some((m) => m.flags[ID].key === "butin"), false);
  assert.equal(log.updatedMacros[0]._id, "M1");
  assert.equal("folder" in log.updatedMacros[0], false);
});

test("déjà à jour : rien d'écrit", async () => {
  const log = installStubs();
  await installMacros();
  const done = log.createdMacros.map((m, i) => ({ id: `M${i}`, ...m }));
  const again = installStubs({ macros: done });
  await installMacros();
  assert.equal(again.createdMacros.length + again.updatedMacros.length, 0);
});

test("boutique, temps libre et coût de la vie ouverts aux joueurs (Observateur) ; butin réservé au MJ", async () => {
  const log = installStubs();
  await installMacros();
  const by = (k) => log.createdMacros.find((m) => m.flags[ID].key === k);
  assert.deepEqual(by("boutique").ownership, { default: 2 });
  assert.deepEqual(by("temps-libre").ownership, { default: 2 });
  assert.deepEqual(by("cout-de-la-vie").ownership, { default: 2 });
  assert.equal(by("butin").ownership, undefined);
});
