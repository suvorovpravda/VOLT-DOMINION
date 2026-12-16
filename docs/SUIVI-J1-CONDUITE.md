# Suivi J1 — Conduite · chaîne de conduite

Bloc J1 de `docs/PLAN-SUITE.md` §2 (ordre : J0 intégrité → **J1 conduite** → J2 économie → J3 expérience → J4 distribution).
Branche : `j1/conduite` depuis main `6a37f21`. Harnais : `scripts/e2e/j1-conduite.mjs`.
Banc local : campagne jetable (SQLite fichier temporaire), worker bundlé `dist/server/index.js`, BUILD_VERSION de référence `bf6e5e0bbf08eea8`. Jamais de sauvegarde réelle.

## 1. Parcours A — chaîne de conduite (dépôt → groupe → conduite → gaz)

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| A0 | Fixture trésorerie 200 000 avant toute action économique | caisse = 200 000 | PASS |
| A1 | `gasRent {k:"depot",z:0}` | « Location confirmée », débit exact 145, dépôt `on:true` | PASS |
| A2 | `gasBuild {k:"group",z:0}` | « Chantier commandé », débit exact 360, `on:false`, `feedAt:null` | PASS |
| A3 | `gasFeed` anticipé (groupe non livré) | refus, message exact « Livre le groupe et mets le dépôt du même secteur en service avant de commander la conduite. », **aucun débit** | PASS |
| A4 | `gasFeed` après livraison du groupe | « Conduite commandée », débit exact 80 (feedCost), `feedAt = t+72` (6 h simulées) | PASS |
| A5 | `gasToggle` avant essais de conduite | refus, message exact « Le dépôt et la conduite doivent être opérationnels avant le démarrage. », `on` reste false | PASS |
| A6 | `gasToggle` après essais | « en service », `on:true` | PASS |
| A7 | Devis gaz `gasMarketIssue {id,k:"market",amount:100}` (vue `fuels`) | `order.status:"issued"`, id `gm-…`, `cost>0` (9,28751 pour 100 MWh au prix du moment) | PASS |
| A8 | `gasMarketConfirm {id}` | `order.status:"completed"`, débit caisse = `cost` exact, `incoming` = 100 MWh en transit | PASS |
| A9 | Réception à `at` | `stock === 100` exact, `t` ≥ livraison | PASS |

## 2. Parcours B — exercice du poste de conduite

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| B1 | `exercise` | « Exercice : interconnexion dégradée… » immédiat, `ui.incident.exercise:true` en vue ops | PASS |
| B2 | Second `exercise` pendant l'intervention | refus, message exact « Une intervention est déjà en cours. » | PASS |
| B3 | `intervene` | « Équipe d'astreinte mobilisée… », débit exact 135 (INTERVENTION), `expedite:true`, `at = t+36` | PASS |
| B4 | Rétablissement à `at` | incident résolu (plus d'exercice) | PASS |
| B5 | Nouvel `exercise` trop tôt | refus (cooldown 24 h simulées ou intervention en cours) | PASS |

## 3. Parcours C — zéro dérive / stress

| # | Scénario | Attendu | Résultat |
|---|----------|---------|----------|
| C1 | Vitesse 0 · 30 lectures en bascules rapides (ops/energy/market/mining/map/carbon) | 0 tick non demandé, caisse inchangée, `rev` inchangé (aucune écriture) | PASS |
| C2 | Saut d'horloge 1 h en pause | 0 tick | PASS |
| C3 | Redémarrage à froid (réimport worker, même cookie) | HTTP 200, `t`/`cash`/`rev` identiques, aucune écriture involontaire | PASS |
| C4 | Après redémarrage, toujours en pause, saut 1 h | 0 tick non demandé | PASS |

## 4. Parcours D — gardes H₂

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| D1 | `h2Build {z:0}` | « Électrolyseur de 5 MW » | PASS |
| D2 | `h2Toggle` avant livraison | refus, message exact « Électrolyseur indisponible. » | PASS |
| D3 | `h2Mode {k:"bogus"}` | HTTP 400 (normalisation worker) | PASS |

## 5. Sortie du harnais (preuve)

```
OBSERVE : chaîne gaz complète (loyer 145 → chantier 360 → conduite 80 → devis gaz 9.28751 → stock 100 MWh) ; exercice + astreinte (135) accélérés ; 30 lectures sans écriture ; redémarrage à froid sans dérive ; gardes H₂ exactes.
PASS : J1-Conduite — feedback immédiat sur chaque décision (refus exacts, débits exacts 145/360/80/devis/135), chaîne de conduite déterministe, 0 dérive sous bascules rapides, pause, saut d'horloge et redémarrage à froid.
```

## 6. Observations mécaniques (pour la suite J1/J2)

- Les opérations de gaz tarifées exigent la vue `fuels` (`worker/service.js` L1332) — conforme, documenté ici pour les harnais suivants.
- Le bail de présence `LIVE=7 s` et `presence background` (`worker/service.js` L97, L1491-1496) bornent le rattrapage ; un harnais qui saute de grandes heures falsifiées dépasse `SESSION_MS=12 h` → « Session expirée ». Pattern retenu : gaps de 60 s + `presence background`.
- Aucun défaut bloquant trouvé : tous les refus portent un message exact, tous les débits sont exacts, zéro dérive sous stress.

## 7. Journal SHA

| SHA | Contenu |
|-----|---------|
| `6a37f21` | Baseline main (PR #37 fusionnée — plan de la suite) |
| `1da4d0c` | Harnais J1-Conduite + présente fiche (branche `j1/conduite`) |
| `3f1d3af` | PR #39 fusionnée sur main (CI verte, squash) |

## 8. Triage

- Rien en P0/P1/P2 : parcours conformes. Suite J1 : lignes privées (reprise du harnais bank-line-receipts), puis carburant, extraction, H₂ — un parcours par branche, un résultat attendu chacun (`docs/PLAN-SUITE.md` §2).
- File active harnais rejoués par bundle (Banque, Marchés, Minage, Agenda) : inchangée, sans revendication de jouabilité.