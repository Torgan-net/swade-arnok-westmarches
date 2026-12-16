import test from "node:test";
import assert from "node:assert/strict";
import { installStubs } from "../helpers/foundry-stubs.js";
import { gainOf, apres } from "../../scripts/rules/butin.js";
import { distribuer } from "../../scripts/services/butin.js";

test("parts selon le mode", () => {
  const row = { custom: 42.555, delta: -30 };
  assert.equal(gainOf("uniforme", 100, row), 100);
  assert.equal(gainOf("individuel", 100, row), 42.56);
  assert.equal(gainOf("ajustement", 100, row), 70);
});

test("bourse jamais négative", () => {
  assert.deepEqual(apres(20, -50), { after: 0, clamped: true });
  assert.deepEqual(apres(20, 30.5), { after: 50.5, clamped: false });
});

test("distribuer : met à jour les bourses et publie le récapitulatif", async () => {
  const log = installStubs();
  const ana = { id: "A", name: "Ana", system: { details: { currency: 10 } } };
  const bob = { id: "B", name: "Bob", system: { details: { currency: 5 } } };
  await distribuer([{ actor: ana, gain: 100, delta: 0 }, { actor: bob, gain: -20, delta: -20 }], { mode: "ajustement", standard: 0, publicMsg: false });
  assert.deepEqual(log.updates, [
    { _id: "A", "system.details.currency": 110 },
    { _id: "B", "system.details.currency": 0 }
  ]);
  assert.equal(log.chat.length, 1);
  assert.deepEqual(log.chat[0].whisper, ["GM1"]);
  assert.match(log.chat[0].content, /bourse ramenée à 0/);
});

test("distribuer : échec d'écriture signalé, rien publié", async () => {
  const log = installStubs();
  Actor.updateDocuments = async () => { throw new Error("x"); };
  console.error = () => {};
  await distribuer([{ actor: { id: "A", name: "Ana" }, gain: 1, delta: 0 }], { mode: "uniforme", standard: 1 });
  assert.equal(log.error.length, 1);
  assert.equal(log.chat.length, 0);
});
