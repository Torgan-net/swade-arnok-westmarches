// ============================================================
// Temps libre (Downtime) — Terres Vestiges / Ferremont
// Reprise de macro-downtime-custom 0.11 (Arnok). Autonome : n'appelle pas l'API de Fantasy Companion.
// ============================================================
import { CURRENCY_PATH, MONNAIE, esc, num, getAdvances, rankIndex } from "../rules/commun.js";
import {
  REGLES, STYLES_DE_VIE, modStyle, fmtMod, styleParDefaut, RANGS, MAJORATION_SOCIALISER, coutSocialiser,
  ACTIVITES, ATTRIBUTS, RESULTATS, nomCompetence, deviner, deltaGuerison, gainTravail, borner,
  cleDowntime, libelleActivite
} from "../rules/temps-libre.js";

const argent = (v) => `${v} ${MONNAIE.symbole}`;
// Drapeau « world » conservé de la macro d'origine : l'entraînement en cours reste connu.
const FLAG_ENTRAINEMENT = "tlEntrainement";

// Lignes du journal : effet favorable, défavorable ou simple précision
const L = {
  plus: (t) => ({ t, k: "plus" }),
  moins: (t) => ({ t, k: "moins" }),
  info: (t) => ({ t, k: "info" })
};

/** Personnage visé : option `actor`, sinon le jeton sélectionné, sinon le personnage assigné. */
function resoudreActeur(options) {
  return options?.actor ?? canvas?.tokens?.controlled?.[0]?.actor ?? game.user.character ?? null;
}

