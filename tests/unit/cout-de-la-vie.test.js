import test from "node:test";
import assert from "node:assert/strict";
import { installStubs } from "../helpers/foundry-stubs.js";
import { COUTS_VIE, payerSemaine } from "../../scripts/rules/cout-de-la-vie.js";
import { STYLES_DE_VIE } from "../../scripts/rules/temps-libre.js";
import { appliquerCoutDeLaVie } from "../../scripts/services/cout-de-la-vie.js";

test("un coût par style de vie, dans le même ordre que le temps libre", () => {
  assert.equal(COUTS_VIE.length, STYLES_DE_VIE.length);
  assert.deepEqual(COUTS_VIE, [0, 5, 20, 40, 60, 200, 500]);
});

test("fonds suffisants : style choisi payé", () => {
  assert.deepEqual(payerSemaine(100, 3), { idx: 3, cout: 40, reste: 60, reduit: false });
});

test("fonds insuffisants : le style descend jusqu'au premier abordable", () => {
  assert.deepEqual(payerSemaine(30, 5), { idx: 2, cout: 20, reste: 10, reduit: true });
  assert.deepEqual(payerSemaine(3, 2), { idx: 0, cout: 0, reste: 3, reduit: true });
});

test("bourse négative : rien d'abordable", () => {
  assert.equal(payerSemaine(-5, 2), null);
});

test("service : débite la bourse, écrit le style de vie tel qu'il est configuré dans SWADE, publie le message", async () => {
  const log = installStubs();
  game.settings = { get: () => ({ actor: { lifestyle: { dtype: "Selection", optionString: "à la rue;pauvre;standard;confortable;aisée;luxueux;super luxueux" } } }) };
  const updates = [];
  const actor = {
    name: "Ana",
    system: { details: { currency: 30 }, additionalStats: { lifestyle: { value: "Luxueux" } } },
    update: async (d) => updates.push(d)
  };
  await appliquerCoutDeLaVie(actor, 5);
  assert.deepEqual(updates, [{ "system.details.currency": 10, "system.additionalStats.lifestyle.value": "standard" }]);
  assert.equal(log.chat.length, 1);
  assert.match(log.chat[0].content, /réduit faute de moyens/);
});

test("service : sans champ de style de vie, seule la bourse change", async () => {
  installStubs();
  const updates = [];
  const actor = { name: "Bob", system: { details: { currency: 50 } }, update: async (d) => updates.push(d) };
  await appliquerCoutDeLaVie(actor, 2);
  assert.deepEqual(updates, [{ "system.details.currency": 30 }]);
});
