# VOLT DOMINION
Simulateur de stratégie économique et énergétique.

Cette branche reprend les sources web publiées sur le site privé (build web 8fe06489, dépôt source 347a411b). L'identifiant du site privé n'est pas relié à ce dépôt. Le transfert n'a pas déclenché de déploiement et ne comprend ni sauvegarde, ni secrets, ni binaires générés.

## Construire
- Python 3 et Node.js 24.
- Compiler : `python3 scripts/build.py`.
- Tester le menu Échap : `node scripts/smoke-roadmap.cjs`.
- Le serveur utilise le binding D1 `DB`. Le fichier de migrations se trouve dans `drizzle/`.
- Avant tout déploiement Sites, configurer un projet de destination dans `.openai/hosting.json` plutôt que d'écraser l'environnement en ligne.

Les prototypes ou correctifs en validation doivent rester distincts du code publié jusqu'à leur recette et leur mise en ligne. Voir `docs/feuille-de-route-publication.md`.