export async function tempsLibre(options = {}) {
  const actor = resoudreActeur(options);
  if (!actor) return ui.notifications.warn("Temps libre : sélectionne un personnage (jeton ou personnage assigné).");
  if (!actor.isOwner) return ui.notifications.warn(`Temps libre : tu n'as pas les droits sur ${actor.name}.`);

  const { DialogV2 } = foundry.applications.api;
  const speaker = ChatMessage.getSpeaker({ actor });
  const fiche = () => ({
    pa: num(foundry.utils.getProperty(actor, CURRENCY_PATH)),
    conviction: num(actor.system?.details?.conviction?.value),
    fatigue: num(actor.system?.fatigue?.value),
    fatigueMax: num(actor.system?.fatigue?.max, 2),
    blessures: num(actor.system?.wounds?.value),
    blessuresMax: num(actor.system?.wounds?.max, 3)
  });

  const competences = actor.items
    .filter((i) => i.type === "skill")
    .sort((a, b) => nomCompetence(a).localeCompare(nomCompetence(b), "fr"));

  const libelleTrait = (ref) => {
    const [type, key] = String(ref).split(":");
    if (type === "skill") return actor.items.get(key) ? nomCompetence(actor.items.get(key)) : "?";
    if (type === "attr") return ATTRIBUTS.find(([k]) => k === key)?.[1] ?? key;
    return "Jet sans compétence";
  };

  const optionsTraits = () => {
    const comp = competences
      .map((s) => `<option value="skill:${s.id}">${esc(nomCompetence(s))} (d${s.system?.die?.sides ?? "?"})</option>`)
      .join("");
    const attr = ATTRIBUTS.map(([k, l]) => `<option value="attr:${k}">${l}</option>`).join("");
    return `<optgroup label="Compétences">${comp}</optgroup><optgroup label="Attributs">${attr}</optgroup>`;
  };

  const aUneArcane = () => actor.items.some((i) => i.type === "power")
    || actor.items.some((i) => i.type === "edge" && i.system?.isArcaneBackground);

  const competenceRecherche = () => competences.find((s) => s.system?.swid === "research")
    ?? competences.find((s) => /^(research|recherche)$/i.test(s.name.trim()));

  // Jet natif SWADE (Jetons, dé Joker, malus de Blessure/Fatigue conservés)
  async function lancer(ref, mods, titre) {
    const [type, key] = String(ref).split(":");
    const opts = { additionalMods: mods, flavour: titre, title: titre };
    try {
      if (type === "skill") return await actor.rollSkill(key, opts);
      if (type === "attr") return await actor.rollAttribute(key, opts);
      if (type === "unskilled" && actor.makeUnskilledAttempt) return await actor.makeUnskilledAttempt(opts);
    } catch (e) {
      console.error("SAW | Temps libre : erreur de jet", e);
    }
    return null;
  }

  // Confirmation du résultat, pour tenir compte des relances faites dans le chat
  async function confirmer(titre, roll) {
    const g = deviner(roll);
    const opts = Object.entries(RESULTATS)
      .map(([k, l]) => `<option value="${k}" ${k === g ? "selected" : ""}>${l}</option>`)
      .join("");
    const r = await DialogV2.wait({
      window: { title: `Résultat — ${titre}` },
      position: { width: 320 },
      content: `<p>Résultat retenu, après d'éventuelles relances :</p><select name="res">${opts}</select>`,
      buttons: [{ action: "ok", label: "Valider", default: true, callback: (e, b) => b.form.elements.res.value }],
      rejectClose: false
    });
    return r ?? g;
  }

  async function choisirNombre(titre, texte, max, defaut) {
    const opts = Array.from({ length: max + 1 }, (_, i) => `<option value="${i}" ${i === defaut ? "selected" : ""}>${i}</option>`).join("");
    const r = await DialogV2.wait({
      window: { title: titre },
      position: { width: 320 },
      content: `<p>${texte}</p><select name="n">${opts}</select>`,
      buttons: [{ action: "ok", label: "Valider", default: true, callback: (e, b) => Number(b.form.elements.n.value) }],
      rejectClose: false
    });
    return r ?? defaut;
  }

  async function lancerDe(formule, flavor) {
    const r = await new Roll(formule).evaluate();
    await r.toMessage({ speaker, flavor });
    return r.total;
  }

  // ---------- Modifications de fiche ----------
  async function modifierFatigue(delta, notes) {
    const f = fiche();
    const { valeur, deborde } = borner(f.fatigue, delta, f.fatigueMax);
    await actor.update({ "system.fatigue.value": valeur });
    if (deborde) notes.push("⚠ Fatigue au-delà du maximum : le personnage est Incapacité.");
  }

  async function modifierBlessures(delta, notes) {
    const f = fiche();
    const { valeur, deborde } = borner(f.blessures, delta, f.blessuresMax);
    await actor.update({ "system.wounds.value": valeur });
    if (deborde) notes.push("⚠ Blessures au-delà du maximum : le personnage est Incapacité.");
    return valeur;
  }

  const modifierArgent = (delta) => actor.update({ [CURRENCY_PATH]: fiche().pa + delta });
  const ajouterConviction = () => actor.update({ "system.details.conviction.value": fiche().conviction + 1 });

  // Guérison naturelle : Succès = −1 Blessure, Prouesse = −2, Échec critique = +1
  async function guerison(titre, mods, notes) {
    const w = fiche().blessures;
    if (w <= 0) return { res: null, lignes: [L.info("Aucune Blessure à soigner.")] };
    const roll = await lancer("attr:vigor", mods, titre);
    const res = await confirmer(titre, roll);
    const nv = await modifierBlessures(deltaGuerison(res), notes);
    const soignees = w - nv;
    let ligne;
    if (soignees > 0) ligne = L.plus(`${soignees} Blessure(s) soignée(s) (${w} → ${nv})`);
    else if (nv > w) ligne = L.moins(`+1 Blessure (${w} → ${nv})`);
    else ligne = L.info(`Aucune Blessure soignée (${w})`);
    return { res, lignes: [ligne] };
  }

  // Encaissement avec des Jetons de la prochaine aventure (on garde le meilleur résultat)
  async function encaisser(nb) {
    let meilleur = 0;
    let jetons = 0;
    while (meilleur < nb) {
      const ok = await DialogV2.confirm({
        window: { title: "Encaissement" },
        content: `<p>${nb} Blessure(s) à subir${jetons ? ` ; meilleur encaissement jusqu'ici : ${meilleur}` : ""}.</p>
                  <p>Dépenser un Jeton de la prochaine aventure pour tenter d'encaisser ?</p>`,
        rejectClose: false
      });
      if (!ok) break;
      jetons++;
      const roll = await lancer("attr:vigor", [], "Encaissement (temps libre)");
      const devine = Math.max(0, Math.min(nb, num(roll?.successes)));
      const n = await choisirNombre("Encaissement", "Blessures encaissées par ce jet (succès + prouesses) :", nb, devine);
      meilleur = Math.max(meilleur, n);
    }
    return { restantes: nb - meilleur, jetons };
  }

  // ---------- Dialogue principal ----------
  const rangDefaut = rankIndex(getAdvances(actor));
  const styleFiche = actor.system?.additionalStats?.lifestyle?.value;
  const styleDefaut = styleParDefaut(styleFiche);
  const arcane = aUneArcane();
  const fonds = fiche().pa;
  const entrainementPrecedent = actor.getFlag("world", FLAG_ENTRAINEMENT);

  const details = {
    reposer: `<label style="white-space:nowrap">Bonus de Soutien <input type="number" name="repos_soutien" value="0" min="0" max="4" style="width:4em"></label>`,
    travailler: `<select name="travail_trait">${optionsTraits()}</select>
                 <label style="white-space:nowrap"><input type="checkbox" name="travail_danger"> Activité dangereuse</label>`,
    arcanes: `<input type="text" name="arcanes_cible" placeholder="Pouvoir ou Aspect visé">`,
    infos: `<input type="text" name="infos_sujet" placeholder="Sujet de la recherche">`,
    entrainer: `<select name="entrainer_trait">${optionsTraits()}</select>
                ${entrainementPrecedent ? `<p class="hint">Remplace l'entraînement actuel : ${esc(entrainementPrecedent)}.</p>` : ""}`
  };

  const lignesActivites = ACTIVITES.map((a) => {
    const desactive = a.id === "arcanes" && !arcane;
    return `<div class="tl-act">
      <label><input type="radio" name="activite" value="${a.id}" data-act="${a.id}" ${desactive ? "disabled" : ""}>
        ${a.label}${desactive ? " <em>(aucune Arcane)</em>" : ""}</label>
      ${a.id === "socialiser" ? '<div class="tl-det" data-cout-social style="font-size:12px;"></div>' : ""}
      ${details[a.id] ? `<div class="tl-det" data-details="${a.id}" style="display:none">${details[a.id]}</div>` : ""}
    </div>`;
  }).join("");

  const contenu = `
  <style>
    .tl-act { margin: 2px 0; }
    .tl-det { margin: 2px 0 6px 1.6em; display: flex; flex-direction: column; gap: 3px; }
    .tl-form .form-group > label { white-space: nowrap; }
  </style>
  <div class="tl-form">
  <div class="form-group"><label>Rang</label>
    <select name="rang">${RANGS.map((r, i) => `<option value="${i}" ${i === rangDefaut ? "selected" : ""}>${r.label}</option>`).join("")}</select>
  </div>
  <div class="form-group"><label>Style de vie</label>
    <select name="style">${STYLES_DE_VIE.map((x, i) => `<option value="${i}" ${i === styleDefaut ? "selected" : ""}>${x} (${fmtMod(modStyle(i))})</option>`).join("")}</select>
  </div>
  ${styleFiche === undefined ? '<p class="hint">Pas de style de vie sur la fiche : Standard par défaut.</p>' : ""}
  <p>Fonds : ${argent(fonds)} (${MONNAIE.nom})</p>
  <h4>Activité</h4>
  ${lignesActivites}
  </div>`;

  const choix = await DialogV2.wait({
    window: { title: `Temps libre — ${actor.name}` },
    position: { width: 420 },
    content: contenu,
    buttons: [
      { action: "ok", label: "Lancer le temps libre", default: true, callback: (e, b) => Object.fromEntries(new FormData(b.form).entries()) },
      { action: "annuler", label: "Annuler" }
    ],
    render: (ev, arg) => {
      const root = arg instanceof HTMLElement ? arg : (arg?.element ?? arg);
      const cases = [...root.querySelectorAll("input[data-act]")];
      // Coût de Socialiser recalculé en direct ; activité interdite si les fonds ne suffisent pas
      const majCout = () => {
        const span = root.querySelector("[data-cout-social]");
        const radio = root.querySelector('input[data-act="socialiser"]');
        const r = num(root.querySelector('[name="rang"]')?.value, rangDefaut);
        const st = num(root.querySelector('[name="style"]')?.value, styleDefaut);
        const c = coutSocialiser(r, st);
        const maj = MAJORATION_SOCIALISER[st];
        const possible = c <= fonds;
        if (radio) {
          radio.disabled = !possible;
          if (!possible && radio.checked) {
            radio.checked = false;
            root.querySelectorAll("[data-details]").forEach((d) => { d.style.display = "none"; });
          }
        }
        if (span) {
          span.style.color = possible ? "" : "#b71c1c";
          span.textContent = `Coût : ${argent(c)} (${RANGS[r].label}${maj ? `, style de vie +${maj} %` : ""})`
            + (possible ? "" : ` — fonds insuffisants (${argent(fonds)})`);
        }
      };
      root.querySelector('[name="rang"]')?.addEventListener("change", majCout);
      root.querySelector('[name="style"]')?.addEventListener("change", majCout);
      majCout();
      const actualiser = () => {
        for (const c of cases) {
          const d = root.querySelector(`[data-details="${c.dataset.act}"]`);
          if (d) d.style.display = c.checked ? "" : "none";
        }
      };
      cases.forEach((c) => c.addEventListener("change", actualiser));
      actualiser();
    },
    rejectClose: false
  });

  if (!choix || typeof choix !== "object") return;

  // ---------- Préparation ----------
  const activite = ACTIVITES.find((a) => a.id === choix.activite)?.id;
  if (!activite) return ui.notifications.warn("Temps libre : choisis une activité.");
  const rangIdx = Math.max(0, Math.min(RANGS.length - 1, num(choix.rang, rangDefaut)));
  const rang = RANGS[rangIdx];
  const styleIdx = Math.max(0, Math.min(STYLES_DE_VIE.length - 1, num(choix.style, styleDefaut)));
  const style = STYLES_DE_VIE[styleIdx];
  const bonusStyle = modStyle(styleIdx);
  const modVie = () => (bonusStyle ? [{ label: `Style de vie (${style})`, value: bonusStyle }] : []);
  const modsActivite = (extra = []) => [...modVie(), ...extra];
  const modsAuto = () => (REGLES.STYLE_DE_VIE_SUR_GUERISON ? modVie() : []);

  const coutSocial = coutSocialiser(rangIdx, styleIdx);
  // Validation des dépenses : fonds relus sur la fiche, activité interdite s'ils ne suffisent pas
  if (activite === "socialiser") {
    const dispo = fiche().pa;
    if (coutSocial > dispo) {
      return ui.notifications.error(`Socialiser impossible : ${argent(coutSocial)} nécessaires, ${argent(dispo)} disponibles.`);
    }
    const ok = await DialogV2.confirm({
      window: { title: "Confirmer la dépense" },
      content: `<p>Socialiser coûte <strong>${argent(coutSocial)}</strong>.</p>
                <p>Fonds : ${argent(dispo)} → <strong>${argent(dispo - coutSocial)}</strong></p>`,
      rejectClose: false
    });
    if (!ok) return ui.notifications.info("Temps libre annulé, aucune dépense effectuée.");
  }

  const sections = []; // { titre, res, lignes[] }
  const alertes = [];
  let fatigueReportee = 0;
  let blessuresReportees = 0;
  let jetonsBonus = 0;
  let jetonsDepenses = 0;
  const depart = fiche();

  // ---------- Activité choisie ----------
  const s = { titre: ACTIVITES.find((a) => a.id === activite).label, res: null, lignes: [] };
  const l = s.lignes;
  switch (activite) {
    case "socialiser": {
      await modifierArgent(-coutSocial);
      const maj = MAJORATION_SOCIALISER[styleIdx];
      l.push(L.moins(`−${argent(coutSocial)} (${rang.label}${maj ? `, style de vie ${style} +${maj} %` : ""})`));
      l.push(L.plus("Faveur locale à Ferremont, utilisable à tout moment"));
      l.push(L.info("Son importance dépend du Rang et du statut du personnage."));
      break;
    }
    case "ressourcer": {
      await ajouterConviction();
      l.push(L.plus("+1 Conviction"));
      break;
    }
    case "reposer": {
      const soutien = num(choix.repos_soutien);
      const extra = soutien ? [{ label: "Soutien", value: soutien }] : [];
      const g = await guerison("Se reposer — guérison", modsActivite(extra), alertes);
      s.res = g.res;
      l.push(...g.lignes);
      if (soutien) l.push(L.info(`Soutien : +${soutien}`));
      if (REGLES.REPOS_SANS_BLESSURE_CONVICTION && fiche().blessures === 0) {
        await ajouterConviction();
        l.push(L.plus("+1 Conviction (repos sans Blessure)"));
      }
      jetonsBonus += 1;
      l.push(L.plus("+1 Jeton pour la prochaine aventure"));
      break;
    }
    case "travailler": {
      const ref = choix.travail_trait;
      const danger = Boolean(choix.travail_danger);
      const titre = `Travailler (${libelleTrait(ref)})`;
      const roll = await lancer(ref, modsActivite(), titre);
      const res = await confirmer(titre, roll);
      s.res = res;
      s.titre = `Travailler — ${libelleTrait(ref)}`;
      if (res === "succes" || res === "prouesse") {
        const { montant, double } = gainTravail(rangIdx, res);
        await modifierArgent(montant);
        l.push(L.plus(`+${argent(montant)}${double ? " (doublé par la Prouesse)" : ""}`));
      } else if (res === "echec") {
        l.push(L.moins("Aucun gain"));
        l.push(L.info("Le personnage s'embarrasse d'une manière ou d'une autre."));
      } else {
        l.push(L.moins("Aucun gain"));
        await modifierFatigue(1, alertes);
        l.push(L.moins("+1 Fatigue (surmenage)"));
        if (danger) {
          const b = await lancerDe("1d4", "Travailler — Blessures (activité dangereuse)");
          await modifierBlessures(b, alertes);
          l.push(L.moins(`+${b} Blessure(s)`));
        }
      }
      if (danger) l.push(L.info("Activité dangereuse."));
      break;
    }
    case "arcanes": {
      const cible = (choix.arcanes_cible || "").trim() || "un Pouvoir ou un Aspect de son Arcane";
      l.push(L.plus(`${esc(cible)} disponible pendant une rencontre`));
      if (REGLES.ARCANES_MALUS_LANCEMENT) l.push(L.info(`Lancé avec un malus de ${REGLES.ARCANES_MALUS_LANCEMENT}.`));
      l.push(L.info("Seulement si le personnage en remplit les prérequis."));
      break;
    }
    case "infos": {
      const sujet = (choix.infos_sujet || "").trim() || "sujet non précisé";
      const comp = competenceRecherche();
      const ref = comp ? `skill:${comp.id}` : "unskilled:";
      const titre = "Recherche — Informations";
      const roll = await lancer(ref, modsActivite(), titre);
      const res = await confirmer(titre, roll);
      s.res = res;
      l.push(L.info(`Sujet : ${esc(sujet)}${comp ? "" : " — jet sans compétence"}.`));
      if (res === "prouesse") l.push(L.plus("Information trouvée sans trop de peine"));
      if (res === "succes") {
        l.push(L.plus("Information trouvée"));
        l.push(L.moins("+1 Fatigue (recherche éprouvante)"));
        fatigueReportee++;
      }
      if (res === "echec") {
        l.push(L.moins("Information non trouvée"));
        l.push(L.moins("+1 Fatigue (recherche éprouvante)"));
        fatigueReportee++;
      }
      if (res === "critique") {
        const b = await lancerDe("1d4", "Recherche — catastrophe (Blessures)");
        const { restantes, jetons } = await encaisser(b);
        jetonsDepenses += jetons;
        blessuresReportees += restantes;
        l.push(L.moins("Information non trouvée"));
        l.push(L.moins(`Catastrophe : ${b} Blessure(s)`));
        if (jetons) {
          l.push(L.plus(`${b - restantes} Blessure(s) encaissée(s)`));
          l.push(L.moins(`−${jetons} Jeton(s) pour la prochaine aventure`));
        }
        if (restantes) l.push(L.info(`${restantes} Blessure(s) non soignée(s) au départ de la prochaine aventure.`));
      } else {
        const d = await lancerDe("1d10", "Recherche — trouvaille fortuite ?");
        if (d >= 9) l.push(L.plus(`d10 = ${d} : information cryptique sans rapport avec la recherche (au MJ)`));
        else l.push(L.info(`d10 = ${d} : pas de trouvaille fortuite.`));
      }
      break;
    }
    case "entrainer": {
      const label = libelleTrait(choix.entrainer_trait);
      await actor.setFlag("world", FLAG_ENTRAINEMENT, label);
      s.titre = `S'entraîner — ${esc(label)}`;
      l.push(L.plus(`Relance gratuite en ${esc(label)}`));
      l.push(L.info("Pendant une rencontre au choix ; se cumule avec les autres relances."));
      if (entrainementPrecedent && entrainementPrecedent !== label) l.push(L.moins(`Perd l'entraînement en ${esc(entrainementPrecedent)}`));
      break;
    }
  }
  sections.push(s);

  // ---------- Activité automatique ----------
  if (REGLES.REPOS_JET_EN_PLUS || activite !== "reposer") {
    const g = await guerison("Guérison naturelle", modsAuto(), alertes);
    sections.push({ titre: "Guérison naturelle", res: g.res, lignes: g.lignes });
  }

  // ---------- Effets reportés ----------
  if (REGLES.APPLIQUER_REPORTS_SUR_FICHE) {
    if (fatigueReportee) await modifierFatigue(fatigueReportee, alertes);
    if (blessuresReportees) await modifierBlessures(blessuresReportees, alertes);
  }

  // ---------- Caractéristique additionnelle « Downtime » ----------
  // Libellé de l'activité, seulement si la fiche porte le champ (clé « downtime », sinon l'ancienne « dowtime »).
  const cleDT = cleDowntime(actor.system?.additionalStats);
  if (cleDT) await actor.update({ [`system.additionalStats.${cleDT}.value`]: libelleActivite(activite) });

  // ---------- Bilan ----------
  const fin = fiche();
  const signe = (v) => (v > 0 ? `+${v}` : `−${Math.abs(v)}`);
  const bilan = []; // { t, bon }
  if (fin.pa !== depart.pa) bilan.push({ t: `${signe(fin.pa - depart.pa)} ${MONNAIE.symbole}`, bon: fin.pa > depart.pa });
  if (fin.conviction !== depart.conviction) bilan.push({ t: `${signe(fin.conviction - depart.conviction)} Conviction`, bon: fin.conviction > depart.conviction });
  if (fin.blessures !== depart.blessures) bilan.push({ t: `${signe(fin.blessures - depart.blessures)} Blessure(s)`, bon: fin.blessures < depart.blessures });
  if (fin.fatigue !== depart.fatigue) bilan.push({ t: `${signe(fin.fatigue - depart.fatigue)} Fatigue`, bon: fin.fatigue < depart.fatigue });
  const jetonsNet = jetonsBonus - jetonsDepenses;
  if (jetonsNet) bilan.push({ t: `${signe(jetonsNet)} Jeton(s) à la prochaine aventure`, bon: jetonsNet > 0 });

  await ChatMessage.create({ speaker, content: resumeHtml({ actor, style, bonusStyle, bilan, fin, sections, alertes }) });
}

