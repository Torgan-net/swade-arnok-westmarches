import test from "node:test";
import assert from "node:assert/strict";
import { installStubs } from "../helpers/foundry-stubs.js";
import { createApi } from "../../scripts/api.js";

test("run : clé inconnue signalée", async () => {
  const log = installStubs();
  await createApi().run("nimporte");
  assert.match(log.warn[0], /inconnue/);
});

test("butin, installer et verifier : réservés au MJ", async () => {
  const log = installStubs({ isGM: false });
  const api = createApi();
  await api.run("butin");
  await api.installer();
  await api.verifier();
  assert.equal(log.warn.length, 3);
  assert.match(log.warn[0], /réservé au MJ/);
  assert.equal(log.updates.length + log.createdMacros.length + log.createdFolders.length, 0);
});

test("run : une erreur est notifiée", async () => {
  const log = installStubs();
  game.actors = null;
  console.error = () => {};
  await createApi().run("butin");
  assert.equal(log.error.length, 1);
});

test("list : les quatre macros", () => {
  assert.deepEqual(createApi().list(), ["boutique", "temps-libre", "butin", "cout-de-la-vie"]);
});
