# Carnet de possibilités — Énergies & Minage

**Annexe de conception — Volt Dominion.** Complète `docs/cassius/PLAN-PRODUIT-NEUF-APPLICATIONS.md` et `docs/cassius/PLAN-BOURSE-HOLDING-ACQUISITIONS.md`. Ce n'est pas une wishlist décorative : chaque possibilité est raccordée au moteur réel (`engine/grid.js`, `worker/service.js`) et son état est marqué.

**États** : `existant` = le moteur sait déjà le faire, il faut l'exposer et le prouver · `partiel` = la moitié est là · `absent` = à construire, en disant sur quelle soudure.

**Révision moteur de référence** : main `fc291be`. Les numéros de ligne sont des repères de lecture, pas des engagements immuables.

## Règles dures rappelées (non négociables)

- Une opération financière déplace des **euros**, jamais des **MW**. Le MW circule par le câble, le contrat, le stock.
- Pas d'effet industriel sans cause industrielle : pas de buff sans facture.
- Une seule campagne entièrement jouable d'abord, pas un catalogue agrandi.
- Aucune donnée factice : un prix affiché est un prix **net**, une profondeur est une profondeur.
- Tout est déterministe : même seed, mêmes ticks, même résultat.

---

## 0. Comment lire ce carnet

Chaque possibilité importante suit le même gabarit :

> **Possibilité** — ce que le joueur peut faire.
> **Ce qu'on ne peut pas faire** — la limite qui crée la décision.
> **Décision qu'elle débloque** — le choix économique/technique.
> **Moteur** — état + soudure (`grid.js`/`service.js`, repère de ligne).
> **Paramètre à balancer** — le nombre qui rend la décision intéressante.
> **Preuve** — la recette de harnais qui la vérifie.

Pour tenir dans un document lisible, les familles sont regroupées en tableaux ; les possibilités structurantes gardent le gabarit complet.

---

## 1. Modèle d'extensibilité — comment le moteur absorption les nouveautés

C'est la réponse directe à la contrainte « le moteur doit pouvoir être raccordé à des nouveautés ». Le moteur n'est pas un bloc à réécrire : c'est un **réducteur déterministe** (état → actions → tick) avec **cinq soudures réutilisables**. Toute nouveauté se branche sur l'une d'elles sans toucher au cœur.

### Les 5 soudures

| Soudure | Où | Ce qu'elle fait | On y ajoute quoi |
|---|---|---|---|
| **S1 · Définitions data-driven** | `types` (grid.js L113), variantes `readVariant`/`NUCLEAR_ADV` (L115-138), `FUEL_CHAIN` (L780), programmes d'aides (L3410), `CREDIT_USES` (L2801) | Tables de données décrivant technologies, filières carburant, aides, usages de crédit | Une entrée de table = une nouvelle techno / aide / contrat, zéro code de cœur |
| **S2 · Résolution de spécification** | `assetSpec` (L138) | Fusionne `types[k]` + variante + avance + pilote en une seule spéc réelle | Un nouveau modèle de machine passe par ici, pas par un `if` éparpillé |
| **S3 · Flux à prix (devis → issue → confirm)** | service.js L975-1109, prefixes `gm-`/`hw-`/`ln-`, réconciliation du débit via `bankLedger` | Instrument tarifé : devis signé, expiration `t+288`, débit réconcilié à la confirmation | Un nouvel instrument = une paire `issue`/`confirm` + une entrée whitelist |
| **S4 · Répartiteur d'actions + tick** | switch d'actions (grid.js L6003+), tick (L4930 : usure, tempêtes, arrivée des liens) | Chaque action est un `case` ; chaque mécanique simule un tour de jeu | Une nouvelle mécanique = un `case` + sa logique de tick |
| **S5 · Whitelist worker + projection UI** | whitelist (service.js L1326), projections `ui.*` | Ce que le client peut appeler et voir | Une nouvelle fonction = une op + une vue + une projection |

### Ce que « ajouter une nouveauté » coûte réellement

| Famille de nouveauté | Soudures touchées | Effort typique |
|---|---|---|
| Nouvelle technologie / variante de machine | S1 + S2 + courbe de tick + S4 build | 3-4 points de contact, aucune réécriture |
| Nouvel instrument de marché | S3 + S5 | Paire `issue`/`confirm` réutilisable |
| Nouvelle mécanique de minage | S4 + état `blankMining` + ledger | Un `case` + un champ d'état |
| Nouveau contrat / aide | S1 (table) + éligibilité + calcul de prime | Une entrée de table + un test |
| Nouvelle décision temps réel | S4 + simulateur + projection | Un `case` + une étape de simulation |

