# Validation des leviers « inspiration économie »

**Date : 16 décembre 2026 · Demande : validation explicite du point 2 — « ce qui est réellement exploitable, en inspiration, pas en moteur ».**
Chaque levier a été vérifié à la source (dépôt, licence, activité, papier). Rien n'est engagé dans le moteur : l'inspiration nourrit le jeu qui existe, on ne remplace rien.

## Verdicts en un coup d'œil

| Levier | État vérifié | Licence | Verdict pour Volt Dominion |
|---|---|---|---|
| **BazaarBot** | Créé 2013, dernier push juin 2020, 394★ / 41 forks, non archivé | **MIT** | **Priorité 1** — mécanismes de marché (prix émergents) |
| **GEEvo** | Code du papier IEEE CEC 2024 (Rupp & Eckert), dernier push oct. 2024, 6★ | **MIT** | **Priorité 2** — équilibrage hors ligne par graphe |
| **Machinations** | SaaS propriétaire ; offre Community gratuite mais diagrammes **publics uniquement** | Propriétaire | **Méthode** — dessiner l'économie avant de coder |
| **ECS (bitecs)** | bitecs 0.4.0 sur npm, publié déc. 2025, TypeScript, mainteneur unique | **MPL-2.0** | **Surveiller** — aucun goulot de performance prouvé aujourd'hui |

## 1. BazaarBot — faire respire les prix

**Ce que c'est (vérifié).** Moteur de simulateur de marché libre à base d'agents : des agents échangent des denrées, les prix flottent de façon émergente selon l'offre et la demande. Basé sur le papier *« Emergent Economies for Role Playing Games »* (Doran & Parberry, UNT). Écrit en Haxe, compilable en JavaScript (HTML5) among autres cibles. Licence MIT. Projet endormi depuis 2020 mais petit et stable — pas une dépendance vivante, une source d'idées.

**Ce que VD peut prendre.** Aujourd'hui les prix de VD sont calculés par formules (référence marché + impacts concurrence/gaz/événements dans `grid.js`, simulateur spot, forwards). C'est lisible mais « plat ». L'inspiration BazaarBot/Doran-Parberry : des **agents avec des stratégies** (producteurs, rivaux, speculatifs) posent des offres et des demandes, et le prix **émerge** des échanges. Les rivaux IA existants (`competition.js`) pourraient devenir ces agents.

