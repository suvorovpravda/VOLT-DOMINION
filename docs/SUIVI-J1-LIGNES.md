# Suivi J1 — Lignes privées · raccordement secteur/machines

Bloc J1 de `docs/PLAN-SUITE.md` §2.2 (ordre J1 : **lignes privées** → carburant → extraction → H₂).
Branche : `j1/lignes-privees` depuis main `fc291be`. Harnais : `scripts/e2e/j1-lignes-privees.mjs`.
Banc local : campagne jetable (SQLite fichier temporaire), worker bundlé `dist/server/index.js`, BUILD_VERSION de référence `bf6e5e0bbf08eea8`. Jamais de sauvegarde réelle.

## 1. Parcours A — Cotation (devis chiffrés, machines raccordables)

Fixture : campagne `aix / realistic / producer`, trésorerie 200 000, secteurs 0/1/2 possédés ; machine solaire `z=0` (déjà liée) + homonyme `id=702 (z=0)` + `id=703 (z=2, secteur non lié)` ; relevé bancaire prérempli à 400 lignes.

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| A0 | Fixture trésorerie 200 000 + relevé plein 400 lignes | caisse = 200 000, `bankLedger.clipped` après travaux | PASS |
| A1 | Devis câble machine A (solaire `z=0`) | `wireCost = 95 > 0` (cap 10, pas de HT) | PASS |
| A2 | 2 machines homonymes (solaire + `id=702`) | même coût de câble (95 = 95) | PASS |
| A3 | Machine A avant travaux | `wired=false`, `needsWire=true` | PASS |
| A4 | Devis liaison `z=1` (standard, `points:[]`) | `valid=true`, coût 805 | PASS |
| A5 | Forfait clé en main `z=2` | `needsSector=true`, `total=7925 > 0` | PASS |

## 2. Parcours B — Gardes (rien ne se paie ni ne se commande à tort)

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| B1 | Action directe `{type:"wirePlant"}` | HTTP 409, message exact « Confirme la référence du devis de liaison. Aucun débit effectué. », **aucun débit** | PASS |
| B2 | `cableIssue` avec `expectedCost=96` (mauvais montant) | `order.status:"refused"`, « Ce devis réseau a changé… », **aucun débit**, **aucune commande fantôme** | PASS |
| B3 | `lineConfirm` référence inconnue (`ln-000…`) | `order.status:"missing"`, « Référence indisponible… », **aucun débit** | PASS |
| B4 | Après les gardes | `lineOrders` vide (0 commande) | PASS |

## 3. Parcours C — Construction (émission idempotente, débits exacts, relevé plein)

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| C1 | `cableIssue id=702` (95) | `order.status:"issued"`, id `ln-…`, coût 95 | PASS |
| C2 | Ré-émission du même câble | **même commande** (idempotence), pas de doublon (`lineOrders`=1) | PASS |
| C3 | `cableIssue` machine A (solaire, 95) | `issued`, id **distinct** (2 homonymes → 2 commandes) | PASS |
| C4 | `lineIssue z=1` (805) | `issued` | PASS |
| C5 | `turnkeyIssue z=2` (7925) | `issued` | PASS |
| C6 | Après les 4 émissions | 4 commandes, **aucun débit** (caisse = 200 000) | PASS |
| C7 | `lineConfirm` câble A | `completed`, famille `cable`, `wireAt = t+72` (6 h simulées) | PASS |
| C8 | `lineConfirm` câble B | `completed`, `wireAt = t+72` | PASS |
| C9 | `lineConfirm` liaison z=1 | `completed`, famille `line`, `z=1`, lien programmé | PASS |
| C10 | `lineConfirm` forfait z=2 | `completed`, `wireAt = t+360` (288 lien secteur + 72 câble), lien secteur `z=2` programmé | PASS |
| C11 | Relevé plein (400 lignes) | 4 débits : chacun son reçu (`ref`), montants exacts (−95/−95/−805/−7925), même horodatage, caisse = 200 000 − 8 920 | PASS |
| C12 | Rejeu de confirmation câble A | **même commande terminée**, aucun double débit | PASS |
| C13 | Ré-émission câble A après réception | **refusé** (câble raccordé, devis inexistant), aucun débit | PASS |

