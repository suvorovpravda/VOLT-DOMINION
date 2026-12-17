# Suivi J1 — Carburant · terminal fioul (location → achat → réception → vente → encaissement)

Bloc J1 de `docs/PLAN-SUITE.md` §2.2 (ordre J1 : **lignes privées** → carburant → extraction → H₂).
Branche : `j1/carburant` depuis main `9217fb2`. Harnais : `scripts/e2e/j1-carburant.mjs`.
Banc local : campagne jetable (SQLite fichier temporaire), worker bundlé `dist/server/index.js`, BUILD_VERSION de référence `bf6e5e0bbf08eea8`. Jamais de sauvegarde réelle.

Fixture : campagne `aix / realistic / producer`, trésorerie 200 000, secteurs 0/1/2 possédés, **toutes les machines à l'arrêt** (aucun revenu dérivant, aucune consommation de combustible), relevé bancaire prérempli à 400 lignes. Deux exécutions successives du harnais : mêmes nombres au caractère près (déterminisme, seed identique).

## 1. Parcours A — Location & cotation (rien ne se paie à tort)

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| A0 | Pas de dépôt fioul au départ, trésorerie 200 000 | `fuelInfrastructure` sans `oilDepot z=0` | PASS |
| A1 | `gasRent {k:"oilDepot",z:0}` | loyer **90** débité, `kind:"leased"`, `on:true` immédiat, capacité 5000, stock 0, bail ≥ t+8600 (30 jours simulés = 8640 ticks) | PASS |
| A2 | Double location du même secteur | refus « Infrastructure déjà présente », **un seul dépôt**, aucun débit | PASS |
| A3 | Devis achat 350 barils (`gasMarketIssue`) | `issued`, id `gm-…`, famille `gas-market`, unité « barils », total **33,74 = fret 5,07 + marchandise 28,66**, `at:null` avant confirmation, **aucun débit** | PASS |
| A4 | Ré-émission du même devis | **même commande** (idempotence par clé de devis), pas de doublon, aucun débit | PASS |
| A5 | Volume 5001 > capacité 5000 | `refused` « Dépôt, place disponible, prix ou trésorerie insuffisants », **aucune commande créée**, aucun débit | PASS |
| A6 | Vente 100 sans stock | `refused` (même message exact), aucune commande créée | PASS |

