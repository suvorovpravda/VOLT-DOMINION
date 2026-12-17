# Suivi J1 — Extraction · bassin pétrolier (construction → mise en service → extraction continue → stock → vente)

Bloc J1 de `docs/PLAN-SUITE.md` §2.2 point 4 (ordre J1 : **lignes privées** → carburant → extraction → H₂).
Branche : `j1/extraction` depuis main `bb08e18`. Harnais : `scripts/e2e/j1-extraction.mjs`.
Banc local : campagne jetable (SQLite fichier temporaire), worker bundlé `dist/server/index.js`, BUILD_VERSION de référence `bf6e5e0bbf08eea8`. Jamais de sauvegarde réelle.

Fixture : campagne `aix / realistic / producer`, trésorerie 200 000, secteurs 0/1/2 possédés, **toutes les machines à l'arrêt** (aucun revenu dérivant, aucune consommation), relevé bancaire prérempli à 400 lignes. Graine mondiale pré-chirurgicale : première « J1X<i> » dont le hash FNV-1a (geoSeed du moteur) déclenche l'incident déterministe (`hash % 4093`) sur la fenêtre de production [865,1600] — l'incident est donc **prouvé, pas subi**. Deux exécutions successives du harnais : mêmes nombres au caractère près (déterminisme, graine et horloge identiques).

## 1. Parcours A — Devis, location & gardes (rien ne se paie à tort)

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| A0 | Lecture `upstream` sans cookie | HTTP 401 | PASS |
| A1 | Vue amont (`upstream`) | seul le littoral d'Aix (secteur 1 « Étang de Berre ») est eligible, `assets` vide ; devis **oil** : capex 3600 €, 864 ticks, rendement 800 ‰, brut 96 000, produit 64 000, coûts 1520/830/410, incident 42 000 €, gel 36, token `upstream:oil:1:360000000:864` ; devis **gas** : capex 2900 €, 720 ticks, token `upstream:gas:1:290000000:720` | PASS |
| A2 | `gasRent {k:"oilDepot",z:1}` (dépôt compatible avec le futur site) | loyer **90** débité, `kind:"leased"`, `on:true`, capacité 5000, stock 0, bail ≥ t+8600 (30 jours simulés = 8640 ticks) | PASS |
| A3 | Construction hors littoral (secteur 0 « rolling ») | refus « Devis indisponible ou secteur non côtier », **aucun site**, **aucun débit**, reçu refusé consigné | PASS |
| A4 | Devis périmé (capex falsifié `…:999:864`) | refus exact, aucun site, aucun débit, reçu refusé consigné | PASS |
| A5 | Trésorerie insuffisante (100) sur devis gazier | refus « Trésorerie insuffisante pour la construction », aucun débit, aucun site gazier, reçu refusé **amountCents 0** | PASS |

## 2. Parcours B — Construction & mise en service (capex exact, idempotence complète)

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| B1 | `upstreamBuild` oil secteur 1 (réf `U[2]`) | capex **3600 €** exact au relevé (ligne unique « Amont de combustible · investissement », `clipped:true`), chantier 864 ticks (`readyAt=t+864`), `on:false`, totaux nuls ; reçu `completed` (−360000000 cents, cible `oil:1`, unité « opération », quantité 0) | PASS |
| B2 | Rejeu de la même référence | reçu **strictement identique** (`deepEqual`), capex unique, un seul site, **pas de double débit** | PASS |
| B3 | Même référence pour un autre ordre (gaz) | **409** « Référence déjà utilisée pour un autre ordre », aucun site gazier, aucun débit | PASS |
| B4 | Reconstruction de la même formation | refus exact (formation déjà construite), aucun second site, reçu refusé consigné | PASS |
| B5 | `advanceTo(864)` | chantier achevé, **zéro extraction** (`raw:0`, `on:false`), le tick amont tourne sans produire (`lastTick` avance) | PASS |
| B6 | `upstreamActivate {on:true}` (réf `U[8]`) | « Installation amont démarrée », `on:true`, reçu `completed` **amountCents 0** (aucun débit) | PASS |
| B7 | Rejeu activation | reçu strictement identique, toujours en service | PASS |
| B8 | Réactivation (état déjà atteint) | refus « Installation indisponible ou déjà dans cet état », reçu refusé consigné | PASS |
| B9 | Arrêt (`on:false`) puis redémarrage (`on:true`) | « Installation amont arrêtée » puis redémarrage OK, reçus complétés | PASS |
| B10 | Activation trop tôt (chantier) / hors vue / corps invalide | refus « Installation indisponible… » / **400** « Ouvre le chantier concerné pour confirmer » (aucun reçu) / **400** « Commande invalide » (aucun reçu) | PASS |

## 3. Parcours C — Extraction continue → stock (réplique déterministe tick par tick)

