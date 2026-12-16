import test from "node:test";
import assert from "node:assert/strict";
import { installStubs } from "../helpers/foundry-stubs.js";
import { LIFESTYLE_FIELD, examinerChamps, examinerActeur, migrerDowntime, optionStyle } from "../../scripts/rules/caracteristiques.js";
import { verifierCaracteristiques } from "../../scripts/services/caracteristiques.js";

// Réglage relevé dans le monde d'Arnok le 16/12/2026 (console : game.settings.get("swade", "settingFields").actor)
const MONDE = {
  dowtime: { label: "Downtime", dtype: "String", hasMaxValue: false },
  lifestyle: { label: "Style de vie", dtype: "Selection", optionString: "à la rue;pauvre;standard;confortable;aisée;luxueux;super luxueux" },
  chi: { label: "Chi", dtype: "Number", hasMaxValue: false }
};

test("le réglage du monde est reconnu conforme", () => {
  assert.deepEqual(examinerChamps(MONDE), { manquant: false, problemes: [] });
});

test("champ absent : à créer", () => {
  assert.deepEqual(examinerChamps({ chi: MONDE.chi }), { manquant: true, problemes: [] });
  assert.deepEqual(examinerChamps(undefined), { manquant: true, problemes: [] });
});

test("champ présent mais incompatible : signalé, pas réécrit", () => {
  const r = examinerChamps({ lifestyle: { dtype: "String" } });
  assert.equal(r.manquant, false);
  assert.match(r.problemes[0], /Choix/);
  const r2 = examinerChamps({ lifestyle: { dtype: "Selection", optionString: "pauvre;riche" } });
  assert.match(r2.problemes[0], /À la rue/);
});

test("option écrite exactement comme configurée (casse, espaces)", () => {
  assert.equal(optionStyle(MONDE.lifestyle.optionString, 2), "standard");
  assert.equal(optionStyle(" À la rue ; Pauvre ", 1), "Pauvre");
  assert.equal(optionStyle(undefined, 2), "Standard");
  assert.equal(optionStyle("pauvre;riche", 6), "Super luxueux");
});

test("le champ créé suit les styles de vie des macros", () => {
  assert.equal(LIFESTYLE_FIELD.dtype, "Selection");
  assert.equal(examinerChamps({ lifestyle: LIFESTYLE_FIELD }).problemes.length, 0);
});

function setup(actorFields, confirme = true) {
  const log = installStubs();
  const saved = [];
  game.settings = {
    get: (scope, key) => (scope === "swade" && key === "settingFields" ? { actor: actorFields, item: {} } : undefined),
    set: async (scope, key, v) => saved.push([scope, key, v])
  };
  globalThis.foundry = { utils: { deepClone: (o) => structuredClone(o) }, applications: { api: { DialogV2: { confirm: async () => confirme } } } };
  return { log, saved };
}

test("service : monde conforme, rien d'écrit ni d'affiché en mode discret", async () => {
  const { log, saved } = setup(MONDE);
  await verifierCaracteristiques({ quiet: true });
  assert.equal(saved.length + log.info.length + log.warn.length, 0);
});

test("service : champ manquant créé après confirmation, les autres champs conservés", async () => {
  const { saved } = setup({ chi: MONDE.chi });
  await verifierCaracteristiques();
  assert.equal(saved.length, 1);
  const [scope, key, v] = saved[0];
  assert.deepEqual([scope, key], ["swade", "settingFields"]);
  assert.deepEqual(v.actor.chi, MONDE.chi);
  assert.deepEqual(v.actor.lifestyle, LIFESTYLE_FIELD);
  assert.deepEqual(v.item, {});
});

test("service : refus du MJ, rien d'écrit", async () => {
  const { saved, log } = setup({}, false);
  await verifierCaracteristiques();
  assert.equal(saved.length, 0);
  assert.equal(log.warn.length, 1);
});

test("service : champ incompatible, avertissement sans écriture", async () => {
  const { saved, log } = setup({ lifestyle: { dtype: "String" } });
  await verifierCaracteristiques({ quiet: true });
  assert.equal(saved.length, 0);
  assert.equal(log.warn.length, 1);
});

// Fiche relevée le 16/12/2026 (Kapla Mézuil) : copie ancienne de la définition, sans « confortable », valeur en majuscule.
const KAPLA = {
  dowtime: { label: "Downtime", dtype: "String", hasMaxValue: false, value: "" },
  lifestyle: { label: "Style de vie", dtype: "Selection", hasMaxValue: false, value: "Standard", optionString: "à la rue;pauvre;standard;aisée;luxueux;super luxueux" }
};
const P = "system.additionalStats.lifestyle";

test("fiche : copie de définition ancienne et valeur mal cassée corrigées", () => {
  const r = examinerActeur(KAPLA, MONDE.lifestyle);
  assert.deepEqual(r.changes, { [`${P}.optionString`]: MONDE.lifestyle.optionString, [`${P}.value`]: "standard" });
  assert.equal(r.raisons.length, 2);
});

test("fiche conforme : rien à faire", () => {
  const ok = { lifestyle: { ...KAPLA.lifestyle, optionString: MONDE.lifestyle.optionString, value: "aisée" } };
  assert.equal(examinerActeur(ok, MONDE.lifestyle), null);
});

test("fiche sans le champ : ajouté, Standard par défaut", () => {
  const r = examinerActeur({ dowtime: KAPLA.dowtime }, MONDE.lifestyle);
  assert.deepEqual(r.changes, { [P]: { label: "Style de vie", dtype: "Selection", hasMaxValue: false, optionString: MONDE.lifestyle.optionString, value: "standard" } });
  assert.deepEqual(examinerActeur(undefined, MONDE.lifestyle).changes[P].value, "standard");
});