### Le point d'honnêteté

`grid.js` fait ~6 500 lignes : ces soudures existent, mais vivent dans un seul fichier. Pour une *multitude* de possibilités, je recommande (en J3/J4, pas maintenant) de factorer `types` et le répartiteur d'actions en **registres** — une table par famille — pour qu'une nouveauté s'ajoute dans son propre fichier sans modifier le switch central. Ce n'est **pas** un blocage : les 5 soudures absorbent déjà les ajouts. C'est un gain de maintenabilité, pas une prérequis.

### Preuve d'extensibilité (recette)

Un harnais J0 qui ajoute une technologie synthétique (ex. « éolien offshore ») **uniquement** par S1+S2+S4, puis vérifie qu'elle produit, s'use, se raccorde et se vend — **sans qu'aucune autre filière ne change**. Si cette preuve passe, l'extensibilité est démontrée, pas promise. C'est la première brique de l'atelier de nouveautés.

---

## 2. Énergie — carnet de possibilités

### 2.1 Produire : le mix de filières

Le moteur définit 8 filières (`types`, L113). Chacune a un profil de coût, de délai, de CO₂ et de contrainte propre.

| Filière | Ce qu'on peut faire | Ce qu'on ne peut pas faire | Contrainte / soudure | État |
|---|---|---|---|---|
| **Éolien** (12,6 MW · 12 600 · 3 j) | Construire, raccorder, s'arrêter en tempête | Le faire tourner à vent nul ; le raccorder sans liaison | Coupure 22,5 m/s, redémarrage sous seuil (hint types, L4930) | existant |
| **Solaire** (10 MW · 8 000 · 2 j) | Construire, écrêter à prix négatif | Produire la nuit ; vendre le zéro | Zéro nocturne, écrêtement (hint types) | existant |
| **Gaz** (50 MW · 36 000 · 6 j) | Construire, appeler au coût marginal, le chauffer | Tourner sans chaîne de carburant | `gasThermal`, `FUEL_CHAIN` (L780) | existant |
| **CCGT** (180 MW · 225 000 · 730 j) | Construire en HT, haut rendement 58 % | Le construire hors siège sans raccordement HT + dépôt gaz du secteur | `ht:true`, dépôt gaz requis (hint types) | existant |
| **Nucléaire** (75 MW · 165 000 · 30 j) | Construire, opérer à ~92 % | L'inscrire aux aides « bas carbone » ; l'ignorer aux contrôles | `permitRisk` .43, inspection 12×288 (L278, L4497) | existant |
| **Fioul** (28 MW · 24 000 · 5 j) | Construire en secours | Le voir dans les programmes communal / état | Le plus carboné (928), exclus des aides (L3410, L3414) | existant |
| **Hydro** (9 MW · 20 500 · 2,5 j) | Construire au fil de l'eau, exploiter le débit | Le garantir en secsaison | Débit simulé variable (hint types) | existant |
| **Batterie** (5,78 MW / 11,56 MWh · 4 800 · 2 j) | Stocker, déstocker, arbitrer | Créer de l'énergie ; dépasser le RTE 90 % | RTE 90 %, chimie variable (L115) | existant |

**Modernisation par variantes (S2)** : chaque filière a des variantes — éolien `low_wind` « Sillage L36 » / `high_wind` « Mistral T58 », solaire `agrisolar` « Soleil de Sillon », nucléaire `NUCLEAR_ADV` + pilote, batterie par chimie. Moderniser = changer de variante via `assetSpec`, pas reconstruire.

### 2.2 Récapitulatif opérationnel « ce qu'on peut / ce qu'on ne peut pas »

**On peut** : composer un mix, raccorder des secteurs, renforcer en HT, stocker, arbitrer gaz/HT, vendre un surplus, signer un PPA ou un contrat, moderniser une machine, céder un actif, demander une aide, obtenir un permis.

**On ne peut pas** : déplacer des MW avec une opération financière ; réclamer une subvention rétroactive ; produire sans liaison ; faire tourner un thermique sans carburant ; vendre à un prix net différent du prix affiché ; ignorer l'usure, les contrôles ou les tempêtes.

### 2.3 Raccorder et transporter

