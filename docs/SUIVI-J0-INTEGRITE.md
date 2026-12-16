# Suivi J0 — Sauvegarde, horloge et reçus

**Piloté par :** Cassius / Ultron. **Contre-recette :** Aurelius / Jarvis (sur SHA exacts, PR #34 §3).
**Références :** `main` = `39e5956` · candidat PR #34 = `953fb30` (statuts corrigés, non fusionné ; V199 servi affiche encore l'ancienne feuille) · bundle `dist/server/index.js` reconstruit localement le 2026-12-16 22:10 : BUILD_VERSION `bf6e5e0bbf08eea8`, SHA256 `AC4E3D5A06C5AA33…`, ~13 Mo — non suivi par git ; empreinte établie, « build combiné » = ce SHA de bundle.
**Vocabulaire de preuve (PR #34) :** signalé → reproduit sur SHA exact → corrigé sur branche → recetté sur copie → publié et version vérifiée. « Déployé » ≠ « fusionné » ≠ « jouable ».

## 1. Baseline banc local — 2026-12-16, SHA `39e5956`, bundle `bf6e5e0bbf08eea8`

| Test | Résultat | Couverture constatée |
|---|---|---|
| `scripts/smoke-server.mjs` | **PASS** | Enrôlement TOTP, authentification, rejeu interdit, sessions, API filtrée, horloge serveur, achats concurrents, remise à zéro, journaux. |
| `scripts/audit-cold-restart.mjs` | **PASS** | Cinq processus séparés ; session et pause conservées ; emprunt et remboursement uniques ; relevé rapproché ; reprise unique de l'horloge active. |
| `scripts/smoke-fuel-receipt-status.mjs` | **PASS** | Reçu pétrole/fioul : attente / réception et encaissement attestés ; historique tronqué. |

Rejeu des trois tests sur le bundle reconstruit `bf6e5e0bbf08eea8` (2026-12-16 22:2x) : **3/3 PASS**, couvertures identiques.

Aucun incident J0 reproduit sur cette baseline : conformément au triage (PR #34 §3), les scénarios couverts sont notés ici plutôt que signalés ; un ticket GitHub ne sera ouvert que sur un échec reproduit sur SHA exact.

## 2. Matrice des conditions de sortie J0 (PR #34 §1)

Conditions : rejouer sur J622 et J646 en copie isolée + campagne avancée synthétique ; couvrir deux onglets, redémarrage, coupure avant et après commit, sauvegarde/restauration complète et retour arrière ; 0 perte d'état confirmé, 0 double débit, 0 avance d'horloge non demandée ; bilan P0/P1 D1 et plafonds prouvé sur le **build combiné**, pas déduit d'une ancienne branche.

| # | Scénario | État au 2026-12-16 | Preuve / reste à faire |
|---|---|---|---|
| J0-1 | Rejeu J622 et J646 en copie isolée | **Bloqué côté copies** — ces sauvegardes ne figurent pas dans le dépôt (grep vide) ; il faut les copies jetables fournies par Vincent. En attendant : campagne avancée synthétique (pattern `scripts/audit-campaign-90d.cjs`). | Attendre copies ; sinon campagne synthétique documentée. |
| J0-2 | Deux onglets sur la même partie | **PASS harnais S1** — création concurrente sur la même session : une seule création, caisse unique 57 968. | `scripts/e2e/j0-s1-sauvegardes.mjs` (bundle `bf6e5e0bbf08eea8`). |
| J0-3 | Redémarrage (processus + rechargement page) | **PASS harnais S2** — redémarrage de processus (nouvelle instance du worker, même base, même cookie) : session et pause conservées, horloge reprise sans saut involontaire ; rechargement de page = reconnexion côté serveur (cookie). Contrôle visuel navigateur : file J3. | `scripts/e2e/j0-s2-horloge.mjs` + `audit-cold-restart` (5 processus) PASS. |
| J0-4 | Coupure **après** commit (réponse perdue) | **PASS harnais S3** (`44302f4`) — bloc « coupure après commit » : état engagé cohérent (débit + reçu, +500 quotas) ; rejeu de la même référence après redémarrage simulé → aucune nouvelle écriture, même reçu ; collision `carbonSell` sur la même référence refusée. Contrôle flux propre : reçu == débit caisse (unité 1/100000 €). | `scripts/e2e/j0-s3-recus.mjs` (bundle `bf6e5e0bbf08eea8`). |
| J0-5 | Coupure **avant** commit | **PASS harnais S3** (`44302f4`) — bloc « coupure avant commit » : 0 écriture partielle (ligne identique), aucun reçu fantôme ; rejeu = débit unique (reçu −3 786 173 = Δcaisse × 100 000). Injection limitée aux écritures `mw_player` (les SELECT ne déclenchent pas la coupure). | `scripts/e2e/j0-s3-recus.mjs`. |
| J0-6 | Sauvegarde/restauration complète | **PASS harnais S1** — après retour arrière, ligne de sauvegarde identique octet-pour-octet à T1 ; reprise propre (HTTP 200, horloge ≥ T1). | `scripts/e2e/j0-s1-sauvegardes.mjs`. |
| J0-7 | Retour arrière (restauration d'une sauvegarde antérieure) | **PASS harnais S1** — écriture post-T1 annulée puis rejouée : campagne restaurée = campagne témoin (t 113, caisse, parcs, vitesse identiques). Sémantique documentée : l'horloge reprend de clock_at + temps écoulé réel (monde non figé) ; `mw_audit` append-only par conception. | `scripts/e2e/j0-s1-sauvegardes.mjs`. |
| J0-8 | Pause/vitesse maîtrisées, 0 avance d'horloge non demandée | **PASS harnais S2** — pause : 0 tick sur une heure réelle ; long écart réel : rattrapage borné (128 ticks/pas + shift 96 + bail, `worker/service.js` L96-115) ; reprise après redémarrage maîtrisée. OBSERVATION : vitesse 1 et 4 donnent la même avance courte mesurée — réactivité de la vitesse à confirmer contre `GRID.tick` (file J3, pas une condition de sortie J0). | `scripts/e2e/j0-s2-horloge.mjs`. |
| J0-9 | Bilan P0/P1 D1 et plafonds sur build combiné | **PASS harnais** — bilan rejoué sur le build combiné (`bf6e5e0bbf08eea8` / `AC4E3D5A06C5AA33…`) : baseline 3/3 (`smoke-server`, `audit-cold-restart`, `smoke-fuel-receipt-status`) + S1 + S2 + S3, tous PASS exit 0 sur ce bundle ; aucun incident J0 reproduit (triage PR #34 §3 : scénarios couverts notés, pas de ticket). | Bilan complet : ce tableau §2 + §4. |

## 3. Chantiers lancés (ordre J0 → J1, PR #34 §1)

- **S1 — Sauvegardes** : **livré côté banc** — harnais `scripts/e2e/j0-s1-sauvegardes.mjs` PASS (J0-2/J0-6/J0-7), campagnes jetables, bundle `bf6e5e0bbf08eea8`.
- **S2 — Horloge** : **livré côté banc** — harnais `scripts/e2e/j0-s2-horloge.mjs` PASS (J0-3/J0-8), bundle `bf6e5e0bbf08eea8`.
- **S3 — Reçus** : **livré côté banc** — harnais `scripts/e2e/j0-s3-recus.mjs` PASS (`44302f4`, J0-4/J0-5) ; `bank-line-receipts.mjs` et `market-action-idempotence.mjs` rejoués sur ce banc (PASS exit 0). Observations (défauts mineurs, notés et poursuivis) : (a) le worker laisse remonter l'erreur de sauvegarde comme exception non capturée — en prod Cloudflare le runtime la transforme en 500, reprise sûre par rejeu même référence ; (b) coexistence documentée de deux unités de reçu : `amountCents` = Δcaisse × 100 000 (1/100000 €, `worker/service.js` L1449, même convention que les câbles privés) pour le reçu marché, contre centimes pour le relevé bancaire.
- **File active (sans annoncer de jouabilité)** : Banque, Marchés, Minage, Agenda.
- **Ensuite, J1** : Conduite, lignes privées, carburant, extraction, H₂ (fiche `docs/SUIVI-J1-CONDUITE.md` à ouvrir au lancement ; plan complet de la suite : `docs/PLAN-SUITE.md`).

## 4. Journal des SHA

| Date | SHA | Sujet | Résultat |
|---|---|---|---|
| 2026-12-16 | `39e5956` | Baseline J0 banc local | 3 tests PASS (tableau §1) |
| 2026-12-16 | `f5e134c` | Fiche de suivi J0 ouverte | Cette fiche |
| 2026-12-16 | `89ca1ec` | Harnais J0-S1 sauvegardes + fiche mise à jour | PASS J0-2/J0-6/J0-7 ; baseline 3/3 rejouée sur `bf6e5e0bbf08eea8` |
| 2026-12-16 | `9f00d93` | Harnais J0-S2 horloge + fiche mise à jour | PASS J0-3/J0-8 ; observation vitesse à confirmer (file J3) |
| 2026-12-16 | `44302f4` | Harnais J0-S3 reçus (coupures avant/après commit sur `mw_player`) | PASS J0-4/J0-5 + contrôle flux propre ; bilan J0-9 rejoué sur le build combiné |
| 2026-12-16 | `9fbc241` | PR #36 fusionnée sur main (S1+S2+S3, CI verte `ff43d56`) | J0 livré côté banc ; J0-1 toujours bloqué côté copies ; plan de la suite : `docs/PLAN-SUITE.md` |

*Les SHA correctifs seront ajoutés ici au fur et à mesure, avec campagne jetable, résultat avant/après et liens de preuve (PR #34, exécution demandée §2).*