test("fiche : valeur vide ou inconnue laissée telle quelle, signalée si inconnue", () => {
  const vide = { lifestyle: { ...KAPLA.lifestyle, optionString: MONDE.lifestyle.optionString, value: "" } };
  assert.equal(examinerActeur(vide, MONDE.lifestyle), null);
  const inconnue = { lifestyle: { ...vide.lifestyle, value: "Royal" } };
  const r = examinerActeur(inconnue, MONDE.lifestyle);
  assert.deepEqual(r.changes, {});
  assert.match(r.raisons[0], /Royal/);
});

test("option : celle de la fiche d'abord, sinon celle du monde", () => {
  assert.equal(optionStyle([KAPLA.lifestyle.optionString, MONDE.lifestyle.optionString], 3), "confortable");
  assert.equal(optionStyle([" Standard ;x", MONDE.lifestyle.optionString], 2), "Standard");
});

test("service : fiches des PJ synchronisées après confirmation", async () => {
  const kapla = { id: "K", name: "Kapla Mézuil", type: "character", hasPlayerOwner: true, system: { additionalStats: structuredClone(KAPLA) } };
  const pnj = { id: "N", name: "Garde", type: "npc", hasPlayerOwner: false, system: { additionalStats: {} } };
  const { log } = setup(MONDE);
  game.actors = [kapla, pnj];
  await verifierCaracteristiques({ quiet: true });
  assert.deepEqual(log.updates, [{ _id: "K", [`${P}.optionString`]: MONDE.lifestyle.optionString, [`${P}.value`]: "standard" }]);
});

test("service : refus du MJ, fiches inchangées", async () => {
  const kapla = { id: "K", name: "Kapla", type: "character", hasPlayerOwner: true, system: { additionalStats: structuredClone(KAPLA) } };
  const { log } = setup(MONDE, false);
  game.actors = [kapla];
  await verifierCaracteristiques({ quiet: true });
  assert.equal(log.updates.length, 0);
});

// Monde après renommage (16/12/2026) : « dowtime » devient « downtime ».
const DT = { label: "Downtime", dtype: "String", hasMaxValue: false };
const S = "system.additionalStats";

test("migration : ancienne clé seule, valeur reportée dans downtime puis ancienne clé supprimée", () => {
  const r = migrerDowntime({ dowtime: { ...DT, value: "Travailler" }, lifestyle: {} }, DT);
  assert.deepEqual(r.changes, { [`${S}.downtime`]: { ...DT, value: "Travailler" }, [`${S}.-=dowtime`]: null });
  assert.equal(r.raisons.length, 1);
});

test("migration : les deux clés, downtime vide reçoit l'ancienne valeur", () => {
  const r = migrerDowntime({ dowtime: { ...DT, value: "Se reposer" }, downtime: { ...DT, value: "" } }, DT);
  assert.deepEqual(r.changes, { [`${S}.downtime.value`]: "Se reposer", [`${S}.-=dowtime`]: null });
});

test("migration : les deux clés remplies, downtime gardé, ancienne valeur signalée", () => {
  const r = migrerDowntime({ dowtime: { ...DT, value: "A" }, downtime: { ...DT, value: "B" } }, DT);
  assert.deepEqual(r.changes, { [`${S}.-=dowtime`]: null });
  assert.match(r.raisons[0], /« A »/);
});

test("migration : rien à faire sans ancienne clé", () => {
  assert.equal(migrerDowntime({ downtime: { ...DT, value: "" } }, DT), null);
  assert.equal(migrerDowntime(undefined, DT), null);
});

test("service : style de vie et Downtime corrigés en une seule mise à jour par fiche", async () => {
  const kapla = { id: "K", name: "Kapla", type: "character", hasPlayerOwner: true, system: { additionalStats: structuredClone(KAPLA) } };
  kapla.system.additionalStats.dowtime.value = "Travailler";
  const monde = { downtime: DT, lifestyle: MONDE.lifestyle, chi: MONDE.chi };
  const { log } = setup(monde);
  game.actors = [kapla];
  await verifierCaracteristiques({ quiet: true });
  assert.deepEqual(log.updates, [{
    _id: "K",
    [`${P}.optionString`]: MONDE.lifestyle.optionString, [`${P}.value`]: "standard",
    [`${S}.downtime`]: { ...DT, value: "Travailler" }, [`${S}.-=dowtime`]: null
  }]);
});

test("service : pas de migration tant que le monde garde l'ancienne clé", async () => {
  const kapla = { id: "K", name: "Kapla", type: "character", hasPlayerOwner: true,
    system: { additionalStats: { dowtime: { ...DT, value: "x" }, lifestyle: { ...MONDE.lifestyle, hasMaxValue: false, value: "standard" } } } };
  const { log } = setup(MONDE);
  game.actors = [kapla];
  await verifierCaracteristiques({ quiet: true });
  assert.equal(log.updates.length, 0);
});

test("service : style de vie incompatible, la migration Downtime a lieu quand même", async () => {
  const kapla = { id: "K", name: "Kapla", type: "character", hasPlayerOwner: true, system: { additionalStats: { dowtime: { ...DT, value: "x" } } } };
  const { log } = setup({ downtime: DT, lifestyle: { dtype: "String" } });
  game.actors = [kapla];
  await verifierCaracteristiques({ quiet: true });
  assert.equal(log.warn.length, 1);
  assert.deepEqual(log.updates, [{ _id: "K", [`${S}.downtime`]: { ...DT, value: "x" }, [`${S}.-=dowtime`]: null }]);
});
