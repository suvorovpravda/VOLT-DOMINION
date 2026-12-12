# Volt Dominion · Pilote fenêtre OS
Périmètre : Accueil de la campagne, Banque, Administration, Conduite. Base visuelle : candidat 4179a93. Publication suspendue. Le scénario de référence part d'une copie de J587 · 19:10 (tick 168 902) dans Chromium avec un Worker et une base SQLite isolés.

## Arbitrage demandé
- Fenêtre posée sur un bureau sombre, barre de titre et commandes d'horloge regroupées, Dock translucide séparé.
- Volet de navigation de 232 px, navigation tirée du registre existant, espace de travail défilant indépendamment. Aucun défilement de page à 1440 × 900.
- 4 ou 5 indicateurs par écran principal. Sur Conduite, le tableau des flux serveur précède les réglages détaillés de sécurité. Les détails longs restent disponibles dans la zone de travail.
- Banque et Administration claires ; Accueil et Conduite sombres. Le tiroir de suivi est rétractable au clavier.
- Les notifications occupent une pile en haut à droite (48 px / 16 px) et restent utilisables lorsque le reçu est ouvert en boîte de dialogue native. Aucun changement aux ordres ou à la logique métier.
- Atlas et Minage ne font pas partie du pilote structurel. Le correctif de reçu Crypto, l'explication détaillée de l'éligibilité et les essais de gameplay encore ouverts ne font pas partie de cette recette visuelle.

## Rejouer
Construire avec `python3 scripts/build.py`. Lancer `scripts/recette-joueur-v182.cjs` sous Node 24 avec une copie officielle locale, Playwright et Chromium : variables `VD_COPY`, `VD_OUT`, `VD_CAPTURE=pilot`, `VD_DESKTOP_PILOT=1` et, si nécessaire, `CHROMIUM`. Le scénario capture quatre PNG en 1440 × 900 et journalise fenêtre, navigation, contenu et Dock. `scripts/smoke-notifications.cjs` teste la géométrie et le clic dans une boîte de dialogue sur écran de bureau et mobile.

Les captures ne contiennent pas de fichier de sauvegarde. Registre, Worker, calculs, migrations et hébergement n'ont pas été modifiés.

## Relevés Chromium du candidat b56d190c
- Fenêtre : 1 272 × 744 px, x = 84, y = 63. Dock : bord supérieur à 810,86 px, sous la fenêtre (bord inférieur à 807 px).
- Captures et contrôles : 4/4. La file de décision Accueil débute à y = 346, les indicateurs Banque à y = 238, la liste des dossiers à y = 362, le tableau Conduite à y = 287. Défilement de la page : 0. Les quatre tiroirs ont été ouverts et refermés au clavier.
- Cas réel sur une seconde copie : achat de 50 000 actions VoltAzur, débit exact de 1 437 000 € affiché dans le reçu serveur. L’alerte de déficit lue dans la campagne (33,7 MW) a été déclenchée comme notification de test pendant l’ouverture du reçu. Position relevée : 48 px du haut, 16 px de droite, z-index 9500. Aucune collision avec le Dock ou les trois boutons de titre. Le clic réel ferme l’alerte sans fermer le reçu. SQLite : intégrité OK ; copie de départ inchangée ; aucun accès à la production.
