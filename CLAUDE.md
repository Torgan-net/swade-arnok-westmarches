# CLAUDE.md — SWADE Arnok's West Marches (SAW)

Module Foundry VTT **v14** pour le système **SWADE 6.x**, qui réunit les macros de la campagne **West Marches de Ferremont**. Module frère de `swade-arnoks-macros` (SAM, macros hors univers), construit sur le même modèle. Usage personnel d'Arnok (Torgan.net).

- Identifiant : `swade-arnok-westmarches` · titre : SWADE Arnok's West Marches · alias global : `SAW`.
- Dépôt : `Torgan-net/swade-arnok-westmarches` (public). Release v0.1.0 publiée le 16/12/2026 ; manifeste : `https://github.com/Torgan-net/swade-arnok-westmarches/releases/latest/download/module.json`. Push : `git config http.sslBackend schannel` si OpenSSL refuse le certificat (constaté le 16/12/2026).
- Version courante : voir `module.json`.
- **Langue de travail : français, vouvoiement.** Terminologie VF officielle de SWADE.

## Comment les macros sont appelées

```js
game.modules.get("swade-arnok-westmarches")?.api.run("<clé>");
```

`api.run(clé, options)`, `api.list()`, `api.installer()`. Au hook `ready`, seul le MJ actif lance `autoInstall()` (dossier « SWADE Arnok's West Marches », icône `assets/icons/<clé>.svg`, réglage monde `installedVersion`). Les macros `gm: false` reçoivent `ownership: { default: 2 }`.

## Les 4 macros (`scripts/registry.js`)

| Clé | Nom affiché | MJ seul | Origine (`origine/`) |
|---|---|---|---|
| `boutique` | Boutique de Ferremont | non | macro-marketplace 1.0.2 |
| `temps-libre` | Temps libre | non | macro-downtime-custom 0.11 |
| `butin` | Butin d'expédition | oui | macro-reward 1.1.0 |
| `cout-de-la-vie` | Coût de la vie à Ferremont | non | macro-cout-de-la-vie (sans numéro de version) |

`origine/` garde les macros autonomes d'origine pour référence ; ce dossier n'est pas livré dans le zip.

## Architecture

Identique à SAM : JavaScript natif, modules ES, aucun build ni dépendance npm.
- `scripts/rules/` : règles pures (aucune référence à `game`, `foundry`, `ui`…). `commun.js` (bourse, monnaie, progressions, rangs), `boutique.js`, `temps-libre.js`, `butin.js`, `cout-de-la-vie.js` (réutilise `STYLES_DE_VIE` du temps libre).
- `scripts/services/` : accès Foundry. La classe ApplicationV2 de la boutique est construite au premier appel (`shopClass()`), pour que les tests Node puissent importer le fichier.
- `data/ferremont-prix.csv` : liste de prix livrée ; le réglage monde `priceFile` (sélecteur de fichier) permet d'en désigner une autre.
- Données conservées des macros d'origine, **à ne pas renommer** sans migration : drapeaux `world.tlEntrainement` (acteur) et `world.ferremontPurchase` (message), clés `localStorage` `ferremont-shop.<monde>.<uuid>`.
- Bourse : `system.details.currency` ; monnaie « Silver Coin ($) ».
- Caractéristiques additionnelles SWADE (vérifié par dump le 16/12/2026) : `game.settings.get("swade", "settingFields").actor.lifestyle = { label: "Style de vie", dtype: "Selection", optionString: "à la rue;pauvre;standard;confortable;aisée;luxueux;super luxueux" }`. Fiche (dump de Kapla Mézuil, 16/12/2026) : `system.additionalStats.lifestyle = { label, dtype, hasMaxValue, optionString, value: "Standard" }` : **chaque fiche garde sa propre copie de la définition** (celle de Kapla n'avait pas « confortable ») et la valeur est le texte de l'option. `examinerActeur` aligne les fiches des PJ (après confirmation). Non vérifié en jeu : ajout du champ complet sur une fiche qui ne l'a pas. `rules/caracteristiques.js` + `services/caracteristiques.js` ; contrôle au `ready` par le MJ actif, `SAW.verifier()`. Le monde contient aussi `downtime` (String, renommé depuis `dowtime` le 16/12/2026) : le temps libre y écrit le libellé de l'activité (`cleDowntime` : `downtime` d'abord, puis `dowtime` pour les fiches pas encore à jour). `migrerDowntime` reporte `dowtime` vers `downtime` sur les fiches des PJ et supprime l'ancienne clé par `system.additionalStats.-=dowtime` (**syntaxe de suppression non vérifiée en v14** : regarder la console et la fiche après la première migration) ; `chi` n'est pas utilisé.

## Conventions

Celles de SAM (voir `../swade-arnoks-macros/CLAUDE.md`) : `swid` d'abord, ne jamais deviner un chemin de données SWADE, DialogV2/ApplicationV2 uniquement, pipelines natifs SWADE pour les jets, libellés sans retour à la ligne, titres de section en gris `#666666` italique.

## Workflow

- Le test d'abord ; `npm test` puis `npm run check`.
- Chaque livraison : version **partout** (`module.json`, `scripts/constants.js`, en-tête de `API.md`), entrée de `CHANGELOG.md`. `tests/unit/manifest.test.js` vérifie que `download` suit la version.
- Publication : tag `v*` → `.github/workflows/release.yml` (zip de `module.json scripts assets data API.md CHANGELOG.md`).
- Dire clairement ce qui n'a pas été essayé dans Foundry.

## État (au 16/12/2026)

- 0.1.0 : portage des 4 macros + vérification des caractéristiques additionnelles (monde et fiches des PJ, migration `dowtime` → `downtime`), 69 tests Node. **Rien n'a encore été essayé dans Foundry.**
- À essayer en jeu : ouverture de la boutique par un joueur (lecture du CSV dans `modules/…`, débit de sa propre bourse), réglage `priceFile` avec le sélecteur de fichier, temps libre lancé par un joueur, butin, coût de la vie (mise à jour de `system.additionalStats.lifestyle.value`).
