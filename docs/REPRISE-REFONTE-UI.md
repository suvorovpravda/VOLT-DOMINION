# Reprise — Refonte DA Volt Dominion (fiche unique versionnée)

**Dernière mise à jour :** 2026-12-16 — PR #28 fusionnée dans `refonte-ui` (merge `0863856`) : rejeu du banc axe-core — témoin (avant refonte, `aed9ab2`) 72 violations → fusionnée **0 violation sur 12 visites**. Contraste AA re-mesuré post-merge sur build `dc0c74e75500bb12` : **0 échec sur 9 écrans × 2 skins** (2 954 vérifications), Atlas / Marchés / Minage / Agenda inclus. **Parcours Conduite complet démontré** — calibration spot : comparaison → devis sans débit → confirmation explicite → reçu serveur → effet persisté (§6).

## 1. Référence maquette validée (versionnée dans ce dépôt)

| Maquette | Chemin dépôt | SHA-256 | Taille |
|---|---|---|---|
| Structure Conduite « FIGÉE » | `docs/maquettes/maquette-conduite-FIGEE-2026-12-15.html` | `210316DBC43D8301D80A158E4C75347ED887BE2160A5C97F876C98E3DC758C6A` | 57 117 o |
| DA cyan/violet « témoin AA » | `docs/maquettes/pilotage-cyan-aa.html` | `5F9D66CE35D923DD1446DD0AA2BE891B599825DA8DCFE88E4C4E79B8F1363312` | 38 332 o |

- Aperçu maquette : ouvrir le fichier dans un navigateur (statique, sans serveur) — voir `docs/maquettes/README.md`.
- Source externe d'origine (avant refonte) : `C:\Users\Utilisateur\Documents\Strata\Workspace\VD-MODERNISATION-2026-12-15\` — contenu identique, miroir versionné dans `docs/maquettes/`.

## 2. Branche, build, aperçu

- **Branche de refonte :** `refonte-ui` (à partir de `main` @ `aed9ab2`) → `origin` = dépôt privé `suvorovpravda/VOLT-DOMINION`. PR #28 (banc a11y + correctifs structurels) fusionnée le 2026-12-16 (merge `0863856`). Correctif moteur OPA/fusion comptabilité (PR #26, commit `4dd31e8` — prêts à terme et dette de sauvetage préservés après fusion de contrôle, grand livre réconcilié sur la fenêtre de 90 jours) repris le 2026-12-16 par merge sans conflit ; recettes smoke `smoke-restructuring` et `smoke-lot6-ppa` exécutées sur le code fusionné : **PASS, exit 0**. Hors périmètre DA — consigné pour la traçabilité de la branche ; le build d'aperçu servi (`dc0c74e75500bb12`) reste inchangé côté UI (merge moteur seul). **Aucun déploiement** : la colonne « En ligne » reste « non » tant qu'aucun build n'est identifié comme servi.
- **Build réellement servi (aperçu local) :** `dist/server/index.js` (ignoré par git), rebuild du 2026-12-16 **après correctif landmark du slice 6 (onglets Administration)** ; identifiant de bundle courant `style.css?v=5c9ccd4e0fea77b0` (builds intermédiaires des slices 1–5 et des correctifs structurels : `a43a6642f39953f9`, `cfc5c2a200b307d4`, `53e5eba0a4b010e6`, `1685755cc5bbcafd`, `32a41ce1294119e2`, `ac80651632cf5819`, cf. §5). Le serveur d'aperçu (:8787) importe le worker au démarrage — redémarré après chaque rebuild ; vérifié : la page servie porte `5c9ccd4e0fea77b0`. Correctifs CSS vérifiés dans la page servie (style calculé `background: rgb(14,22,38)` sur `.project-aid-card`).
- **Aperçu isolé :** `scripts/e2e/preview-server.mjs` — D1 SQLite `:memory:`, partie fraîche J1, cookie de session injecté. **Jamais la sauvegarde réelle.**

## 3. Palette de référence (jetons DA, AA)

- surfaces : fond `#04070d`, panneau `#0b1220`, panneau2 `#0e1626`, bordure `#1f2d47`
- texte : principal `#e6edf6`, secondaire `#9fb0c8`, tertiaire `#7b8da5`
- accents (guident le regard, n'écrivent pas l'essentiel) : cyan `#22d3ee` / `#7df3ff`, violet `#a78bfa`
- états métier : bien `#3ddc97`, alerte `#f5b84d`, refus `#f76d6d`, info `#5ea2f7` — toujours doublés d'un texte/icône, jamais couleur seule.
- **Note :** aucun thème clair n'existe côté client — « clair et sombre » = deux skins sombres (mac / ubuntu, via `localStorage["volt-appearance"]`). Ne pas inventer un thème clair en silence.

## 4. Statut par écran