- **Possibilité** : relier un nouveau secteur (`wirePlant`, devis → `lineIssue` → `lineConfirm`), renforcer en haute tension (`needsHighLine`), importer/exporter via interconnexion.
- **Ce qu'on ne peut pas** : dépasser la capacité de ligne (`lineCapacity`) ; raccorder sans devis réconcilié (action directe → 409, L1368).
- **Décision qu'elle débloque** : quelle capacité de ligne payer, quelle tension, quel moment. Le raccordement est un investissement à rendement différé (essais réseau : 6 h simulées, `wirePlant` L5558).
- **Moteur** : S3 (flux à prix) + S4 (arrivée des liens au tick, L5036). **État** : existant.
- **Preuve** : harnais `j1-lignes-privees` — cotation → construction → réception → relevé ; torture 2 câbles homonymes + rejeu de confirmation.

### 2.4 Stocker et rendre flexible

- **Possibilité** : arbitrer la batterie (charger en heures creuses, décharger en pointes), écrêter le solaire à prix négatif, moduler un thermique, vendre le surplus (`gasSurplusBattery` L871).
- **Ce qu'on ne peut pas** : dépasser le RTE ; stocker au-delà de la capacité ; arbitrer sans batterie en service.
- **Décision qu'elle débloque** : quelle capacité de stockage, quel mode (surplus / marché), quel seuil d'écrêtement.
- **Moteur** : S4 (dispatch batterie L168-189, L1338). **État** : existant.

### 2.5 Négocier : marchés et contrats

- **Possibilité** : remplir / vendre du gaz (`gasMarketIssue`/`gasMarketConfirm`), signer un PPA (`ppaQuote`), hedger (`hedgeIssue`), court on carbon / crypto (`cryptoCollateralQuote`), vendre l'électricité.
- **Ce qu'on ne peut pas** : croire qu'un contrat PPA livre des MW (il fixe un **prix**, pas un **flux**) ; vendre à un prix net ≠ prix affiché ; ignorer la profondeur du marché.
- **Décision qu'elle débloque** : quel niveau de couverture prix acheter, quel volume, à quel horizon.
- **Moteur** : S3 (flux à prix, L859-1050) + ledger. **État** : existant.
- **Preuve** : harnais `bank-line-receipts` (débit réconcilié, reçus exacts, idempotence).

### 2.6 Obtenir des aides et des permis

