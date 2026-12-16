import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  parseCSV, parseNumber, splitName, requiredAdvances, levelLabel, isLocked, visibleItems, clampQty, normKey
} from "../../scripts/rules/boutique.js";

test("parseNumber : espaces, virgule, insécables", () => {
  assert.equal(parseNumber("5 000,00"), 5000);
  assert.equal(parseNumber("1 250,5"), 1250.5);
  assert.ok(Number.isNaN(parseNumber("")));
  assert.ok(Number.isNaN(parseNumber("gratuit")));
});

test("splitName et normKey", () => {
  assert.deepEqual(splitName("Hache (1 main, Dg d6)"), { main: "Hache", detail: "1 main, Dg d6" });
  assert.deepEqual(splitName("Corde"), { main: "Corde", detail: "" });
  assert.equal(normKey(" Équipement "), "equipement");
});

test("niveau requis et verrouillage", () => {
  assert.equal(requiredAdvances(1), 0);
  assert.equal(requiredAdvances(4), 4);
  assert.equal(levelLabel(1), "Novice");
  assert.equal(levelLabel(8), "8 progressions (Vétéran)");
  assert.equal(isLocked({ level: 4 }, 3), true);
  assert.equal(isLocked({ level: 4 }, 4), false);
  assert.equal(isLocked({ level: 4 }, 0, true), false);
});

test("parseCSV : commentaires, BOM, guillemets, doublons, lignes fautives", () => {
  const csv = "﻿# commentaire\ncategorie;groupe;nom;prix;niveau\n"
    + "equipement;;\"Corde; 10 m\";2,5;1\n"
    + "equipement;;\"Corde; 10 m\";3;1\n"
    + "inconnue;;Truc;1;1\n"
    + "armes-armures;Armures;Cotte;300;4\n"
    + "animaux;;Cheval;;1\n";
  const { items, errors } = parseCSV(csv);
  assert.deepEqual(items.map((i) => [i.name, i.price, i.level, i.group]), [["Corde; 10 m", 2.5, 1, ""], ["Cotte", 300, 4, "Armures"]]);
  assert.equal(errors.length, 2);
});

test("parseCSV : la liste de prix livrée se lit sans erreur", () => {
  const { items, errors } = parseCSV(readFileSync(new URL("../../data/ferremont-prix.csv", import.meta.url), "utf8"));
  assert.deepEqual(errors, []);
  assert.ok(items.length > 90);
  assert.deepEqual([...new Set(items.map((i) => i.category))].sort(), ["animaux", "armes-armures", "equipement"]);
});

test("visibleItems : recherche sans accents, tri dans l'ordre des groupes, masquage", () => {
  const cat = [
    { id: "a", category: "armes-armures", group: "Armures", name: "Écu", price: 50, level: 1, order: 0 },
    { id: "b", category: "armes-armures", group: "Armes", name: "Épée", price: 20, level: 8, order: 1 },
    { id: "c", category: "armes-armures", group: "Armures", name: "Cotte", price: 300, level: 1, order: 2 },
    { id: "d", category: "equipement", group: "", name: "Corde", price: 1, level: 1, order: 3 }
  ];
  const ids = (o) => visibleItems(cat, { category: "armes-armures", ...o }).map((i) => i.id);
  assert.deepEqual(ids({}), ["a", "c", "b"]);
  assert.deepEqual(ids({ sort: "desc" }), ["c", "a", "b"]);
  assert.deepEqual(ids({ search: "epee" }), ["b"]);
  assert.deepEqual(ids({ search: "armures" }), ["a", "c"]);
  assert.deepEqual(ids({ hideLocked: true, advances: 0 }), ["a", "c"]);
  assert.deepEqual(ids({ hideLocked: true, advances: 8 }), ["a", "c", "b"]);
});

test("quantité bornée", () => {
  assert.deepEqual([-2, 0, 3.7, 150, "x"].map(clampQty), [0, 0, 3, 99, 0]);
});