| Écran | Maquette validée | Intégré | Raccordé moteur | Testé | En ligne | Défaut restant | Prochaine action |
|---|---|---|---|---|---|---|---|
| Bureau + navigation | pilotage-cyan-aa | partiel (shell os) | oui (worker) | post-merge : page d'accueil 39 vérifs 0 échec, hub de jeu `#poste-overview` 105/0 (mac), 82/0 (ubuntu) — 1280 px | non | — | étendre l'audit aux fenêtres OS |
| Conduite | FIGEE conduite | partiel (parcours raccordé sur structure actuelle) | oui (devis/reçu moteur) | post-merge AA : 226 vérifs 0 échec (mac) / 203/0 (ubuntu) ; banc axe-core PR #28 : 0 violation ; **parcours complet démontré** — calibration spot : reçu serveur + effet persisté (§6) | non | layout FIGEE non porté sur `#game` ; devis réparation verrouillés par l'usure (≥ 25 %) | porter le layout FIGEE ; démontrer le devis réparation sur partie avancée |
| Banque | — | oui (V197 navy + « papier » V183 neutralisé) | oui | post-merge AA : 183 vérifs 0 échec (mac) / 160/0 (ubuntu) — preuves `04-banque-navy-0-fails.png` (avant merge) + `contrast-audit-postmerge-2026-12-16.json` ; slice 5 : 10 onglets × 2 skins, banc strict `bank-tabs-run.cjs` — 0 échec contraste + 0 violation axe (§5) | non | — | étendre l'audit aux panneaux profonds des onglets (J2+) |
| Administration | — | oui (V197 navy + project-aid navy) | oui | post-merge AA : 425 vérifs 0 échec (mac) / 402/0 (ubuntu) — preuves `05-admin-projects-navy-0-fails.png` (avant merge) + `contrast-audit-postmerge-2026-12-16.json` ; slice 6 : 5 onglets Administration × 2 skins, banc strict `admin-tabs-run.cjs` — 0 échec contraste + 0 violation axe après correctif landmark `#vd-admin-collectivities` (§5) | non | — | étendre l'audit aux panneaux profonds des onglets Admin (dossier projet, offres — J2+) |
| Marchés | — | oui (slice 1 DA : §9 theme-cyan-aa — navy markets, accent cyan, jetons pilot alignés Banque) | oui | slice 1 (build `a43a6642f39953f9`) : 205 vérifs 0 échec (mac) · 182/0 (ubuntu) — preuves `10-marches-avant.png` / `13-marches-apres-navy.png` | non | — | étendre la DA aux autres marchés (profondeurs J2+ : ct-offer, bench-table, intel-*) |
| Minage | — | oui (slice 2 DA : §10 theme-cyan-aa — navy mining, accent cyan, jetons --mine-* réorientés) | oui | slice 2 (build `cfc5c2a200b307d4`) : 88 vérifs 0 échec (mac) · 65/0 (ubuntu) — preuves `11-minage-avant.png` / `14-minage-apres-navy.png` | non | — | étendre la DA aux profondeurs minage (mine-console, profit-panel, lot-index) |
| Atlas | — | oui (slice 3 DA : §11 theme-cyan-aa — chrome atlas navy, jetons pilot surchargés, états carte DA) | oui | slice 3 (build `53e5eba0a4b010e6`) : 205 vérifs 0 échec (mac) · 182/0 (ubuntu) — preuves `09-atlas-avant.png` / `15-atlas-apres-navy.png` | non | — | étendre la DA aux panneaux profonds (comparaison, périmètre, inspecteur) |
| Agenda | — | oui (slice 4 DA : §12 theme-cyan-aa — agenda violet DA, cartes navy, calendrier DA) | oui | slice 4 (build `1685755cc5bbcafd`) : 93 vérifs 0 échec (mac) · 70/0 (ubuntu) — preuve `16-agenda-apres-navy.png` | non | — | — |

> Défauts a11y **structurels** relevés par axe-core (§5) — sémantique `dl`, headings, landmarks, ARIA — indépendants de la DA. PR #28 les a corrigés sur Conduite/Opérateur (banc : 0 violation) ; la passe dédiée Banque/Admin (h1 masqué, ordre des titres, landmarks) est faite — banc `scripts/a11y/structure-run.cjs` : **0 violation en strict, 8/8 exécutions** (§5, build `32a41ce1294119e2`). Les familles « incomplete » restantes (`aria-allowed-role`, `aria-prohibited-attr`, `color-contrast`) sont couvertes par les bancs contraste et conduite existants. Les 10 onglets Banque sont ensuite audités un par un (slice 5) : banc `scripts/a11y/bank-tabs-run.cjs` en strict — 20/20 exécutions vertes (contraste + axe), §5. Les 5 onglets Administration restants suivent (slice 6) : banc `scripts/a11y/admin-tabs-run.cjs` — 10/10 exécutions vertes après correction du landmark `#vd-admin-collectivities` (`aside` → `section` nommée), §5.

## 5. Porte contraste WCAG AA — résultats du 2026-12-16

Méthode : `scripts/e2e/contrast-audit.page.js` (injecté via `window.__auditVD()`, disparaît au rechargement) — luminance réelle sur le fond sous le texte (composition alpha, dégradés en pire-cas, opacité des ancêtres) ; seuils 4,5:1 texte courant, 3:1 grand texte + contrôles UI. Sous-arbres `aria-hidden="true"` ignorés (filigranes décoratifs, ex. `.mkt-banner-id` — correctif `aae5254`). Rejeu post-merge : pilote Playwright, Chromium 145.0.7632.6, viewport 1280×800, navigation `window.pcGo`, skin via `localStorage["volt-appearance"]` + rechargement.