## 2. Parcours B — Gardes (rien ne se paie ni ne se commande à tort)

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| B1 | `gasFill` direct (`k:"market"`) | HTTP 409, « …cette opération de combustible exige un devis et un reçu. Aucun débit effectué. » | PASS |
| B2 | `gasSell` direct | HTTP 409, même garde exacte | PASS |
| B3 | `gasRenew` direct | HTTP 409, même garde exacte | PASS |
| B4 | `gasExtend` direct | HTTP 409, « cette extension exige un devis et un reçu » | PASS |
| B5 | `gasMarketConfirm` référence inconnue (`gm-000…`) | `missing`, « Référence indisponible… » | PASS |
| B6 | `gasMarketConfirm` hors vue `fuels` | HTTP 400 « …gaz invalide » | PASS |
| B7 | Après les gardes | caisse intacte, **1 seule commande** (l'émission A3), **aucune complétée** | PASS |

## 3. Parcours C — Achat (débit exact au relevé plein, réponse perdue)

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| C1 | `gasMarketConfirm` du devis A3 | `completed`, `z=0`, `assetId` = dépôt, arrivée programmée (t futur), `chargedAt` horodaté | PASS |
| C2 | Relevé plein (400 lignes, `clipped:true`) | **1 seul débit** (`ref` = commande), montant = total du devis (cents), même horodatage, caisse = avant − coût exact | PASS |
| C3 | Livraison programmée | `incoming` : 1 entrée (350, `at` = arrivée, `ref` = commande), stock toujours 0 | PASS |
| C4 | `/api/gas-market/status {id}` | commande identique (`deepEqual`), `fulfillment:"pending"` | PASS |
| C5 | **Réponse perdue après commit → rejeu** | même commande terminée, **aucun double débit** (débit unique), **aucun doublon de livraison** | PASS |
| C6 | Relectures (status + vue fuels) | **aucune écriture** (`row` identique avant/après) | PASS |

## 4. Parcours D — Réception (horloge avancée jusqu'à l'arrivée)

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| D1 | `advanceTo(arrivée)` = t+60 ticks | horloge avancée, `t ≥ cible` | PASS |
| D2 | Stock du dépôt | **350 barils reçus**, `incoming` vide | PASS |
| D3 | `fulfillment` | `received`, horodaté à/après l'arrivée | PASS |
| D4 | Relecture du statut après réception | **aucune écriture** | PASS |

## 5. Parcours E — Vente & encaissement (recette exacte unique)

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| E1 | Devis vente 120 barils (`gasSaleIssue`) | `issued`, recette **8,89 > fret 4,37**, net = recette − fret, coût = fret, **aucun débit**, stock intact (350) | PASS |
| E2 | `gasMarketConfirm` vente | `completed`, **fret débité une seule fois** (montant exact), caisse = avant − fret, stock expédié **230** (350−120), expédition programmée (`fuelDispatches` : 120, `at`, recette exacte programmée) | PASS |
| E3 | Rejeu confirmation vente | même commande, **pas de double fret**, stock inchangé, **1 seule expédition** | PASS |
| E4 | Reçu lisible | vue `fuels` → `gasInfra.marketReceipts` contient la vente `completed` | PASS |
| E5 | `advanceTo(expédition)` = t+60 ticks | **recette unique au relevé**, montant = recette exacte (cents), `fulfillment:"settled"` après expédition, plus d'expédition en attente | PASS |
| E6 | **Torture : rejeu après règlement** | même reçu (`deepEqual`), **pas de double encaissement**, toujours **1 seule recette** | PASS |

## 6. Sortie du harnais (preuve)

```
OBSERVE : terminal fioul loué (loyer 90, bail 8640 ticks) ; achat 350 barils confirmé (33.74 = fret 5.07 + marchandise 28.66, arrivée dans 60 ticks) ; réception stock 350, incoming vide, fulfillment received ; vente 120 barils : fret 4.37 débité une fois, recette 8.89 encaissée après 60 ticks, fulfillment settled ; relevé plein 400 lignes : 1 débit achat + 1 fret + 1 recette, reçus univoques ; gardes 409/400/missing exactes ; idempotence émission+confirmation, rejeu après règlement sans double encaissement ; relectures sans écriture.
PASS : J1-Carburant — location → achat barils → réception → vente → encaissement déterministes ; débits/recettes exacts au relevé plein, idempotence complète, zéro double encaissement, zéro livraison fantôme.
```

Deux exécutions successives : `OBSERVE`/`PASS` identiques au caractère près (exit 0), sur bundle de référence `bf6e5e0bbf08eea8`.

## 7. Observations mécaniques (pour la suite J1/J2)

- Location : `gasRent` est **immédiat** (débit du loyer 90, `at=t`, `on:true`), bail de 30 jours simulés (8640 ticks) ; un second bail sur le même secteur est refusé (« Infrastructure déjà présente »). Capacité terminal fioul : 5000 barils.
- Devis : achat `total = fret + marchandise` (marchandise = volume × cours × 1,05) ; vente `recette = volume × cours × 0,95`, le fret est débité séparément (`net = recette − fret`). Montants du worker en « cents » (1/100 000 d'unité monétaire) ; le moteur débite exactement `totalCents/100000` (`settleMarketCents`/`settleSaleCents`) — d'où l'égalité stricte caisse/relevé.
- Fret (secteur 0, fioul) : base 4 + volume × tarif/unité (tarif ≈ 3,05 dérivé de `(1,15 + 0,16×km)/100` arrondi au centime) → 5,07 pour 350 barils, 4,37 pour 120 ; `hours = max(4, ceil(3+km/50+retard terrain×0,22))` = **5 h simulées** → 60 ticks aller (achat comme vente).
- Cycle de fulfillement : `pending` (commande confirmée, livraison/expédition programmée) → `received` (stock +350, `incoming` vidé, ligne `fuelAgendaDone` horodatée ≥ arrivée) → pour la vente : `pending` (expédition en `fuelDispatches`, recette programmée) → `settled` (recette créditée, expédition retirée).
- Reçus bancaires : une ligne par référence (`gm-…`) ; achat = 1 débit, vente = 1 fret débité + 1 recette crédité ; rapprochement exact `ref`+`montant`+`horodatage` (sinon 500). Relevé plafonné à 400 lignes (`clipped:true`).
- Idempotence : ré-émission d'un même devis → même commande (clé de devis) ; rejeu de confirmation → même commande terminée ; **rejeu après règlement → aucune double écriture** (ni débit, ni fret, ni recette).
- Gardes : actions directes `gasFill`/`gasSell`/`gasRenew` → 409 « exige un devis et un reçu. Aucun débit effectué. » ; `gasExtend` direct → 409 « cette extension exige un devis et un reçu » ; référence inconnue → `missing` ; confirmation hors vue `fuels` → 400. Volume > capacité et vente sans stock → `refused` (aucune commande fantôme).
- Aucun défaut bloquant : tous les refus portent un message exact, tous les débits/recettes sont exacts, zéro livraison fantôme, zéro double encaissement, relectures sans écriture.

## 8. Journal SHA

| SHA | Contenu |
|-----|---------|
| `9217fb2` | Baseline main (PR #46 fusionnée — J1-Lignes harnais + fiche) |
| `f327be7` | Harnais J1-Carburant + présente fiche (branche `j1/carburant`, 2 fichiers, +384) |
| `053fd88` | Fusion sur main — CI « Compilation et tests » verte, squash (PR #47, 2026-12-17) |

## 9. Triage

- Rien en P0/P1/P2 : parcours conformes, débits/recettes exacts, idempotence complète, zéro double encaissement.
- Suite J1 : **extraction**, puis H₂ — un parcours par branche, un résultat attendu chacun (`docs/PLAN-SUITE.md` §2).
- File active harnais rejoués par bundle (Banque, Marchés, Minage, Agenda, J1-Lignes) : inchangée, sans revendication de jouabilité.