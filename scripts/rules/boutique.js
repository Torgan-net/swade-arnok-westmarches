/**
 * Boutique de Ferremont : lecture de la liste de prix, rangs requis, filtres et tris.
 * Règles pures, sans Foundry. Reprise de macro-marketplace 1.0.2.
 */
import { rankLabel } from "./commun.js";

export const MAX_QTY = 99;

export const CATEGORIES = [
  { id: "equipement", label: "Équipement", icon: "fa-solid fa-toolbox" },
  { id: "animaux", label: "Animaux", icon: "fa-solid fa-horse" },
  { id: "armes-armures", label: "Armes & armures", icon: "fa-solid fa-shield-halved" }
];

/** « 5 000,00 » → 5000 ; NaN si illisible. */
export function parseNumber(raw) {
  const s = String(raw ?? "").replace(/[\s  ]/g, "").replace(",", ".");
  if (s === "") return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

/** Clé de comparaison : sans accents, minuscules. */
export const normKey = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Découpe « Hache (1 main, Dg d6) » en { main: "Hache", detail: "1 main, Dg d6" }. */
export function splitName(name) {
  const m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(name);
  return m && m[1] ? { main: m[1], detail: m[2] } : { main: name, detail: "" };
}

/** Niveau requis : 1 = accessible à tous ; N > 1 = N progressions minimum (4 = Aguerri, 8 = Vétéran…). */
export const requiredAdvances = (level) => (Number(level) <= 1 ? 0 : Number(level));

export const levelLabel = (level) => {
  const req = requiredAdvances(level);
  return req === 0 ? "Novice" : `${req} progressions (${rankLabel(req)})`;
};

export const isLocked = (item, advances, ignoreRank = false) => !ignoreRank && advances < requiredAdvances(item.level);

/**
 * Lit la liste de prix CSV (séparateur ; tabulation ou virgule, deviné sur l'en-tête).
 * Lignes vides et commentaires (#) ignorés ; doublons ignorés.
 * @returns {{ items: object[], errors: string[] }}
 */
export function parseCSV(text) {
  const lines = String(text ?? "").replace(/^﻿/, "").split(/\r?\n/)
    .filter((l) => l.trim() && !l.trim().startsWith("#"));
  if (lines.length < 2) return { items: [], errors: [] };

  const header = lines[0];
  const delim = [";", "\t", ","]
    .map((d) => [d, header.split(d).length])
    .sort((a, b) => b[1] - a[1])[0][0];

  const split = (line) => {
    const out = []; let cur = ""; let q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) {
        if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += c;
      } else if (c === '"' && cur.trim() === "") { q = true; cur = ""; }
      else if (c === delim) { out.push(cur); cur = ""; }
      else cur += c;
    }
    out.push(cur);
    return out.map((s) => s.trim());
  };

  const cols = split(header).map(normKey);
  const idx = (names, fallback) => {
    const i = cols.findIndex((c) => names.includes(c));
    return i >= 0 ? i : fallback;
  };
  const iCat = idx(["categorie", "category"], 0);
  const iGrp = idx(["groupe", "group", "sous-categorie"], 1);
  const iName = idx(["nom", "name", "item name", "article"], 2);
  const iPrice = idx(["prix", "price", "silver coin", "cout"], 3);
  const iLvl = idx(["niveau", "level", "level req", "rang"], 4);

  const knownCats = new Set(CATEGORIES.map((c) => c.id));
  const items = []; const seen = new Set(); const errors = [];

  lines.slice(1).forEach((line, n) => {
    const f = split(line);
    const category = normKey(f[iCat]);
    const name = f[iName];
    const price = parseNumber(f[iPrice]);
    const level = Math.max(1, Math.trunc(parseNumber(f[iLvl])) || 1);
    if (!name || !knownCats.has(category) || !Number.isFinite(price)) {
      errors.push(`ligne ${n + 2} : « ${line} »`);
      return;
    }
    const id = `${category}|${name}`;
    if (seen.has(id)) return; // doublon (ex. « Sac de couchage ») ignoré
    seen.add(id);
    items.push({ id, category, group: f[iGrp] || "", name, price, level, order: items.length });
  });

  return { items, errors };
}

export function matches(item, search) {
  if (!search) return true;
  const q = normKey(search);
  return normKey(item.name).includes(q) || normKey(item.group).includes(q);
}

/**
 * Articles d'une catégorie, filtrés et triés. Les groupes (Armures, Boucliers…) gardent
 * leur ordre d'apparition dans le CSV ; le tri s'applique à l'intérieur de chaque groupe.
 */
export function visibleItems(catalog, { category, search = "", sort = "list", hideLocked = false, advances = 0, ignoreRank = false }) {
  let items = catalog.filter((i) => i.category === category && matches(i, search));
  if (hideLocked) items = items.filter((i) => !isLocked(i, advances, ignoreRank));
  const cmp = {
    list: (a, b) => a.order - b.order,
    name: (a, b) => a.name.localeCompare(b.name, "fr"),
    asc: (a, b) => a.price - b.price || a.name.localeCompare(b.name, "fr"),
    desc: (a, b) => b.price - a.price || a.name.localeCompare(b.name, "fr")
  }[sort] ?? ((a, b) => a.order - b.order);
  const groupOrder = new Map();
  for (const i of catalog) if (!groupOrder.has(i.group)) groupOrder.set(i.group, groupOrder.size);
  return items.sort((a, b) => (groupOrder.get(a.group) - groupOrder.get(b.group)) || cmp(a, b));
}

/** Quantité ramenée entre 0 et MAX_QTY. */
export const clampQty = (qty) => Math.max(0, Math.min(MAX_QTY, Math.trunc(Number(qty)) || 0));
