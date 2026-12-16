# Reprise — Refonte DA Volt Dominion (fiche unique versionnée)

**Dernière mise à jour :** 2026-12-16 — porte d'entrée contraste WCAG AA fermée sur les deux skins (mac + ubuntu) : 0 échec sur les 4 écrans audités ; audit axe-core complémentaire sans violation de contraste. **Parcours Conduite complet démontré** — calibration spot : comparaison → devis sans débit → confirmation explicite → reçu serveur → effet persisté (§6).

## 1. Référence maquette validée (versionnée dans ce dépôt)

| Maquette | Chemin dépôt | SHA-256 | Taille |
|---|---|---|---|
| Structure Conduite « FIGÉE » | `docs/maquettes/maquette-conduite-FIGEE-2026-12-15.html` | `210316DBC43D8301D80A158E4C75347ED887BE2160A5C97F876C98E3DC758C6A` | 57 117 o |
| DA cyan/violet « témoin AA » | `docs/maquettes/pilotage-cyan-aa.html` | `5F9D66CE35D923DD1446DD0AA2BE891B599825DA8DCFE88E4C4E79B8F1363312` | 38 332 o |

- Aperçu maquette : ouvrir le fichier dans un navigateur (statique, sans serveur) — voir `docs/maquettes/README.md`.
- Source externe d'origine (avant refonte) : `C:\Users\Utilisateur\Documents\Strata\Workspace\VD-MODERNISATION-2026-12-15\` — contenu identique, miroir versionné dans `docs/maquettes/`.

## 2. Branche, build, aperçu

- **Branche de refonte :** `refonte-ui` (à partir de `main` @ `aed9ab2`) → `origin` = dépôt privé `suvorovpravda/VOLT-DOMINION`. **Aucun déploiement** : la colonne « En ligne » reste « non » tant qu'aucun build n'est identifié comme servi.
- **Build réellement servi (aperçu local) :** `dist/server/index.js` (ignoré par git), rebuild du 2026-12-16 06:45 ; identifiant de bundle `style.css?v=a087cef81b4c67ac`. Correctifs CSS vérifiés dans la page servie (style calculé `background: rgb(14,22,38)` sur `.project-aid-card`).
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
| Bureau + navigation | pilotage-cyan-aa | partiel (shell os) | oui (worker) | navigation vérifiée + AA re-mesuré : Accueil/hub 112 vérifs 0 échec (mac), 89/0 (ubuntu) | non | — | étendre l'audit aux fenêtres OS |
| Conduite | FIGEE conduite | partiel (parcours raccordé sur structure actuelle) | oui (devis/reçu moteur) | AA : 237 vérifs 0 échec (mac) / 215/0 (ubuntu) ; **parcours complet démontré** — calibration spot : reçu serveur + effet persisté (§6) | non | layout FIGEE non porté sur `#game` ; devis réparation verrouillés par l'usure (≥ 25 %) | porter le layout FIGEE ; démontrer le devis réparation sur partie avancée |
| Banque | — | oui (V197 navy + « papier » V183 neutralisé) | oui | AA : 194 vérifs 0 échec (mac) / 171/0 (ubuntu) — preuve `04-banque-navy-0-fails.png` | non | — | étendre la DA aux vues Banque restantes |
| Administration | — | oui (V197 navy + project-aid navy) | oui | AA : 436 vérifs 0 échec (mac) / 413/0 (ubuntu) — preuve `05-admin-projects-navy-0-fails.png` | non | — | étendre la DA aux vues admin restantes |
| Atlas / Marchés / Minage / Agenda | — | non | oui | marchés du groupe OK (smoke+live) | non | DA à étendre | étendre jetons DA écran par écran |

> Défauts a11y **structurels** relevés par axe-core (§5) — sémantique `dl`, headings, landmarks, ARIA — indépendants de la DA : passe dédiée plus tard, hors périmètre contraste.

## 5. Porte contraste WCAG AA — résultats du 2026-12-16