## 4. Parcours D — Relevé bancaire & reçus (horloge fixe, déterministe)

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| D1 | Reçus bancaires des 4 commandes | **1 reçu unique par commande** (`lineReceiptRef`) | PASS |
| D2 | Champs du reçu | famille, secteur, machine ; ligne (sans machine) → `lineReceiptAssetId=null` | PASS |
| D3 | `/api/line/status {id}` | identique à la commande (`deepEqual`) | PASS |
| D4 | Rejeu `lineConfirm` | même commande terminée (`deepEqual`) | PASS |
| D5 | Ligne historique `id=400` | pas de reçu (`lineReceiptRef` absent) | PASS |
| D6 | Relectures du relevé | **aucune écriture** (`row` identique avant/après) | PASS |

## 5. Parcours E — Réception (horloge avancée jusqu'aux arrivées)

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| E1 | `advanceTo(max(wireAt, liens))` = t+360 | horloge avancée, `t ≥ cible` | PASS |
| E2 | 3 ouvrages (câble A, câble B, forfait z=2) | `wireAt ≤ t` (raccordement arrivé) | PASS |
| E3 | Secteurs 0/1/2 | tous `linked`, **une seule fois chacun** (pas de doublon) | PASS |
| E4 | Liens en attente | `links` vide — **zéro lien fantôme** | PASS |
| E5 | Projection `connections` | machine A `wired=true`, `needsWire=false` ; forfait z=2 `wired=true` | PASS |
| E6 | Démarrage manuel machine A | « … en service », `on=true`, **aucun débit** | PASS |

## 6. Sortie du harnais (preuve)

```
OBSERVE : 2 câbles homonymes (95) + liaison z=1 (805) + forfait z=2 (7925) = Σ 8920 débités, relevé plein 400 lignes, 4 reçus univoques, réception à t+360 (secteurs 0/1/2 liés, 0 lien fantôme), démarrage manuel sans débit ; gardes 409/refus/missing exactes, idempotence émission+confirmation, relectures sans écriture.
PASS : J1-Lignes privées — cotation → construction → réception → relevé déterministes ; débits exacts au relevé plein, idempotence, gardes réseau exactes, zéro lien fantôme, démarrage manuel après raccordement.
```

## 7. Observations mécaniques (pour la suite J1/J2)

- Chiffrage : câble machine = `wireCost` (95 pour solaire, `ceil(25+cap×7)`) ; liaison `z=1` standard = 805 ; forfait clé en main `z=2` (`needsSector`) = 7 925 (`3×manuel+350`, manuel = câble + lien secteur 2 430).
- Délais : câble = `t+72` ticks (6 h simulées) ; forfait = `t+360` (288 lien secteur + 72 câble). 1 tick = 5 min simulées.
- Relevé bancaire plafonné à 400 lignes ; reçus de ligne (`lineReceiptRef`) portent famille/secteur/machine ; une ligne sans machine → `lineReceiptAssetId=null`.
- Idempotence : ré-émission d'un même devis → même commande (clé JSON de `pricedOrderTerms`) ; rejeu de confirmation → même commande terminée, sans double débit.
- Gardes réseau : action directe → 409 (`{ok:false,error}`) ; mauvais `expectedCost` → `refused` (aucun débit, aucune commande) ; référence inconnue → `missing`. Les trois laissent la caisse intacte.
- Réception sans lien fantôme : un lien arrivÉ est retiré de `links` et le secteur ajouté une seule fois à `linked`.
- Aucun défaut bloquant : tous les refus portent un message exact, tous les débits sont exacts, zéro dérive ni lien fantôme.

## 8. Journal SHA

| SHA | Contenu |
|-----|---------|
| `fc291be` | Baseline main (PR #41 fusionnée — J2-A participations/revenus de groupe lisibles) |
| _(harnais + fiche, branche `j1/lignes-privees`)_ | Harnais J1-Lignes + présente fiche — SHA enregistré au commit, complété ci-dessous après fusion |
| _(fusion sur main)_ | CI verte, squash — SHA complété après fusion |

## 9. Triage

- Rien en P0/P1/P2 : parcours conformes, débits exacts, idempotence, zéro lien fantôme.
- Suite J1 : carburant, extraction, H₂ — un parcours par branche, un résultat attendu chacun (`docs/PLAN-SUITE.md` §2).
- File active harnais rejoués par bundle (Banque, Marchés, Minage, Agenda) : inchangée, sans revendication de jouabilité.