**Application concrète (proposée).**
1. Prototype d'une formation de prix par carnet d'ordres sur le marché XCH (`xch-market.js`) et le spot — **dans une copie jetable** (harnais d'aperçu, zéro écriture sur la sauvegarde réelle).
2. Comparer courbes de prix : formules actuelles vs prix émergents, sur la même graine de campagne.
3. Ne retenir que ce qui rend les prix plus vivants **sans** rendre la partie illisible pour le joueur.

**Contraintes.** Outil Haxe/OpenFL : réimplémenter le petit algorithme (le papier fait ~10 pages) en JS direct est plus léger que de porter toute la chaîne d'outils. Projet dormant : aucune garantie de correctifs — mais on s'en moque, on prend l'idée, pas la dépendance.

**Références :** [github.com/larsiusprime/bazaarBot](https://github.com/larsiusprime/bazaarBot) · [papier Doran & Parberry (PDF)](http://larc.unt.edu/techreports/LARC-2010-03.pdf)

## 2. GEEvo — équilibrer l'économie avant que le joueur ne joue

**Ce que c'est (vérifié).** Code du papier *« GEEvo: Game Economy Generation and Balancing using Evolutionary Algorithms »* (Rupp & Eckert, IEEE CEC 2024, arXiv:2404.18574). On modélise une économie par un **graphe** (nœuds = sources, puits, transitions de ressources) et des algorithmes évolutifs **équilibrent** le graphe par simulation. Python/Jupyter, licence MIT, très petit projet académique (6★), endormi depuis fin 2024.

**Ce que VD peut prendre.** Un **banc d'essai hors ligne** : modéliser l'économie énergétique de VD (production → réseau → demande → stockage → export → investissement) en graphe, lancer des simulations pour repérer avant la sortie les économies qui s'effondrent, gonflent indéfiniment ou stagnent. Utile pour l'équilibrage des campagnes longues et des rivaux IA.

**Application concrète (proposée).**
1. Représenter l'économie VD actuelle en graphe (nœuds dérivés des modules existants : `grid.js`, `mining.js`, `finance-ledger.js`, `lot7-*`).
2. Lancer le banc GEEvo en local (Python, MIT — utilisable tel quel comme outil de dev, jamais dans le jeu livré).
3. En tirer des règles d'équilibrage (plages de production/prix/dépense) à intégrer aux tests de recette.

**Contraintes (lues dans le README).** Boucles de rétroaction positives non gérées (or VD en a : réinvestir → produire → encaisser → réinvestir) ; déclenchement récursif des nœuds. À garder en tête : GEEvo est un banc, pas une vérité.

**Références :** [github.com/FlorianRupp/GEEvo-game-economies](https://github.com/FlorianRupp/GEEvo-game-economies) · [arXiv:2404.18574](http://arxiv.org/abs/2404.18574)

## 3. Machinations — la méthode avant l'outil

**Ce que c'est (vérifié).** Outil SaaS de conception d'économies de jeu avec modèles jouables (sources, puits, portes, comportements de joueurs). Tarifs vérifiés : **Community gratuit = diagrammes publics uniquement** ; Starter (payant) = travail privé ; Pro = équipes, SSO, API.

**Ce que VD peut prendre.** La **méthode** : dessiner et simuler les flux économiques (d'où vient l'argent, où il se draine, ce qui boucle) **avant** de coder un changement majeur. C'est exactement ce qui manque aux boucles « à relier » (Atlas → dossier → chantier → terrain). L'outil lui-même n'est pas nécessaire pour ça : un schéma clair dans les docs suffit comme première étape.

**Application concrète (proposée).**
1. Adopter le vocabulaire (sources/puits/gates/drawers) dans les docs de conception des grosses mécaniques.
2. Toute souscription payante = arbitrage explicite du propriétaire. Rien n'est engagé.

**Référence :** [machinations.io/pricing](https://machinations.io/pricing)

## 4. ECS — le pattern, pas la panacée

**Ce que c'est (vérifié).** L'implémentation JS de référence est **bitecs 0.4.0** sur npm (« flexible, minimal, data-oriented ECS for TypeScript », dépôt [NateTheGreatt/bitECS](https://github.com/NateTheGreatt/bitECS)), licence **MPL-2.0**, publiée décembre 2025, un seul mainteneur actif. C'est réel et sain, mais 0.x et jeune.

**Ce que VD peut prendre.** Rien pour l'instant. VD est un jeu de gestion à ticks (45 modules moteur) ; **aucun goulot de performance n'est mesuré** qui justifierait de réorganiser le moteur autour d'entités/composants. L'ECS deviendrait pertinent si le jeu doit simuler des milliers d'agents marchands simultanés (rivaux IA étendus) — ce qui n'est pas le cas aujourd'hui.

**Application concrète (proposée).** Aucune. On mesure d'abord ; si un mur de performance apparaît (profilage à l'appui), bitecs est le candidat JS Natural. MPL-2.0 est compatible avec un usage commercial (fichiers modifiés à rester sous MPL).

## Ce qu'on ne fait pas

- **Pas de réécriture moteur.** Le moteur JS existant reste ; l'inspiration l'enrichit.
- **Pas de Godot/Bevy comme moteur principal.** Déjà tranché.
- **Pas de dépendance ajoutée au jeu livré** sans tests d'acceptation et recette sur copie.
- **Pas d'abonnement** (Machinations ou autre) sans validation explicite du propriétaire.
- **Zéro écriture sur la sauvegarde réelle** pour tout prototype.

## Plan d'application par étapes

| # | Étape | Support | Risque production |
|---|---|---|---|
| 1 | Prototype prix émergents (BazaarBot) sur marché XCH/spot | Copie jetable, harnais d'aperçu | Aucun |
| 2 | Banc GEEvo : graphe de l'économie VD + équilibrage hors ligne | Python local, outil de dev | Aucun |
| 3 | Vocabulaire Machinations dans les docs de conception | Docs | Aucun |
| 4 | Si mur de perf mesuré : étudier bitecs/ECS | Profilage d'abord | Aucun tant qu'on mesure |

**Prochaine étape proposée : étape 1** — prototype du carnet d'ordres dans une copie, comparaison des courbes de prix sur la même graine. Validé par le propriétaire avant toute touche au moteur réel.

---
*Sources vérifiées le 16 décembre 2026 : API GitHub (bazaarBot, GEEvo), registre npm (bitecs), machinations.io/pricing, README des dépôts, papier arXiv:2404.18574.*