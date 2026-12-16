import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const m = JSON.parse(readFileSync(new URL("../../module.json", import.meta.url), "utf8"));
const REPO = "https://github.com/Torgan-net/swade-arnok-westmarches";

test("manifeste : liens de mise à jour Foundry cohérents avec la version", () => {
  assert.equal(m.id, "swade-arnok-westmarches");
  assert.equal(m.url, REPO);
  assert.equal(m.bugs, `${REPO}/issues`);
  assert.equal(m.manifest, `${REPO}/releases/latest/download/module.json`);
  assert.equal(m.download, `${REPO}/releases/download/v${m.version}/module.zip`);
});

test("l'archive de release embarque la liste de prix", () => {
  const wf = readFileSync(new URL("../../.github/workflows/release.yml", import.meta.url), "utf8");
  assert.match(wf, /zip -r module\.zip module\.json scripts assets data /);
});