Réplique stricte de `engine/upstream-fuels.js` + `upstream-campaign.js` (`stepOil` : expédition → traitement → production → extraction, room dépôt = (5000−stock)×1000). Réconciliée à chaque fenêtre (`reconcile`) : `raw`, `product`, `repairUntil`, `lastTick`, `last`, totaux `extract/treated/produced/loss/shipped/costCents`, `incidentCents`, stock dépôt, et **conservation `extract = brut + produit + expédié + pertes`**.

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| C1 | Production saine (865..912) | réplique identique au moteur au tick, coûts d'exploitation minimes, comptage exact | PASS |
| C2 | Course continue jusqu'à saturation | `extract 6576000 → traité 6480000 → produit 5184000` (pertes 1296000, expédié 5120000, coût 174,73 €) ; stock dépôt = Σ expédié/1000 | PASS |
| C3 | Saturation | **brut au plafond 96 000**, **produit au plafond 64 000**, **stock dépôt 5000**, room=0 | PASS |
| C4 | Gel post-saturation (50 ticks) | le tick continue mais **zéro écriture financière** : totaux figés, stock inchangé, aucune ligne exploitation postée | PASS |

## 4. Tortures C — faillite, incident, gel financier

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| D1 | **Faillite** (trésorerie injectée à 0,05, ticks 913..960) | trésorerie négative acceptée par la banque, **coûts d'exploitation toujours postés** malgré le solde négatif, comptabilité exacte, **pas d'arrêt automatique** de la filière | PASS |
| D2 | **Incident déterministe** (graine pré-chirurgicale, t=958) | horodatage attendu `tHit`, **gel de 36 ticks** (`repairUntil=tHit+36`), **coût unique 42,00 €** au relevé (ligne « Amont · incident », montant −42), **un seul incident** sur la course | PASS |
| D3 | **Prix négatif** | hors périmètre amont : le devis garantit `recette > 0` et `fret > 0` structurellement (noté, pas de parcours négatif côté filière pétrolière) | NOTÉ |

## 5. Parcours D — Vente & encaissement (120 barils, recette unique)

| # | Étape | Attendu | Résultat |
|---|-------|---------|----------|
| E1 | `gasSaleIssue` 120 barils | `issued`, famille `gas-sale`, carburant `oil`, recette et fret **> 0**, `net = recette − fret`, coût affiché = fret, `at:null` (non programmée), **aucun débit**, stock intact | PASS |
| E2 | `gasMarketConfirm` vente | `completed`, arrivée programmée dans le futur, **fret 4,91 € débité une seule fois** (exact au relevé), caisse = avant − fret, stock expédié 120, expédition programmée (`fuelDispatches` : 120, recette 8,98 € attendue au règlement) | PASS |
| E3 | Rejeu confirmation | même commande (`deepEqual`), **pas de double fret**, **une seule expédition** | PASS |
| E4 | `advanceTo(arrivée)` | **recette unique au relevé** (montant exact = 8,98 €), expédition réglée, `fulfillment:"settled"` | PASS |
| E5 | **Torture : rejeu après règlement** | même reçu, **pas de double encaissement**, toujours **1 seule recette** | PASS |

## 6. Invariants E — conservation, écritures orphelines, reçus

| # | Invariant | Attendu | Résultat |
|---|-----------|---------|----------|
| F1 | Conservation extraction | `extract = brut + produit + expédié + pertes` → 6576000 = 96000 + 64000 + 5120000 + 1296000 | PASS |
| F2 | Conservation dépôt | `stock + 120 (vente) = Σ expédié/1000` (≈ 5120) | PASS |
| F3 | Écritures orphelines | zéro : chaque ligne « Amont » est exploitation ou incident ; somme exploitation exacte (`Σ centimes = costCents`) | PASS |
| F4 | Relectures | `read` `upstream` + `fuels` → **aucune écriture** (`row` identique avant/après) | PASS |
| F5 | Registre des reçus | **10 entrées univoques** (6 refus, 4 complétés) ; les 400/409 **n'écrivent aucun reçu** ; vue amont : site `active`, stock/capacité/reserved cohérents | PASS |

## 7. Sortie du harnais (preuve)

