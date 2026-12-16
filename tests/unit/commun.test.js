import test from "node:test";
import assert from "node:assert/strict";
import { num, fmt, money, signed, getFunds, getAdvances, rankLabel, rankIndex, esc } from "../../scripts/rules/commun.js";

test("num : virgule décimale, vide et illisible", () => {
  assert.equal(num("12,5"), 12.5);
  assert.equal(num(""), 0);
  assert.equal(num(undefined, 2), 2);
  assert.equal(num("abc", 3), 3);
  assert.equal(num(0, 5), 0);
});

test("format français de la monnaie", () => {
  assert.equal(fmt(1234.567).replace(/\s/g, " "), "1 234,57");
  assert.equal(money(2).replace(/\s/g, " "), "2 $");
  assert.equal(signed(-5), "−5");
  assert.equal(signed(5), "+5");
});

test("bourse : null si absente de la fiche", () => {
  assert.equal(getFunds({ system: { details: { currency: "12" } } }), 12);
  assert.equal(getFunds({ system: { details: {} } }), null);
});

test("progressions : mode expanded (Collection ou tableau) et legacy", () => {
  assert.equal(getAdvances({ system: { advances: { mode: "expanded", list: new Map([[1, 1], [2, 2]]) } } }), 2);
  assert.equal(getAdvances({ system: { advances: { list: [1, 2, 3] } } }), 3);
  assert.equal(getAdvances({ system: { advances: { mode: "legacy", value: 5, list: [1] } } }), 5);
  assert.equal(getAdvances({}), 0);
});

test("rangs", () => {
  assert.equal(rankLabel(3), "Novice");
  assert.equal(rankLabel(4), "Aguerri");
  assert.equal(rankLabel(16), "Légendaire");
  assert.deepEqual([0, 3, 4, 8, 12, 16, 40].map(rankIndex), [0, 0, 1, 2, 3, 4, 4]);
});

test("échappement HTML", () => {
  assert.equal(esc(`<a href="x">'&'</a>`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
});
