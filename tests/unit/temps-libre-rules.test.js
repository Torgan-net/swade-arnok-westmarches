import test from "node:test";
import assert from "node:assert/strict";
import {
  coutSocialiser, modStyle, fmtMod, styleParDefaut, IDX_STANDARD, nomCompetence, deviner, deltaGuerison, gainTravail, borner, REGLES,
  cleDowntime, libelleActivite
} from "../../scripts/rules/temps-libre.js";

test("modificateur de style de vie : Standard 0, plafonné à +4", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(modStyle), [-2, -1, 0, 1, 2, 3, 4]);
  assert.equal(fmtMod(-2), "−2");
  assert.equal(fmtMod(0), "0");
});

test("style de vie lu sur la fiche, Standard par défaut", () => {
  assert.equal(styleParDefaut(" aisée "), 4);
  assert.equal(styleParDefaut(undefined), IDX_STANDARD);
  assert.equal(styleParDefaut("Royal"), IDX_STANDARD);
});

test("coût de Socialiser : rang × majoration du style de vie, arrondi à 5", () => {
  assert.equal(coutSocialiser(0, IDX_STANDARD), 50);
  assert.equal(coutSocialiser(0, 0), 75);       // À la rue +50 %
  assert.equal(coutSocialiser(0, 3), 55);       // Confortable +10 %
  assert.equal(coutSocialiser(4, 6), 2560);     // Légendaire, Super luxueux +220 %
});

test("nom de Compétence en VF, spécialité conservée", () => {
  assert.equal(nomCompetence({ name: "Notice" }), "Perception");
  assert.equal(nomCompetence({ name: "Language (Elfique)" }), "Langue (Elfique)");
  assert.equal(nomCompetence({ name: "Truc", system: { swid: "common-knowledge" } }), "Culture générale");
  assert.equal(nomCompetence({ name: "Forge" }), "Forge");
});

test("résultat deviné d'après le jet", () => {
  assert.equal(deviner(null), "echec");
  assert.equal(deviner({ isCritfail: true, successes: 1 }), "critique");
  assert.equal(deviner({ successes: 3 }), "prouesse");
  assert.equal(deviner({ successes: 1 }), "succes");
  assert.equal(deviner({ successes: 0 }), "echec");
  assert.equal(deviner({ total: 8 }), "prouesse");
  assert.equal(deviner({ total: 5 }), "succes");
});

test("guérison et travail", () => {
  assert.deepEqual(["prouesse", "succes", "echec", "critique"].map(deltaGuerison), [-2, -1, 0, 1]);
  assert.deepEqual(gainTravail(1, "succes"), { montant: 200, double: false });
  assert.deepEqual(gainTravail(1, "prouesse"), { montant: 400, double: true });
  assert.deepEqual(gainTravail(1, "prouesse", { ...REGLES, TRAVAIL_PROUESSE_DOUBLE: false }), { montant: 200, double: false });
  assert.deepEqual(gainTravail(1, "echec"), { montant: 0, double: false });
});

test("borner : dépassement signalé (Incapacité)", () => {
  assert.deepEqual(borner(2, 1, 3), { valeur: 3, deborde: false });
  assert.deepEqual(borner(3, 2, 3), { valeur: 3, deborde: true });
  assert.deepEqual(borner(1, -2, 3), { valeur: 0, deborde: false });
});

test("caractéristique Downtime : « downtime » (clé renommée), sinon l'ancienne « dowtime », sinon rien", () => {
  assert.equal(cleDowntime({ dowtime: { value: "" }, downtime: { value: "" } }), "downtime");
  assert.equal(cleDowntime({ dowtime: { value: "" }, lifestyle: {} }), "dowtime");
  assert.equal(cleDowntime({ downtime: { value: "" } }), "downtime");
  assert.equal(cleDowntime({ lifestyle: {} }), null);
  assert.equal(cleDowntime(undefined), null);
});

test("libellé de l'activité écrit dans Downtime", () => {
  assert.equal(libelleActivite("travailler"), "Travailler");
  assert.equal(libelleActivite("entrainer"), "S'entraîner");
  assert.equal(libelleActivite("inconnue"), "");
});