```
OBSERVE : bassin pétrolier d'Aix secteur 1 « Étang de Berre » (capex 3600.00 €, chantier 864 ticks, token upstream:oil:1:360000000:864) ; mise en service idempotente (rejeu même reçu, état déjà atteint refusé, arrêt/redémarrage OK) ; extraction continue répliquée tick par tick : brut extrait 6576000 → traité 6480000 → produit 5184000 (pertes 1296000, expédié 5120000, coût 174.73 €) ; saturation : brut au plafond 96000, produit au plafond 64000, stock dépôt 5000, gel financier complet ; incident déterministe t=958 (gel 36 ticks, 42.00 € au relevé, coût unique) ; faillite : coûts postés en trésorerie négative, comptabilité exacte, pas d'arrêt automatique ; vente 120 barils : fret 4.91 € débité une fois, recette 8.98 € encaissée une seule fois, fulfillment settled ; conservation extract = brut + produit + expédié + pertes ; 10 reçus univoques (6 refus, 4 complétés), relectures sans écriture.
PASS : J1-Extraction — construction → mise en service → extraction continue → stock → vente déterministes ; réplique moteur identique au tick, débits/recettes exacts au relevé, saturation + incident + faillite sous contrôle, zéro écriture orpheline, zéro double encaissement.
```

Deux exécutions successives : `OBSERVE`/`PASS` identiques au caractère près (exit 0), sur bundle de référence `bf6e5e0bbf08eea8`.

## 8. Observations mécaniques (pour la suite J1/J2)

- Vue amont : seul le **littoral d'Aix (secteur 1 « Étang de Berre »)** est eligible à l'extraction ; les autres secteurs ne voient aucun site. Un devis oil et un devis gaz sont exposés par site eligible.
- Devis : `token = upstream:<formation>:<z>:<capexCents>:<ticks>` ; l'oil coûte 3600 € (chantier 864 ticks, rendement 800 ‰, plafonds brut 96 000 / produit 64 000, coûts 1520/830/410 par mille d'unité, incident 42 000 €, gel 36 ticks) ; le gaz 2900 € (720 ticks, rendement 900 ‰, incident 28 500 €, gel 24).
- Réplique (`stepOil`) : ordre **expédition → traitement → production → extraction** ; `shipped = min(produit, haul, room)` avec `room = (5000−stock)×1000` ; `treated = min(brut, treat, (productCap−produit)×1000/rendement)` ; `produced = floor(treated×rendement/1000)` ; `loss = treated−produced`. Coût = `round((extract×1520 + treated×830 + shipped×410)/1000)` en « centimes » (1/100 000 d'unité monétaire) ; le moteur débite exactement `centimes/100000` — d'où l'égalité stricte relevé/réplique.
- Incident : `incidentHit = (imul(geoSeed,17)+imul(site,43)+imul(t,101)) % 4093 === 0`, testé à chaque tick de production sur [865,1600] ; la graine mondiale est choisie par chirurgie pour déclencher sur cette fenêtre. Gel `repairTicks`, coût unique `incidentCents` posté en ligne « Amont · incident » (−42).
- Faillite : la banque accepte la trésorerie négative, les coûts d'exploitation continuent d'être postés, la filière **ne s'arrête pas d'elle-même** — la comptabilité reste exacte (réconciliations `reconcile` passantes en solde négatif).
- Saturation : plafonds brut 96 000 / produit 64 000 / dépôt 5000 ; `room=0` → zéro expédition, **gel financier complet** (le tick amont continue mais aucune écriture).
- Vente : fret débité une fois à la confirmation, recette créditée une seule fois au règlement (`fulfillment settled`) ; rejeu après règlement → aucune double écriture. Prix du fioul structurellement positifs (« prix négatif » hors périmètre amont, noté).
- Reçus : `marketOrderReceipts` indexés par `requestRef` ; une entrée par référence consommée ; les **400/409 n'écrivent aucun reçu** ; les refus sont consignés `rejected:true` (montant 0 pour la garde trésorerie). Registre final : 10 entrées.
- Aucun défaut bloquant : tous les refus portent un message exact, tous les débits/recettes sont exacts, zéro écriture orpheline, zéro double encaissement, relectures sans écriture.

## 9. Journal SHA

| SHA | Contenu |
|-----|---------|
| `bb08e18` | Baseline main (PR #47 fusionnée — J1-Carburant harnais + fiche) |
| _SHA harnais_ | Harnais J1-Extraction + présente fiche (branche `j1/extraction`, 2 fichiers) |
| _SHA fusion_ | Fusion sur main — CI « Compilation et tests » verte, squash (PR #_numéro_, 2026-12-17) |

## 10. Triage

- Rien en P0/P1/P2 : parcours conformes, comptage exact, débits/recettes exacts, idempotence complète, zéro écriture orpheline, zéro double encaissement, relectures sans écriture.
- « Prix négatif » (attendu du §2.2 point 4) : **noté hors périmètre amont** — la filière pétrolière garantit recette/fret positifs ; un scénario de prix négatif relèverait des marchés aval, pas de l'extraction.
- Suite J1 : **H₂** — un parcours par branche, un résultat attendu chacun (`docs/PLAN-SUITE.md` §2).
- File active harnais rejoués par bundle (Banque, Marchés, Minage, Agenda, J1-Lignes) : inchangée, sans revendication de jouabilité.