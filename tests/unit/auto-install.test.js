import test from "node:test";
import assert from "node:assert/strict";
import { installStubs } from "../helpers/foundry-stubs.js";
import { autoInstall } from "../../scripts/services/auto-install.js";
import { VERSION } from "../../scripts/constants.js";

function setup({ stored = "", active = true, isGM = true } = {}) {
  const log = installStubs({ isGM });
  const saved = [];
  game.users = Object.assign([], { activeGM: { isSelf: active } });
  game.settings = { get: () => stored, set: async (_id, _k, v) => saved.push(v) };
  return { log, saved };
}

test("nouvelle version : installe puis mémorise", async () => {
  const { log, saved } = setup({ stored: "0.0.1" });
  await autoInstall();
  assert.equal(log.createdMacros.length, 4);
  assert.deepEqual(saved, [VERSION]);
});

test("même version, joueur ou second MJ : rien", async () => {
  for (const o of [{ stored: VERSION }, { isGM: false, active: false }, { active: false }]) {
    const { log, saved } = setup(o);
    await autoInstall();
    assert.equal(log.createdMacros.length + saved.length, 0);
  }
});

test("échec : la version n'est pas mémorisée", async () => {
  const { saved } = setup({ stored: "0.0.1" });
  Macro.createDocuments = async () => { throw new Error("x"); };
  await assert.rejects(autoInstall());
  assert.equal(saved.length, 0);
});