Méthode : `scripts/e2e/contrast-audit.page.js` (injecté via `window.__auditVD()`, disparaît au rechargement) — luminance réelle sur le fond sous le texte (composition alpha, dégradés en pire-cas, opacité des ancêtres) ; seuils 4,5:1 texte courant, 3:1 grand texte + contrôles UI.

| Écran | Skin mac | Skin ubuntu |
|---|---|---|
| Accueil / hub | 112 vérifs / 0 échec | 89 / 0 |
| Conduite (`#poste-ops`) | 237 / 0 | 215 / 0 |
| Banque (`#poste-market`) | 194 / 0 | 171 / 0 |
| Administration (`#poste-projects`) | 436 / 0 (18 avant correctif) | 413 / 0 |

Racines identifiées et corrigées :
1. `web/ui/desktop-pilot.css` — « light theme » V183 du bureau d'aide projet (cartes `#fff`, libellés hérités `#9fb0c8` → 2,2:1) : 18 échecs AA sur `#poste-projects`. Bloc neutralisé, règles structurelles conservées.
2. `web/ui/player-finish.css` — thème clair V183 complet Banque/Admin (`#F5F7FA`, jetons `--vd-ui-*` clairs) : jusqu'à 81 échecs sur `#poste-market`. Couleurs claires neutralisées ; seules les déclarations structurelles restent (original conservé dans l'historique git).
3. Tokens bureau `--pilot-*` (Banque/Admin) et tons de la barre vitale conçus pour fond clair → migrés en navy (`#0B1120` / `#111827` ; tons vitaux `#fbbf86` / `#72e6b1` / `#a8ccff` AA sur `#121b2b`).
4. `web/atlas/theme-cyan-aa.css` (chargée en dernier) : règle navy `.project-aid-card` / `.project-aid-board` → `#0e1626` ; `:focus-visible` `#7df3ff` (l'ancien `#174b82` était à 2,1:1 sur navy) ; `.vd-desk-nav-mark{color:inherit}` dans les boutons sélectionnés (cyan sur cyan = 1,4:1).

Rationale : les maquettes approuvées sont sombres et l'intention V197 est navy (« bat le papier ») — neutraliser l'héritage clair V183 complète la conversion sombre, ce n'est pas une régression.

Preuves : `docs/preuves/refonte-ui-2026-12-16/` — `00`–`03` = état avant correctifs (mac), `04` Banque navy 0 échec, `05` Administration navy 0 échec, `06` calibration spot : tableau comparatif + « Déjà actif », `07` calibration spot : reçu serveur.

### Audit complémentaire axe-core 4.10.2 (2026-12-16)

Lancé sur les 4 vues (partie fraîche, build `?v=a087cef81b4c67ac`). Méthode : injection par interception réseau same-origin (la CSP du jeu impose `script-src 'self'`, d'où `page.route` qui sert `axe.min.js` local sous `http://localhost:8787/axe.min.js`). Rapport complet : `docs/preuves/refonte-ui-2026-12-16/axe-audit-2026-12-16.json`.

- **Aucune violation de contraste par axe.** Les nodes sur dégradés/opacité/fond complexe sont classés « incomplete » (indécidables pour l'algo axe) : 32 (accueil), 57 (conduite), 38 (banque), 38 (admin). Ils sont couverts par l'audit maison ci-dessus (pire-cas alpha) → 0 échec. Les deux méthodes concordent.
- Violations **structurelles** relevées (hors périmètre contraste, à traiter dans une passe dédiée) : `definition-list` + `dlitem` sur `.vd-desk-kpi-grid` / `.vd-c7-box` ; `landmark-complementary-is-top-level` sur `.hub-home-card` / `.stack` ; `heading-order` + `page-has-heading-one` sur Banque/Admin ; `aria-prohibited-attr` sur `#vd-work-toolbar` / `.vd-lot2-toolbar` ; `aria-allowed-role` sur `#volt-update` / `.station-transcript`.

## 6. Premier parcours jouable — Conduite (« écart → cause → comparaison → devis → confirmation → reçu »)

**Parcours complet démontré** en aperçu live (2026-12-16, partie fraîche J1, horloge à t=0), depuis la vue usine `#poste-plant` :

1. **« Écart → cause » : JOUABLE.** « Ouvrir le diagnostic » → rapport lecture seule `ANALYSE / LECTURE SEULE` : réseau au relevé (public servi, déficit, prix d'import), bilan par secteur raccordé, postes à examiner, pas mesurés.
2. **« Comparaison des solutions » : JOUABLE.** Vue usine → « Simuler et calibrer le plafond » → modal « Calibrer le plafond d'effacement spot ». « Simuler une heure » (`spotSimulate`) rejoue les 12 prochains pas sur des copies et dresse le tableau comparatif : plafond / gain de caisse vs référence / MWh effacés par secteur (recharge, minage, PPA) / surcoût pénalités PPA / desserte publique / consigne. Candidats par défaut = spot ± 25 €/MWh (ici 3 et 53).
3. **« Devis sans débit » : VÉRIFIÉ.** Le modal précise « Aucun ordre n'est envoyé par la simulation » ; statut : « Projection terminée. Aucune consigne appliquée. » — aucun mouvement de caisse, aucune consigne.
4. **« Confirmation explicite » : VÉRIFIÉE.** « Appliquer » par ligne, protégé par une garde (révision + portée issues de la projection + `requestRef` UUID) — toute projection périmée est refusée (« Consigne refusée. Recalcule la projection. »).
5. **« Reçu » : VÉRIFIÉ.** « Plafond enregistré : 3 €/MWh. Reçu serveur 59851bc9. » puis une seconde confirmation « Plafond enregistré : 53 €/MWh. Reçu serveur 998bfce3. » — un reçu en attente se reprend via « Reprendre la confirmation précédente » (idempotence).
6. **« Effet réel » : VÉRIFIÉ.** Re-simulation : la ligne 3 €/MWh passe à « Déjà actif » — le plafond est enregistré côté Worker et devient la référence des projections suivantes.

**Observation honnête (partie fraîche) :** la grille J1 est équilibrée (pas de déficit sur les 12 pas suivants) → « MWh effacés » = 0 et « Gain de caisse » = 0,00 € pour les deux candidats. Le flux est validé de bout en bout (devis → confirmation → reçu → effet persisté) ; un scénario tendu devrait montrer des MWh effacés / gains non nuls — à démontrer sur partie avancée.

**Verrous légitimes du jeu (pas des boutons décoratifs), à démontrer sur partie avancée :**
- réparation / « Comparer les devis » (maintenance usine) : le moteur exige `wear ≥ 0,25` (double garde `web/client.js` + `engine/grid.js` — « Entretien indisponible ou inutile. ») ; usure à t=0 = 0.
- le temps n'avance qu'en réel (vitesse ×1–×16 ou veille d'1 h simulée / 20 min réelles) — pas de saut instantané.

**Note d'accès (correction de la conclusion du round 1) :** `spotProtection` est null dans la vue `ops` mais **toujours renseigné dans la vue `plant`** — `preview()` le calcule systématiquement (`engine/grid.js`) et le Worker le transmet pour `plant` (`worker/service.js` : `if(v==="plant"){ ui.spotProtection=p.spotProtection; … }`). Le desk (« Simuler et calibrer le plafond », « Comparer les devis », « Préséance et effacement ») est donc accessible depuis `#poste-plant`, pas seulement depuis `#poste-ops`.

## 7. Règles de reprise

- Ne jamais marquer « en ligne » sans identifier le build servi.
- Ne pas confondre maquette, habillage CSS, intégration moteur et livraison.
- Chaque écran : comprendre ce qu'il montre, pourquoi, et quelle décision il permet.
- Respecter le thème choisi (mac/ubuntu, tous deux sombres) ; vérifier 960/1280/1440 px.
- Worker + SQLite = source de vérité ; jamais la sauvegarde réelle pour tester l'interface.
- Mettre cette fiche à jour dans le même commit que le travail.