// ---------- Résumé au chat ----------
const COUL = { prouesse: "#1b5e20", succes: "#2e7d32", echec: "#c25e00", critique: "#b71c1c" };
const VERT = "#1b5e20";
const ROUGE = "#b71c1c";
const NEUTRE = "#7a1f1f";

function resumeHtml({ actor, style, bonusStyle, bilan, fin, sections, alertes }) {
  const badge = (res) => (res
    ? `<span style="float:right;margin-left:6px;background:${COUL[res]};color:#fff;border-radius:3px;padding:0 6px;font-size:11px;line-height:16px;font-weight:bold;text-transform:uppercase;">${RESULTATS[res]}</span>`
    : "");
  const ligneHtml = ({ t, k }) => {
    if (k === "plus") return `<div style="color:${VERT};font-weight:bold;">▲ ${t}</div>`;
    if (k === "moins") return `<div style="color:${ROUGE};font-weight:bold;">▼ ${t}</div>`;
    return `<div style="color:#555;font-size:12px;font-style:italic;">${t}</div>`;
  };
  const bloc = (s) => `
    <div style="margin:5px 0;padding:4px 6px;border:1px solid rgba(0,0,0,0.15);border-left:4px solid ${COUL[s.res] ?? NEUTRE};border-radius:3px;background:rgba(0,0,0,0.04);">
      <div style="overflow:hidden;font-weight:bold;margin-bottom:2px;">${badge(s.res)}${s.titre}</div>
      ${s.lignes.map(ligneHtml).join("")}
    </div>`;
  const pastille = ({ t, bon }) => `<span style="display:inline-block;margin:2px 3px 0 0;padding:1px 7px;border-radius:10px;background:${bon ? VERT : ROUGE};color:#fff;font-size:12px;font-weight:bold;">${t}</span>`;

  let html = `<div style="border-bottom:2px solid ${NEUTRE};margin-bottom:4px;">
      <div style="font-size:15px;font-weight:bold;">Temps libre — ${esc(actor.name)}</div>
      <div style="font-size:12px;color:#555;">Style de vie ${style} (${fmtMod(bonusStyle)})</div>
    </div>`;
  html += `<div style="margin:4px 0 6px;">
      <div style="font-size:12px;font-weight:bold;color:#555;text-transform:uppercase;">Bilan</div>
      ${bilan.length ? bilan.map(pastille).join("") : '<span style="font-size:12px;color:#555;">Aucun changement sur la fiche.</span>'}
      <div style="font-size:12px;color:#555;margin-top:3px;">État : Blessures ${fin.blessures}/${fin.blessuresMax} · Fatigue ${fin.fatigue}/${fin.fatigueMax} · ${argent(fin.pa)}</div>
    </div>`;
  html += sections.map(bloc).join("");
  if (alertes.length) {
    html += `<div style="margin:5px 0;padding:4px 6px;border:1px solid ${ROUGE};border-radius:3px;background:rgba(183,28,28,0.08);color:${ROUGE};font-weight:bold;">
      ${alertes.map((a) => `<div>${a}</div>`).join("")}
    </div>`;
  }
  return html;
}