Rejeu post-merge (build `dc0c74e75500bb12`, 2026-12-16) — **2 954 vérifications, 0 échec** :

| Écran | Skin mac | Skin ubuntu |
|---|---|---|
| Page d'accueil campagne | 39 vérifs / 0 échec | 39 / 0 |
| Hub de jeu (`#poste-overview`) | 105 / 0 | 82 / 0 |
| Conduite (`#poste-ops`) | 226 / 0 | 203 / 0 |
| Banque (`#poste-market`) | 183 / 0 | 160 / 0 |
| Administration (`#poste-projects`) | 425 / 0 | 402 / 0 |
| Atlas (`#poste-map`) | 205 / 0 | 182 / 0 |
| Minage (`#poste-mining`) | 88 / 0 | 65 / 0 |
| Marchés (`#poste-fuels`) | 205 / 0 | 182 / 0 |
| Agenda (`#poste-agenda`) | 93 / 0 | 70 / 0 |

Historique (mesures d'avant merge, build `a087cef81b4c67ac`) : Accueil/hub 112/0 · 89/0 ; Conduite 237/0 · 215/0 ; Banque 194/0 · 171/0 ; Administration 436/0 · 413/0 (dont 18 échecs avant neutralisation du « light theme » V183). Le nombre de nœuds vérifiés varie selon build et viewport ; l'invariant est 0 échec.

Rejeu slice 1 DA Marchés (build `a43a6642f39953f9`, 2026-12-16) — pilote nommé `scripts/a11y/contrast-run.cjs` (écran × skin, JSON, exit 1 si échec) : Marchés 205/0 (mac) · 182/0 (ubuntu) ; hub témoin 105/0 · 82/0. Invariant conservé : 0 échec.

Rejeu slice 2 DA Minage (build `cfc5c2a200b307d4`, 2026-12-16) — Minage 88/0 (mac) · 65/0 (ubuntu). Invariant conservé : 0 échec.

Rejeu slice 3 DA Atlas (build `53e5eba0a4b010e6`, 2026-12-16) — Atlas 205/0 (mac) · 182/0 (ubuntu). Invariant conservé : 0 échec.

Rejeu slice 4 DA Agenda (build `1685755cc5bbcafd`, 2026-12-16) — Agenda 93/0 (mac) · 70/0 (ubuntu). Invariant conservé : 0 échec. Les quatre vues legacy (Marchés, Minage, Atlas, Agenda) sont étendues à la DA.

Racines identifiées et corrigées :
1. `web/ui/desktop-pilot.css` — « light theme » V183 du bureau d'aide projet (cartes `#fff`, libellés hérités `#9fb0c8` → 2,2:1) : 18 échecs AA sur `#poste-projects`. Bloc neutralisé, règles structurelles conservées.
2. `web/ui/player-finish.css` — thème clair V183 complet Banque/Admin (`#F5F7FA`, jetons `--vd-ui-*` clairs) : jusqu'à 81 échecs sur `#poste-market`. Couleurs claires neutralisées ; seules les déclarations structurelles restent (original conservé dans l'historique git).
3. Tokens bureau `--pilot-*` (Banque/Admin) et tons de la barre vitale conçus pour fond clair → migrés en navy (`#0B1120` / `#111827` ; tons vitaux `#fbbf86` / `#72e6b1` / `#a8ccff` AA sur `#121b2b`).
4. `web/atlas/theme-cyan-aa.css` (chargée en dernier) : règle navy `.project-aid-card` / `.project-aid-board` → `#0e1626` ; `:focus-visible` `#7df3ff` (l'ancien `#174b82` était à 2,1:1 sur navy) ; `.vd-desk-nav-mark{color:inherit}` dans les boutons sélectionnés (cyan sur cyan = 1,4:1).

Rationale : les maquettes approuvées sont sombres et l'intention V197 est navy (« bat le papier ») — neutraliser l'héritage clair V183 complète la conversion sombre, ce n'est pas une régression.

Preuves : `docs/preuves/refonte-ui-2026-12-16/` — `00`–`03` = état avant correctifs (mac), `04` Banque navy 0 échec, `05` Administration navy 0 échec, `06` calibration spot : tableau comparatif + « Déjà actif », `07` calibration spot : reçu serveur. Post-merge : `contrast-audit-postmerge-2026-12-16.json` (9 écrans × 2 skins, 0 échec) et `axe-recette-rejeu-2026-12-16.json` (résumé du banc axe, ci-dessous).

### Audit complémentaire axe-core 4.10.2 (2026-12-16)

Lancé sur les 4 vues (partie fraîche, build `?v=a087cef81b4c67ac`). Méthode : injection par interception réseau same-origin (la CSP du jeu impose `script-src 'self'`, d'où `page.route` qui sert `axe.min.js` local sous `http://localhost:8787/axe.min.js`). Rapport complet : `docs/preuves/refonte-ui-2026-12-16/axe-audit-2026-12-16.json`.

- **Aucune violation de contraste par axe.** Les nodes sur dégradés/opacité/fond complexe sont classés « incomplete » (indécidables pour l'algo axe) : 32 (accueil), 57 (conduite), 38 (banque), 38 (admin). Ils sont couverts par l'audit maison ci-dessus (pire-cas alpha) → 0 échec. Les deux méthodes concordent.
- Violations **structurelles** relevées (hors périmètre contraste) : `definition-list` + `dlitem` sur `.vd-desk-kpi-grid` / `.vd-c7-box` ; `landmark-complementary-is-top-level` sur `.hub-home-card` / `.stack` ; `heading-order` + `page-has-heading-one` sur Banque/Admin ; `aria-prohibited-attr` sur `#vd-work-toolbar` / `.vd-lot2-toolbar` ; `aria-allowed-role` sur `#volt-update` / `.station-transcript`. Les familles relevées sur Conduite/Opérateur sont corrigées par PR #28 (banc ci-dessous : 0 violation) ; l'état Banque/Admin n'est pas re-mesuré par ce banc — passe dédiée plus tard.

### Rejeu du banc axe-core après fusion PR #28 (2026-12-16)

Véhicule : `scripts/a11y/conduite.cjs` (PR #28) — 12 visites : `#poste-ops` + `#poste-operator` × skins mac/ubuntu × largeurs 960/1280/1440. axe-core 4.10.3 servi en script same-origin par interception réseau (CSP du jeu : `script-src 'self'`). Assertions : 0 violation, 0 erreur JS, 0 mutation interdite, SQLite inchangée.

| Côté | Commit | Build | Résultat |
|---|---|---|---|
| Témoin (avant refonte) | `aed9ab2` | `a170cf04a456bdcd` | **exit 1 — 72 nœuds en violation** : `definition-list` 12, `dlitem` 12, `landmark-complementary-is-top-level` 6, `color-contrast` 42 |
| Fusionnée (PR #28) | `0863856` | `dc0c74e75500bb12` | **exit 0 — 0 violation**, 0 erreur JS, 0 mutation interdite |

Indécidables pour axe (bucket « incomplete », couverts par l'audit maison à 0 échec) : `color-contrast` 574 nœuds, `aria-prohibited-attr` 24, `aria-allowed-role` 18. Preuve compacte : `docs/preuves/refonte-ui-2026-12-16/axe-recette-rejeu-2026-12-16.json` — les rapports bruts (~8,8 Mo × 2) ne sont pas versionnés ; leur SHA-256 et leur taille y sont consignés. Environnement : Node v24.12.0, Playwright 1.58.2, Chromium 145.0.7632.6, axe-core 4.10.3.

### Correctifs structurels a11y Banque/Admin (2026-12-16)

Passe dédiée aux défauts structurels relevés par l'audit axe-core (ci-dessus) — hors DA, hors contraste :

- `web/ui/shell.js` — h1 visuellement masqué (`#vd-desk-h1`, classe `.os-visually-hidden`) alimenté par le titre de l'application → règle `page-has-heading-one` satisfaite sur toutes les fenêtres OS (Conduite conservant son h1 visible).
- `web/atlas/bank-portal.js` — 4 sous-titres de cartes `h4` → `h3` (« Point bas à J+30 », tuiles « À N jours simulés », grille J+7/J+30) → ordre des titres rétabli ; le bilan « Actifs » reste `h4` sous sa carte `h3` (hiérarchie volontaire).
- `web/atlas/empire-ui.js` — 3 titres `h4` → `h3` (« Ton groupe », « Concurrents », « Marchés pris par les concurrents ») + `role="region"` et `aria-label` sur les deux `<aside>` → `landmark-complementary-is-top-level` résolu sans toucher au CSS (les sélecteurs `aside` existants sont préservés).
- Banc dédié : `scripts/a11y/structure-run.cjs` — 4 routes Banque/Admin × skins mac/ubuntu, axe-core 4.10.3 servi same-origin (CSP du jeu), campagne jetable en mémoire, écritures bloquées, `VD_A11Y_STRICT=1` → exit 1 sur violation. **8/8 exécutions : 0 violation** (build `32a41ce1294119e2`). Restent en « incomplete » : `aria-allowed-role`, `aria-prohibited-attr`, `color-contrast` — couverts par les bancs contraste/conduite.
- Rejeu contraste après correctifs (build `32a41ce1294119e2`) : hub 105/0 · 82/0 ; Atlas 205/0 · 182/0 ; Marchés 205/0 · 182/0 ; Minage 88/0 · 65/0 ; Agenda 93/0 · 70/0 — invariant 0 échec conservé malgré le changement de niveau des titres. Banc conduite : 0 violation. Régression largeur bureau (synthétique) : 30 cas, exit 0.
- Captures : `17-banque-h3-mac.png`, `18-releve-h3-mac.png`, `19-admin-h3-ubuntu.png`, `20-offres-h3-ubuntu.png` (pilote `scripts/a11y/shot-preuves.cjs`, même harnais jetable).
- Harnais smoke VM : 42 fichiers réalignés sur l'ordre canonique des 45 fichiers moteur de `scripts/build.py` — les références croisées introduites par les évolutions moteur récentes (`prospectView`, `NUCLEAR_ADV`, `MIX7`… cassaient le chargement en contexte VM) — et `structuredClone` fourni aux contextes VM. **35/42 verts.** Les 7 restants sont en dérive avec le moteur, hors périmètre refonte UI : `surge` absent du code (smoke-staff), patch texte périmé de `grid.js` (smoke-gas-surplus), dépendance `$` de market-retours (smoke-contract-desk), 4 assertions de comportement (smoke-campaign, smoke-mining, smoke-live-assets, smoke-plant-diagnosis) — à trancher côté moteur.

### Audit des onglets Banque restants — slice 5 (2026-12-16)

Banc dédié : `scripts/a11y/bank-tabs-run.cjs` — 10 onglets (`#poste-market/<part>`) × skins mac/ubuntu, harnais jetable (campagne en mémoire, écritures bloquées hors lecture `/api/play`), axe-core 4.10.3 servi same-origin (CSP du jeu), `VD_A11Y_STRICT=1` → exit 1 sur échec contraste ou violation axe. Rapport : `docs/preuves/refonte-ui-2026-12-16/bank-tabs-strict-2026-12-16.json`.

Premier passage (build `32a41ce1294119e2`) : 8 onglets propres d'emblée ; deux constats sur Credit et Immobilier :

1. **Credit — bouton désactivé signalé à tort.** « Demander un crédit d'investissement » est `disabled` (trésorerie insuffisante) et stylé opacité .52 → ratio recomposé 3,23 < 4,5. WCAG 1.4.3 exempte le texte des composants d'interface inactifs — même sémantique qu'axe-core `color-contrast`, qui ignore les éléments disabled. Correctif côté audit : `scripts/e2e/contrast-audit.page.js` saute désormais `button/input/select/textarea/optgroup/option/fieldset:disabled` et `[aria-disabled="true"]`. Le bouton n'est pas restylé : l'aspect délavé est l'affordance « désactivé » voulu.
2. **Immobilier — ordre des titres (axe `heading-order`).** Tuiles d'options en `h4` sous carte `h2` (saut de niveau), puis `h5` « Paiement différé ». `web/atlas/bank-portal.js` : tuiles `h4` → `h3`, « Paiement différé » `h5` → `h4`. Aucun CSS tag-dépendant touché (`.bank-refi-option h4` ne fait que des marges ; `.vd-bank-property-grid` ne cible pas les titres).

Rejeu strict (build `ac80651632cf5819`) : **20/20 exécutions vertes** — contraste vérifiés/échecs par onglet (mac · ubuntu) : Synthèse 183/0 · 160/0 ; Relevé 182/0 · 159/0 ; Crédits 214/0 · 191/0 ; Redressement 85/0 · 62/0 ; Garanties 175/0 · 152/0 ; Immobilier 185/0 · 162/0 ; Messagerie 83/0 · 60/0 ; Conformité 147/0 · 124/0 ; Autres banques 473/0 · 450/0 ; RH & TVA 113/0 · 90/0. **0 violation axe × 20.** `aria-current="page"` confirmé sur l'onglet actif des 10 onglets (le sélecteur du banc initial `.bank-tab` était faux — le marqueur est `data-a="bank-tab"` ; le surlignage visuel vient de `.vd-bank-nav button[aria-current]`). Rejeu du banc contraste principal après le changement d'audit : hub 105/0 · 82/0, Marchés 205/0 · 182/0 — l'exemption ne retire que des faux positifs, invariant 0 échec conservé.

Preuves : `21-credit-bouton-desactive-mac.png` (bouton désactivé visible — défilement interne du conteneur, `shot-preuves.cjs` étendu d'un drapeau de défilement), `22-propriete-titres-h3-mac.png` (tuiles en `h3`).

### Audit des onglets Administration — slice 6 (2026-12-16)

Banc dédié : `scripts/a11y/admin-tabs-run.cjs` (calqué sur `bank-tabs-run.cjs`) — 5 onglets Administration du registre (`#poste-projects/files|opportunities|mining|municipal`, `#poste-tenders`) × skins mac/ubuntu, même harnais jetable (campagne en mémoire, écritures bloquées hors lecture `/api/play`), axe-core same-origin, `VD_A11Y_STRICT=1`. Marqueur d'onglet actif : `data-ui-module` + `aria-current="page"` (registre manifest-driven, `web/ui/registry.js`). Rapport : `docs/preuves/refonte-ui-2026-12-16/admin-tabs-strict-2026-12-16.json`.

Premier passage strict : contraste **0 échec × 10** (Dossiers actifs 455/0 · 432/0 ; Opportunités 114/0 · 91/0 ; Projets de minage 86/0 · 63/0 ; Collectivités 208/0 · 185/0 ; Appels d'offres 181/0 · 158/0 — mac · ubuntu), mais **1 violation axe × 2** (mac + ubuntu) sur Collectivités : `landmark-complementary-is-top-level` sur `<aside id="vd-admin-collectivities">` — l'`aside` (landmark complementary) est imbriqué dans `section.vd-desktop-layout[aria-label="Fenêtre métier"]` (landmark region). Sur cet onglet la colonne est le contenu principal (la pile principale est masquée) : « complementary » était sémantiquement faux de toute façon.

Correctif : `web/atlas/project-dossier.js` — `<aside class="stack" id="vd-admin-collectivities">` → `<section … aria-label="Aides et collectivités">` (landmark region nommé, imbriquer légal ; navigable clavier/SR). `web/style.css` — sélecteur `.layout aside .row b` dupliqué en `.layout #vd-admin-collectivities .row b` pour préserver `white-space:nowrap` après changement de balise. L'ancre `pcAnchors.projects.municipal = "#vd-admin-collectivities"` (sélecteur d'id, tag-indépendant) et le saut de focus `pcJumpSection` (focus du premier titre de la section ancrée) restent valables — le liseré `:focus-visible` visible sur les captures 23/24 est cette gestion de focus existante et légitime, pas un défaut.

Rejeu strict (build `5c9ccd4e0fea77b0`) : **10/10 exécutions vertes** — 0 échec contraste, **0 violation axe**. Rejeu du banc Banque sur le même bundle : **20/20 vertes** ; banc contraste principal inchangé : hub 105/0 · 82/0, Marchés 205/0 · 182/0 — invariants conservés.

Preuves : `23-collectivites-section-mac.png`, `24-collectivites-section-ubuntu.png` (colonne Collectivités en `section` nommée, cartes « Calendrier des aides » et « Collectivités »). Sonde jetable `probe-admin-landmark.cjs` (chaîne d'ancêtres du landmark) supprimée avant commit. Les entrées registre « Aides & subventions » et « Archives » ne sont pas des onglets : ce sont des raccourcis de défilement (`web/ui/shell.js`) vers `#poste-projects/municipal` et `#poste-projects/files` — couverts par le présent audit.

### Audit UI intégral du registre — slice 7 (2026-12-16)

Banc intégré : `scripts/a11y/full-audit-run.cjs` — les 64 modules du registre × 2 skins (mac/ubuntu) = 128 visites à 1440 px, harnais jetable (campagne en mémoire, écritures bloquées hors lecture), axe-core 4.10.3 same-origin + audit contraste maison, manifeste et empreinte du bundle lus dans `dist/server/index.js`. `VD_A11Y_STRICT=1` → exit 1 sur erreur de visite, rendu vide, échec contraste ou violation axe. Rapports versionnés : `docs/preuves/refonte-ui-2026-12-16/full-audit-pre-2026-12-16.json` (91,7 Ko) et `full-audit-strict-2026-12-16.json` (79,5 Ko). Sonde de défauts ponctuelle : `scripts/a11y/defect-probe.cjs`.

Premier passage (build `5c9ccd4e0fea77b0`) : 128 visites, 22 091 paires de contraste / **2 échecs**, **34 violations axe**, **2 rendus vides** — `landmark-complementary-is-top-level` × 26, `heading-order` × 6, `landmark-unique` × 2 (mining-networks), contraste `markets.carbon` (`div.carbon-account > strong` : 1,27:1 mac · 1,21:1 ubuntu, besoin 4,5:1), et la surface Archives — sauvegardes jamais rendue en banc (`#viewpanel` masqué, timeout 20 s × 2 skins).

Correctifs :

- **Contraste** : `web/atlas/graphite.css` — `.carbon-head .carbon-account strong` ajouté à la liste des couleurs claires `#edf9f0` (les deux skins).
- **Ordre des titres** : `web/atlas/gpu-compute.js` (5 × h4 → h3) ; `web/atlas/market-retours.js` — `vdMarketReadBrief(clé, niveau)` paramétré (h3 par défaut sous le h2 de page, h2 pour la carte « Matériaux de construction ») ; `web/atlas/terminals.js` — briefing carbone en h2.
- **Landmarks** : 18 `<aside>` → `<section>` (campaign ×2, connections, empire-ui ×3, market-observatory, market-retours ×2, mining-rd, mining-room ×2, terminals, client.js ×2, lot4-infrastructure ×2, xch-market) ; `web/atlas/compute-network.js` — aria-label dupliqué retiré sur la section portfolio (`landmark-unique` × 2). Sélecteurs alignés : `desktop-pilot.css`, `europe.css`, `atlas-revue.css` (`aside.stack` → `:is(aside,section).stack`), `europe.js` (×3), `lot3.css`, `style.css` (nowrap). Les `<aside>` restants (shell, consult-rail, `role="region"`, vues legacy non visitées) ne sont pas signalés par le banc : inchangés.
- **Banc** : attente dédiée `#vd-work-saves` pour la surface Archives — sauvegardes (rendu vide corrigé).

Rejeu strict (build `d2d8085c782a8772`) : **128/128 vertes, exit 0** — 22 228 paires de contraste / **0 échec**, **0 violation axe**, 0 erreur JS, 0 rendu vide (texte minimum 258 caractères), aucune écriture interdite détectée. Archives — sauvegardes rendues sur les deux skins (contraste 82/0 · 55/0).

Rejeu aux largeurs **960 et 1280 px** (build `d2d8085c782a8772`, 128 visites par largeur, mêmes conditions que le rejeu 1440) : **0 débordement horizontal, 0 échec de contraste, 0 violation axe, 0 erreur JS, 0 rendu vide, 0 écriture interdite** aux deux largeurs. Le banc mesure désormais `overflowPx` (`document.documentElement.scrollWidth − clientWidth`, rapporté par visite et agrégé dans la ligne de synthèse `DEBORDS`). Rapports versionnés : `docs/preuves/refonte-ui-2026-12-16/full-audit-960-2026-12-16.json` et `full-audit-1280-2026-12-16.json` (82 723 o chacun). Les trois largeurs exigées (960/1280/1440) sont couvertes et vertes ; tous les compteurs d'échec du filtre strict sont à zéro sur les trois.

Restent « à vérifier » : contrôle visuel manuel des zones de contraste ; buckets « incomplete » d'axe (`aria-allowed-role`, `aria-prohibited-attr`, `color-contrast`) indécidables par axe — couverts par l'audit contraste maison à 0 échec. Récapitulatif distinct Confirmer/Annuler : intégré, contre-prouvé en navigateur et re-bancé à la suite (§6 et sous-section ci-dessous). Parcours en campagne avancée (verrous usure + horloge réelle) : réalisé et contre-prouvé en navigateur (lot8, §6 ci-dessous).

### Récapitulatif Confirmer/Annuler — rejeu strict 1440 px (build `197d2abb5f014f9b`, 2026-12-16)

Intégration du récapitulatif distinct Confirmer/Annuler du parcours Conduite (`web/ui/diagnostic.js`, `web/client.js`) puis rejeu intégral du banc strict : **128/128 visites vertes, exit 0** — 22 228 paires de contraste / **0 échec**, **0 violation axe**, 0 erreur JS, 0 visite en échec, 0 débordement, 0 rendu vide (texte minimum 258 caractères). Compteurs strictement identiques au rejeu `d2d8085c782a8772` : la refonte du flux spot ne régresse aucun des 64 modules × 2 skins. Rapport : `docs/preuves/refonte-ui-2026-12-16/full-audit-strict-recap-2026-12-16.json`.

## 6. Premier parcours jouable — Conduite (« écart → cause → comparaison → devis → confirmation → reçu »)

**Parcours complet démontré** en aperçu live (2026-12-16, partie fraîche J1, horloge à t=0), depuis la vue usine `#poste-plant` :

1. **« Écart → cause » : JOUABLE.** « Ouvrir le diagnostic » → rapport lecture seule `ANALYSE / LECTURE SEULE` : réseau au relevé (public servi, déficit, prix d'import), bilan par secteur raccordé, postes à examiner, pas mesurés.
2. **« Comparaison des solutions » : JOUABLE.** Vue usine → « Simuler et calibrer le plafond » → modal « Calibrer le plafond d'effacement spot ». « Simuler une heure » (`spotSimulate`) rejoue les 12 prochains pas sur des copies et dresse le tableau comparatif : plafond / gain de caisse vs référence / MWh effacés par secteur (recharge, minage, PPA) / surcoût pénalités PPA / desserte publique / consigne. Candidats par défaut = spot ± 25 €/MWh (ici 3 et 53).
3. **« Devis sans débit » : VÉRIFIÉ.** Le modal précise « Aucun ordre n'est envoyé par la simulation » ; statut : « Projection terminée. Aucune consigne appliquée. » — aucun mouvement de caisse, aucune consigne.
4. **« Confirmation explicite » : JOUABLE via récapitulatif distinct (2026-12-16).** « Appliquer » par ligne n'envoie plus rien directement : il ouvre le « Récapitulatif de la consigne spot » dans le même dialogue — plafond retenu, gain de caisse vs référence, MWh effacés par secteur, surcoût pénalités PPA, desserte publique, garde du devis (révision + portée) — avec **Confirmer l'ordre** / **Annuler**. Après le repeint, le focus se pose sur « Confirmer l'ordre ». **Annuler ou Échap** referme le récapitulatif, rend le devis, renvoie le focus sur le bouton « Appliquer » du même plafond et n'envoie **aucun ordre** (base inchangée). **Confirmer** envoie alors l'ordre avec une référence unique (`requestRef` UUID + garde révision/portée) ; toute projection périmée reste refusée (« Consigne refusée. Recalcule la projection. »).
5. **« Reçu » : VÉRIFIÉ.** « Plafond enregistré : 3 €/MWh. Reçu serveur 59851bc9. » puis une seconde confirmation « Plafond enregistré : 53 €/MWh. Reçu serveur 998bfce3. » — un reçu en attente se reprend via « Reprendre la confirmation précédente » (idempotence).
6. **« Effet réel » : VÉRIFIÉ.** Re-simulation : la ligne 3 €/MWh passe à « Déjà actif » — le plafond est enregistré côté Worker et devient la référence des projections suivantes.

**Contre-preuve navigateur étendue au récapitulatif (2026-12-16, build `197d2abb5f014f9b`) :** `scripts/e2e/lot7-diagnostic-browser.cjs` couvre désormais le cycle complet — ouverture du récapitulatif (focus sur « Confirmer l'ordre », 0 `spotApply`, base inchangée), **Annuler** (devis conservé, focus renvoyé sur le bouton du même plafond, 0 envoi), **Échap** (dialogue ouvert, devis conservé, focus renvoyé, 0 envoi), **Confirmer** avec réponse perdue simulée (« Reçu non vérifié », commit serveur effectif : révision +1, plafond appliqué), puis reprise avec la **même référence** (« Reçu serveur », aucun second commit, exactement deux appels `spotApply` à référence égale). Captures : `docs/preuves/refonte-ui-2026-12-16/03b-conduite-recapitulatif.png`, `03c-conduite-annulation.png`, `04-conduite-recu.png`. Résultat du test : `recapCancelNoOrder:true`, `singleCommitAfterLostResponse:true`, 0 erreur JS, intégrité SQLite `ok`.

**Observation honnête (partie fraîche) :** la grille J1 équilibrée donne « MWh effacés » = 0 et « Gain de caisse » = 0,00 € pour les deux candidats — c'est la vérité du scénario, pas un défaut de flux. **Scénario tendu démontré (lot8, 2026-12-16) :** campagne avancée (usure 42 %, échange 180 €/MWh) → récapitulatif « Gain de caisse vs référence 1 194,30 € », « MWh effacés · recharge 18 MWh », « Desserte publique : Non dégradée » (`docs/preuves/refonte-ui-2026-12-16/27-avancee-recap-gain.png`) — MWh effacés et gains non nuls, puis reçu serveur unique après confirmation.

**Verrous légitimes du jeu (pas des boutons décoratifs) — démontrés en navigateur (lot8, 2026-12-16, `scripts/e2e/lot8-avancee-browser.cjs`, exit 0) :**
- **Usure ≥ 0,25 (double garde `web/client.js` + `engine/grid.js` — « Entretien indisponible ou inutile. »).** Usure 42 % : « Comparer les devis » ouvre le comparatif — Atelier local 147 k€ / 4 h simulées / usure résiduelle 17,64 %, Mainteneur agréé 239 k€ / 8 h / 5,04 %, Service constructeur 310 k€ / 16 h / 0 % — les trois « Confier l'intervention » activables, **aucune écriture** à l'ouverture (`25-avancee-comparer-devis.png`). Usure 0 % : même bouton, même dialogue, mais « Aucune intervention n'est nécessaire à ce niveau. » et **0 devis activable** — boutons atténués par `button:disabled{opacity:.42}`, le verrou n'est donc pas porté par la seule couleur (`26-avancee-verrou-usure.png`).
- **Temps réel uniquement, pas de saut instantané.** Contrôles : deux groupes identiques Pause / ×1 / ×4 / ×16 (en-tête shell + barre workspace), valeurs uniques vérifiées — aucun autre contrôle de vitesse n'existe. À ×16 l'horloge passe de « J2 · 04:00 » à « J2 · 05:00 » en quelques secondes réelles (cadence Worker `tickMs=5000/speed`, sondes client 1,7 s) ; **Pause** la fige (aucun mouvement sur 3,8 s) (`28-avancee-temps-x16.png`).
- Test lot8 complet : `quotesEnabledAtWear42:true`, `lockAtZeroWear:true`, `nonZeroGain:true`, `singleReceiptAfterConfirm:true`, `realtimeClockAt16:true`, `pauseFreezes:true`, 0 erreur JS, intégrité SQLite `ok`, 4 captures versionnées.

**Note d'accès (correction de la conclusion du round 1) :** `spotProtection` est null dans la vue `ops` mais **toujours renseigné dans la vue `plant`** — `preview()` le calcule systématiquement (`engine/grid.js`) et le Worker le transmet pour `plant` (`worker/service.js` : `if(v==="plant"){ ui.spotProtection=p.spotProtection; … }`). Le desk (« Simuler et calibrer le plafond », « Comparer les devis », « Préséance et effacement ») est donc accessible depuis `#poste-plant`, pas seulement depuis `#poste-ops`.

## 7. Règles de reprise

- Ne jamais marquer « en ligne » sans identifier le build servi.
- Ne pas confondre maquette, habillage CSS, intégration moteur et livraison.
- Chaque écran : comprendre ce qu'il montre, pourquoi, et quelle décision il permet.
- Respecter le thème choisi (mac/ubuntu, tous deux sombres) ; vérifier 960/1280/1440 px.
- Worker + SQLite = source de vérité ; jamais la sauvegarde réelle pour tester l'interface.
- Mettre cette fiche à jour dans le même commit que le travail.
- Livraison 2026-12-16 : PR #30 (refonte UI, head `e0dc91b`) fusionnée dans `main` — la branche isolée `refonte-ui` est close par cette fusion. Le deploy Cloudflare reste une étape distincte : le mot « en ligne » ne sera jamais employé sans fingerprint du paquet servi identifié et comparé au build local (règle 1 ci-dessus).