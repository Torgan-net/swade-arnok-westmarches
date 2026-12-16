import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { MACROS } from "../../scripts/registry.js";
import { DEFAULT_PRICE_FILE } from "../../scripts/constants.js";

test("main.js expose l'API et l'alias SAW ; versions, icônes et liste de prix cohérentes", async () => {
  const once = {}, mod = {}, called = [], settings = {};
  globalThis.Hooks = { once: (n, f) => (once[n] = f), callAll: (n) => called.push(n) };
  globalThis.game = {
    users: {}, user: { isGM: true },
    settings: { register: (_id, k, d) => (settings[k] = d), get: () => "" },
    modules: { get: (id) => (id === "swade-arnok-westmarches" ? mod : null) }
  };
  await import("../../scripts/main.js");
  once.init(); once.ready();
  assert.equal(globalThis.SAW, mod.api);
  assert.deepEqual(called, ["swade-arnok-westmarches.ready"]);
  assert.equal(settings.priceFile.default, DEFAULT_PRICE_FILE);
  assert.equal(settings.priceFile.scope, "world");
  const manifest = JSON.parse(readFileSync(new URL("../../module.json", import.meta.url)));
  assert.equal(manifest.version, mod.api.VERSION);
  for (const key of Object.keys(MACROS)) assert.ok(existsSync(new URL(`../../assets/icons/${key}.svg`, import.meta.url)));
  assert.ok(existsSync(new URL(`../../${DEFAULT_PRICE_FILE.replace("modules/swade-arnok-westmarches/", "")}`, import.meta.url)));
});
