# API de SAW (v0.1.0)

`game.modules.get("swade-arnok-westmarches").api`, alias `SAW`. Hook : `swade-arnok-westmarches.ready`.

| Appel | Effet |
|---|---|
| `SAW.run("boutique")` | Boutique de Ferremont : catalogue, panier par personnage, débit de la bourse, récapitulatif dans le chat |
| `SAW.run("temps-libre", { actor })` | Temps libre du personnage : jeton sélectionné, sinon personnage assigné ; option `actor` pour en désigner un autre |
| `SAW.run("butin")` | Butin d'expédition : répartit un gain entre les PJ et met à jour leurs bourses (MJ) |
| `SAW.run("cout-de-la-vie", { actor })` | Coût de la vie à Ferremont : débite une semaine selon le style de vie (réduit faute de moyens) et met à jour le style de vie de la fiche ; personnage : jeton sélectionné (un seul), sinon personnage assigné |
| `SAW.installer()` | Crée ou met à jour les macros dans le dossier « SWADE Arnok's West Marches » (MJ) |
| `SAW.verifier()` | Vérifie la caractéristique additionnelle SWADE « Style de vie » (`lifestyle`, type Choix) ; la crée après confirmation si elle manque, puis aligne la copie de chaque fiche de PJ et migre `dowtime` vers `downtime` (MJ) |
| `SAW.list()` | Clés disponibles |
| `SAW.VERSION` | Version du module |

Réglage monde `swade-arnok-westmarches.priceFile` : chemin de la liste de prix CSV (par défaut `modules/swade-arnok-westmarches/data/ferremont-prix.csv`).