- **Possibilité** : candidater à un programme (municipal / intercommunal / départemental / état), réduire le risque de permis via un document.
- **Ce qu'on ne peut pas** : toucher une aide rétroactive ; obtenir une aide pour une filière exclue (municipal exclut fioul/nucléaire, état exclut gaz/fioul/nucléaire, L3410-3414) ; forcer un permis (risque résiduel).
- **Décision qu'elle débloque** : quel programme viser, quelle filière prioritaire, quel document de permis acheter.
- **Moteur** : S1 (tables d'aides L3410) + `permitRisk` (L4497 : nucléaire .43, fioul .34, hvdc .27, éolien .22, sinon .09). **État** : existant.

### 2.7 Entretenir, réparer, moderniser, céder

- **Possibilité** : réparer (`repairUntil`), contrôler (inspection), moderniser (variante), céder (`retireFee`, `resale`).
- **Ce qu'on ne peut pas** : faire tourner au-delà de `wear≥100` sans révision (L4930) ; ignorer un audit de sécurité (`auditRoll` → amende + perte de réputation + ban, L5627) ; céder sans frais.
- **Décision qu'elle débloque** : réparer maintenant vs risquer la panne ; moderniser vs remplacer ; vendre au bon moment.
- **Moteur** : S4 (usure L4930, contrôle L278/L364, audit L5627) + `inspectionQuote`. **État** : existant.

### 2.8 Décider maintenant / dans 24 h + simulateur

- **Possibilité** : une file de décisions annulables (importer, déstocker, écrêter, réparer) avec effet **MW/MWh/€** affiché *avant* validation.
- **Ce qu'on ne peut pas** : valider une décision dont l'effet n'est pas chiffré ; exécuter sans simulation.
- **Décision qu'elle débloque** : le timing — maintenant (cher, sûr) vs dans 24 h (risqué, moins cher).
- **Moteur** : S4 (action) + étape de simulation + projection `ui`. **État** : partiel.
- **Lien plan** : famille « Conduite » de `PLAN-PRODUIT-NEUF-APPLICATIONS.md`.

### 2.9 Ce qu'on ne pourra jamais faire (énergie)

- Déplacer des MW par une opération purement financière.
- Produire une énergie sans infrastructure (liaison, carburant, eau).
- Afficher un prix net différent du prix réellement débité.
- Supprimer le risque (permis, tempête, usure) — on le **réduit**, on ne le supprime pas.

---

## 3. Minage — carnet de possibilités

Le minage est une filière à part entière (`blankMining` L556) : il **consomme le même courant** que le reste du réseau, donc il entre en concurrence avec la production. C'est la contrainte structurelle qui le rend intéressant, et le point de rencontre « énergie × minage ».

### 3.1 S'installer : sites et lots

- **Possibilité** : commander un nouveau lot depuis l'atelier (`mineBuild` L6513), s'installer sur un site adapté (`mix7Site` L2501 : estuaire, côte, géothermie, H₂ blanc selon `z`).
- **Ce qu'on ne peut pas** : miner sans lot ni site ; miner partout (chaque site a une contrainte) ; agrandir sans commande.
- **Décision qu'elle débloque** : quel site (loyer, énergie, refroidissement), quel lot, quand s'étendre.
- **Moteur** : S1 (`mix7Site`) + S4 (`mineBuild`). **État** : existant.

### 3.2 Équiper la flotte

- **Possibilité** : redimensionner (`fleetResize`), commander (`fleetOrder`), automatiser (`fleetAuto`/`fleetHostedAuto`), mettre en pool (`fleetPool`), pont (`fleetBridge`), déplacer de groupe (`fleetMoveGroup`), maintenir (`fleetMaintenance`), câbler (`fleetWire`), profiler (`fleetProfile`), allouer / récompenser (`fleetAllocate`/`fleetRewardMode`), céder (`fleetSell`).
- **Ce qu'on ne peut pas** : faire tourner du matériel sans entretien (`fleetMaintenance`) ; allouer au-delà de la capacité ; vendre un matériel en lease.
- **Décision qu'elle débloque** : acheter vs louer vs héberger ; quelle cadence ; quel groupe / allouement.
- **Moteur** : S4 (cases L6179-6516). **État** : existant.

### 3.3 Rechercher et optimiser

- **Possibilité** : lancer une R&D (`fleetRdStart`), la tester (`fleetRdTest`), la réessayer (`fleetRdRetry`), l'optimiser (`fleetRdOptimize`), la clôturer (`fleetRdClose`), l'installer (`fleetRdInstall`) ; faire de la recherche de marché (`fleetMarketRd` L6202).
- **Ce qu'on ne peut pas** : installer une R&D non testée ; optimiser sans donnée.
- **Décision qu'elle débloque** : investir dans la R&D (coût certain, gain incertain) vs acheter plus de matériel.
- **Moteur** : S4 (L6203). **État** : existant.

### 3.4 Payer le compteur : énergie et refroidissement

- **Possibilité** : signer un contrat de puissance (`minePowerSign` L6208), l'annuler (`minePowerCancel`), valoriser la chaleur (`heatWork` L6003), refroidir.
- **Ce qu'on ne peut pas** : miner au-delà du kW requis ; vendre la chaleur sans débouché ; ignorer une alerte de puissance (`miningPowerAlerts`) — le minage peut être **écrêté**.
- **Décision qu'elle débloque** : combien de puissance contracter, quand écrêter, à qui vendre la chaleur.
- **Lien « énergie × minage »** : le minage entre en concurrence avec la production du même courant. C'est la décision centrale du duo.
- **Moteur** : S4 (`minePowerSign`, `heatWork`). **État** : existant.

### 3.5 Monétiser : wallet, modes, contrats

- **Possibilité** : choisir un mode (`mineMode` L6514 : off / surplus local / marché détachable), activer la vente auto (`mineAuto`), convertir le wallet BTC en € (`mineSell` L6516, au cours `btcEUR` simulé), garder le ledger (`mineLedgerTrade`).
- **Ce qu'on ne peut pas** : convertir sans cours (`btcEUR`) ; vendre au-dessus / en dessous du cours réel ; confondre revenu de contrat garanti et rendement de marché volatil.
- **Décision qu'elle débloque** : vendre au comptant (volatil) vs contrat garanti ; stocker vs convertir.
- **Moteur** : S4 (`mineMode`, `mineSell`, `mineAuto`). **État** : existant.

### 3.6 Contrats et rentabilité

- **Possibilité** : signer un lot minier, un contrat de calcul IA/HPC, un atelier ou stockage ; suivre le seuil de rentabilité et la durée de récupération.
- **Ce qu'on ne peut pas** : croire qu'un contrat IA/HPC rapporte sans puissance ni refroidissement ; ignorer le coût du capital (`CREDIT_USES.mining` L2801).
- **Décision qu'elle débloque** : contrat garanti (revenu stable, plafond) vs marché (volatil, upside) ; horizon de récupération.
- **Moteur** : S1 (`CREDIT_USES`) + ledger. **État** : partiel.

### 3.7 Post-quantique et droits acquis

- **Possibilité** : préserver les droits acquis, convertir volontairement à un prix.
- **Ce qu'on ne peut pas** : saisir un droit acquis rétroactivement ; forcer une conversion.
- **Moteur** : S4 + état (à définir). **État** : absent — à construire en J2/J3.

### 3.8 Ce qu'on ne pourra jamais faire (minage)

- Miner sans énergie, sans refroidissement, ou sans matériel entretenu.
- Confondre prix du contrat et prix du marché.
- Supprimer la volatilité du cours — on la **couvre**, on ne l'annule pas.
- Agrandir sans commande de lot.

---

## 4. Paramètres à balancer

Les nombres qui rendent chaque décision intéressante. Valeur actuelle → effet si trop haut → effet si trop bas → où.

| Paramètre | Valeur actuelle | Trop haut | Trop bas | Où |
|---|---|---|---|---|
| Usure éolien/autre par tick | .01 | Révision trop fréquente, frustrant | Zéro entretien = pas de décision | L4930 |
| Usure gaz par tick | .026 | Thermique inviable | Thermique trop fiable | L4930 |
| `permitRisk` nucléaire | .43 | Permis impossibles | Nucléaire sans risque | L4497 |
| RTE batterie | 90 % | Stockage trivial | Stockage inutile | types L113 |
| Coupure éolien (m/s) | 22,5 | Éolien trop fragile | Éolien sans limite | hint types |
| Expiration devis | t+288 | Devis figés, moins de décision | Spam de devis | service.js L975 |
| Cours BTC (`btcEUR`) | simulé | Minage trop lucratif | Minage inutile | weather |
| Loyer minier | (par site) | Sites inaccessibles | Pas de coût de site | `mix7Site` |

*Table à compléter au fil du balancage : chaque valeur doit être justifiée par une décision qu'elle crée, pas par un nombre rond.*

---

## 5. Standard de preuve (recettes de harnais)

Chaque possibilité se prouve par un harnais in-process (motif J0/J1) :

1. **Fixture** : DB jetable (`DatabaseSync` + shim D1), horloge fausse (`Date.now`), seed + pin, origine `https://test.invalid`.
2. **Parcours** : l'action réelle du joueur via `/api/play`, pas une fonction interne.
3. **Assertions** : état + ledger + cash **juste avant/après** (les ticks entre deux captures ajoutent revenu/dépense — capturer l'état immédiatement avant l'action).
4. **Torture** : rejeu, homonymes, 400 lignes, lien fantôme, session expirée.
5. **Redémarrage à froid** : re-import cache-busting, zéro dérive.

**Preuve d'extensibilité (S1-S5)** : harnais qui ajoute une techno synthétique par S1+S2+S4 et vérifie qu'aucune autre filière ne change.

---

## 6. Ordre d'attaque (sans changer J0→J4)

| État | Famille | Action | Quand |
|---|---|---|---|
| existant | Réseau, flux à prix, batterie, usure/contrôles | Exposer + prouver (harnais J1) | Maintenant |
| existant | Flotte minage, modes, wallet | Exposer + prouver | Maintenant |
| partiel | Variantes / modernisation | Compléter l'exposition UI | J2 |
| partiel | Contrats minage (IA/HPC) | Compléter + seuil de rentabilité | J2 |
| absent | Simulateur « maintenant / 24 h » | Construire sur S4 | J2/J3 |
| absent | Post-quantique minage | Construire + droits acquis | J3 |
| absent | Registres (factorer types/actions) | Refactor de maintenabilité | J3/J4 |

**Principe directeur** : rendre une campagne entière jouable d'abord. Chaque possibilité de ce carnet est un *complément* d'une campagne qui marche déjà, pas une raison de l'élargir avant qu'elle ne tienne.

---

*Annexe de conception — Cassius. Raccordée au moteur à la revision `fc291be` (main).*