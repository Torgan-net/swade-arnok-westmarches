# SWADE Arnok's West Marches

Les macros de la campagne **West Marches de Ferremont** pour **SWADE** sous Foundry VTT v14, réunies dans un seul module et tenues à jour au même endroit : boutique, temps libre, butin d'expédition et coût de la vie.

Module frère de [SWADE Arnok's Macros](https://github.com/Torgan-net/swade-arnoks-macros), qui regroupe les macros SWADE hors campagne. Les deux modules s'installent et fonctionnent indépendamment.

## Installation

1. Dans Foundry : **Modules complémentaires → Installer un module**.
2. Coller l'adresse du manifeste :
   `https://github.com/Torgan-net/swade-arnok-westmarches/releases/latest/download/module.json`
3. Activer **SWADE Arnok's West Marches** dans le monde.

**Prérequis** : Foundry VTT v14, système SWADE 6.0 ou plus récent. Aucun autre module n'est nécessaire.

## Mise en place (MJ)

Au premier lancement du monde après l'activation, le module :

1. **crée les macros** dans un dossier **« SWADE Arnok's West Marches »** du répertoire des macros, chacune avec son icône ;
2. **vérifie les caractéristiques additionnelles** SWADE dont il a besoin (voir [plus bas](#caractéristiques-additionnelles)). Si quelque chose manque ou doit être corrigé, une fenêtre liste les changements et attend votre accord.

Ensuite :

- faites glisser les macros dans votre barre de macros ;
- la boutique, le temps libre et le coût de la vie sont visibles des joueurs (droit Observateur) : ils peuvent les placer dans leur propre barre ;
- après chaque mise à jour du module, les macros sont recréées ou mises à jour automatiquement. Chacune tient en une ligne : tout le code reste dans le module.

Commandes utiles dans la console (F12), pour le MJ :

| Commande | Effet |
|---|---|
| `SAW.installer()` | Recrée les macros (par exemple après en avoir supprimé une) |
| `SAW.verifier()` | Relance la vérification des caractéristiques additionnelles |

## Les macros

| Macro | Pour qui | En bref |
|---|---|---|
| [Boutique de Ferremont](#boutique-de-ferremont) | MJ, joueurs | Achats sur la liste de prix, débités de la bourse |
| [Temps libre](#temps-libre) | MJ, joueurs | Une activité de temps libre entre deux expéditions |
| [Coût de la vie à Ferremont](#coût-de-la-vie-à-ferremont) | MJ, joueurs | Débite une semaine de vie selon le style de vie |
| [Butin d'expédition](#butin-dexpédition) | MJ | Répartit l'argent gagné entre les participants |

La monnaie de la campagne est le **Silver Coin ($)**. Toutes les macros lisent et écrivent la même bourse : le champ monnaie de la fiche SWADE.

### Boutique de Ferremont

Une boutique complète pour équiper les personnages entre deux expéditions.

- **Acheteur** : le jeton sélectionné, sinon le personnage assigné. Un joueur ne voit que ses propres personnages ; le MJ peut choisir n'importe quel PJ d'un joueur dans la liste déroulante.
- **Catalogue** en trois onglets : Équipement, Animaux, Armes & armures. Recherche (sans tenir compte des accents), tri par ordre de la liste, nom ou prix, et case « Masquer l'inaccessible ».
- **Rang requis** : certains articles demandent un nombre minimum de progressions. Ils apparaissent grisés avec un cadenas et le rang requis. Le MJ peut cocher « Ignorer le rang ».
- **Panier** : bouton +, double-clic sur un article, ou Entrée dans la recherche pour ajouter le premier résultat. Le panier est conservé **par personnage** dans le navigateur : on peut fermer la boutique et revenir plus tard.
- **Paiement** : le total, ce qui reste dans la bourse et les blocages éventuels (fonds insuffisants, article au-dessus du rang) s'affichent en direct. Au paiement, la bourse est relue sur la fiche, débitée, et un récapitulatif est posté dans le chat.

**Rien n'est ajouté à l'inventaire** : le joueur (ou le MJ) ajoute lui-même les objets achetés sur la fiche.

#### Liste de prix

Le module livre la liste de Ferremont (`data/ferremont-prix.csv`). Pour en utiliser une autre, déposez votre fichier dans les données de Foundry, puis choisissez-le dans **Paramètres → Configurer les paramètres → SWADE Arnok's West Marches → Liste de prix de la boutique**.

Format : un fichier texte CSV, séparateur point-virgule ; les lignes qui commencent par `#` sont ignorées.

```csv
categorie;groupe;nom;prix;niveau
equipement;;Corde (10 m);10.00;1
armes-armures;Armures;Cotte de mailles;300.00;4
```

| Colonne | Contenu |
|---|---|
| `categorie` | `equipement`, `animaux` ou `armes-armures` |
| `groupe` | sous-titre d'affichage dans l'onglet (facultatif) |
| `nom` | un détail entre parenthèses en fin de nom s'affiche en petit sous le nom : `Hache (1 main, Dg d6)` |
| `prix` | en $, point ou virgule décimale, espaces tolérés (`5 000,00`) |
| `niveau` | progressions requises : 1 = Novice, 4 = Aguerri, 8 = Vétéran, 12 = Héroïque, 16 = Légendaire |

Une ligne mal formée (catégorie inconnue, prix manquant) est ignorée et signalée dans la console (F12). Les doublons sont ignorés.

### Temps libre

Une activité de temps libre entre deux expéditions, avec les jets et la mise à jour de la fiche.

1. Sélectionnez le jeton du personnage (ou utilisez votre personnage assigné).
2. Vérifiez le **rang** (calculé d'après les progressions) et le **style de vie** (lu sur la fiche).
3. Choisissez **une activité** et ses précisions, puis lancez.

Les jets passent par SWADE : Jetons, dé Joker et malus de Blessure ou de Fatigue sont conservés. Après d'éventuelles relances dans le chat, une petite fenêtre vous demande le **résultat retenu**.

| Activité | Jet | Effet |
|---|---|---|
| Socialiser | — | Paie le coût (voir ci-dessous) ; gagne une faveur locale à Ferremont, dont l'importance dépend du rang et du statut |
| Se ressourcer | — | +1 Conviction |
| Se reposer | Vigueur (+ Soutien, jusqu'à +4) | Guérison : Succès −1 Blessure, Prouesse −2, Échec critique +1 ; +1 Jeton pour la prochaine aventure |
| Travailler | Compétence ou attribut au choix | Succès : gain selon le rang ; Prouesse : gain doublé ; Échec : aucun gain ; Échec critique : +1 Fatigue, et 1d4 Blessures si l'activité est dangereuse |
| Recherche — Arcanes | — | Un Pouvoir ou un Aspect visé est disponible pendant une rencontre, lancé à −2, si les prérequis sont remplis. Réservé aux personnages qui ont une Arcane |
| Recherche — Informations | Recherche (sinon jet sans compétence) | Prouesse : information trouvée ; Succès : trouvée, +1 Fatigue ; Échec : non trouvée, +1 Fatigue ; Échec critique : 1d4 Blessures (encaissement possible en dépensant des Jetons de la prochaine aventure). Hors échec critique, un d10 de 9 ou 10 donne une information cryptique sans rapport |
| S'entraîner | — | Une relance gratuite dans le trait choisi, pendant une rencontre ; remplace l'entraînement précédent |

Le **style de vie** modifie les jets de l'activité et de la guérison naturelle :

| À la rue | Pauvre | Standard | Confortable | Aisée | Luxueux | Super luxueux |
|---|---|---|---|---|---|---|
| −2 | −1 | 0 | +1 | +2 | +3 | +4 |

**Coût de Socialiser** selon le rang, majoré selon le style de vie (arrondi à 5 $) :

| Rang | Socialiser | Gain de Travailler |
|---|---|---|
| Novice | 50 $ | 100 $ |
| Aguerri | 100 $ | 200 $ |
| Vétéran | 200 $ | 300 $ |
| Héroïque | 400 $ | 400 $ |
| Légendaire | 800 $ | 500 $ |

Majoration de Socialiser : À la rue +50 %, Pauvre +25 %, Standard 0, Confortable +10 %, Aisée +20 %, Luxueux +120 %, Super luxueux +220 %. L'activité est grisée si la bourse ne suffit pas, et la dépense est confirmée avant d'être débitée.

Après l'activité, un **jet de guérison naturelle** (Vigueur) est fait automatiquement, puis :

- la fiche est mise à jour : argent, Conviction, Fatigue, Blessures, et la caractéristique **Downtime**, qui reçoit le libellé de l'activité (« Travailler », « S'entraîner »…) ;
- un bilan est posté dans le chat : gains et pertes, état de la fiche, détail de chaque jet. Un dépassement du maximum de Fatigue ou de Blessures est signalé (Incapacité).

Les Jetons gagnés ou dépensés « pour la prochaine aventure » sont indiqués dans le bilan, mais ne sont pas modifiés sur la fiche : le MJ les attribue au début de l'aventure.

### Coût de la vie à Ferremont

À lancer chaque semaine de jeu, pour chaque personnage.

1. Sélectionnez **un seul** jeton (ou utilisez votre personnage assigné).
2. Choisissez le niveau de vie de la semaine ; celui de la fiche est proposé par défaut.

| Style de vie | Coût par semaine |
|---|---|
| À la rue | 0 $ |
| Pauvre | 5 $ |
| Standard | 20 $ |
| Confortable | 40 $ |
| Aisée | 60 $ |
| Luxueux | 200 $ |
| Super luxueux | 500 $ |

Si la bourse ne suffit pas, le niveau de vie descend jusqu'au premier abordable, et le chat le signale. La bourse est débitée, le style de vie de la fiche est mis à jour, et le bilan (coût, bourse avant et après) est posté dans le chat.

### Butin d'expédition

Pour le MJ, au retour d'une expédition.

1. Sélectionnez les jetons des participants. Sans sélection, la liste des PJ des joueurs s'ouvre directement : cliquez sur un nom pour l'ajouter.
2. Saisissez le **montant standard** et, si vous voulez, le nom de l'expédition.
3. Choisissez le mode de répartition :
   - **Identique** : chaque PJ reçoit le montant standard ;
   - **Individuel** : un montant propre à chaque PJ (« Standard partout » préremplit tous les montants) ;
   - **Standard ± bonus** : le montant standard, avec un bonus ou un malus pour certains PJ.
4. Vérifiez la bourse de chacun après partage, puis cliquez sur **Partager le butin !**

Un montant négatif est possible (amende, perte) ; une bourse n'est jamais ramenée en dessous de 0 et le chat le signale. Le partage est annoncé à toute la table, ou au MJ seul si vous décochez l'annonce.

## Caractéristiques additionnelles

Le temps libre et le coût de la vie utilisent deux caractéristiques additionnelles du système SWADE (**Paramètres → SWADE → Caractéristiques additionnelles → Personnages**) :

| Clé | Libellé | Type | Options | Utilisée par |
|---|---|---|---|---|
| `lifestyle` | Style de vie | Choix | `à la rue;pauvre;standard;confortable;aisée;luxueux;super luxueux` | temps libre (lecture), coût de la vie (lecture et écriture) |
| `downtime` | Downtime | Texte | — | temps libre (écriture du libellé de l'activité) |

**Chaque fiche garde sa propre copie** de ces définitions : modifier une liste d'options ou renommer une clé dans les réglages SWADE ne met pas à jour les personnages existants. C'est pourquoi, au lancement du monde, le module vérifie :

- **le monde** : si « Style de vie » manque, il propose de le créer. S'il existe mais ne convient pas (autre type, options manquantes), il le signale sans rien modifier ;
- **les fiches des PJ** (les PNJ ne sont pas touchés), avec une seule confirmation pour l'ensemble :
  - le style de vie est aligné sur le réglage du monde : options manquantes ajoutées, valeur remise à la casse de l'option (« Standard » → « standard »), champ ajouté aux fiches qui ne l'ont pas ;
  - l'ancienne clé `dowtime` (faute de frappe d'origine) est migrée vers `downtime` : la valeur est reportée, l'ancienne clé supprimée.

Une valeur de style de vie inconnue est signalée mais laissée telle quelle. Une fiche sans caractéristique Downtime est simplement ignorée par le temps libre.

## Vous utilisiez les anciennes macros ?

Le module reprend les macros autonomes de la campagne (Boutique de Ferremont 1.0.2, Temps libre 0.11, Butin d'expédition 1.1.0, Coût de la vie). Une fois le module activé, vous pouvez supprimer les anciennes macros. Ce qui est conservé :

- les **paniers** de la boutique en cours dans les navigateurs ;
- l'**entraînement** en cours de chaque personnage (S'entraîner) ;
- les données des **achats** déjà postés dans le chat.

**Liste de prix** : l'ancienne macro lisait `West Marches/Ferremont/ferremont-prix.csv` dans les données de Foundry. Le module utilise désormais sa propre copie. Si vous avez modifié votre fichier depuis, désignez-le dans le réglage « Liste de prix de la boutique ».

Petites différences : le coût de la vie affiche les montants en $ au lieu de « po », et prend le personnage assigné quand aucun jeton n'est sélectionné.

## Pour aller plus loin

- [CHANGELOG.md](CHANGELOG.md) : nouveautés de chaque version.
- [API.md](API.md) : appeler les macros depuis vos propres scripts (`SAW.run("boutique")`…).
- Signaler un problème : [issues GitHub](https://github.com/Torgan-net/swade-arnok-westmarches/issues).

## Crédits

Macros conçues par **Arnok** pour la campagne West Marches de Ferremont (Torgan.net). Licence MIT.
