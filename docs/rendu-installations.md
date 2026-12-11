# Volt Dominion — installations et moteurs
La source de géométrie est commune : `web/atlas/installation-models.js`. Les 12 modèles ne sont ni des plans réels ni des répliques d'actifs de la sauvegarde. Les montages se lisent de la même façon en 3D et en vignette fixe. Le renderer WebGL 2 fonctionne à la demande : géométrie groupée, carte d’ombres 1 024 px mise à jour au changement de modèle, une passe de vue selon le mouvement, plafond 1 920 × 1 080, aucun rendu permanent en arrière-plan. Hors WebGL, l’aperçu fixe conserve la même géométrie. La campagne, les ordres, l’horloge et le serveur de simulation ne sont pas manipulés par la visite.

## Reproduire
- `node scripts/smoke-installation-models.cjs` puis `python scripts/build.py`.
- `python scripts/render-installations.py` régénère les WebP si la géométrie change (Pillow, NumPy et un Mesa EGL GLES3).
- `CHROMIUM=/chemin/vers/chromium node scripts/smoke-installation-browser.cjs` exerce le worker sur SQLite en mémoire si Chromium est disponible.
- `node scripts/export-installations-glb.cjs /chemin/vers/assets` exporte les ressources GLB indépendamment du navigateur et de la sauvegarde.

## Comparaison native, pas migration
Godot Forward+ avec Vulkan ou D3D12 sur Windows, Metal sur macOS. O3DE Atom avec DX12 ou Vulkan sur Windows, Metal sur Apple Silicon (cible expérimentale dans les versions 26.10). D3DMetal (outil d’évaluation/compatibilité Windows) et les implémentations Vulkan sur Metal ne démontrent pas la qualité d’un port natif.

Pour comparer : prendre le même GLB de parc éolien, de centrale à gaz et de poste électrique, à échelle égale, qu'on instancie sur le même relief ; mêmes ombres, distance de vue et résolution. Capturer moyenne et 95e percentile des temps d’image, mémoire CPU/GPU, chargement à froid et thermiques sur un Windows avec carte dédiée puis sur un vrai Mac Apple Silicon. Vérifier l’export et les commandes sans modifier le moteur économique. L’import par Godot sur Linux ne constitue pas un test matériel ni une validation d’O3DE. Garder le port existant tant qu’un gain à qualité d’image comparable et une chaîne d’export fiable sur les deux plateformes n’ont pas été démontrés.

## Secteur d’Aix sans installation
La route privée `/banc/secteur-aix` réutilise la grille de relief du prototype natif, ses quatre placements et les lignes (supports et courbes par phase) exportées par `scripts/godot/export_web_scene.gd` dans `web/scenarios/aix-scene.json`. Elle n’accède ni à Node ni à la campagne. La branche WebGL 2 utilise la texture IGN locale ; le mode de compatibilité conserve les contrôles, les géométries projetées et les fiches, sans réclamer WebGL. Les données simulées et les volumes exagérés restent explicitement signalés. Le profil Godot Forward+ doit se tester indépendamment.

Relief : Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30. Imagerie : © IGN BD ORTHO®, Géoplateforme, Licence Ouverte 2.0, extrait adapté au prototype (10/12/2026).
