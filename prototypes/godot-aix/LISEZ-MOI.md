# Volt Dominion : secteur pilote d’Aix
Projet autonome Godot 4.7, hors ligne. Cette scène de démonstration utilise un relief réel, mais les quatre implantations, leur taille et les deux tracés et les gabarits des pylônes sont fictifs. Elle ne lit, ne remplace et ne modifie aucune sauvegarde. Pas de serveur connecté, pas d’ordres d’exploitation.

## Lancer
1. Extraire le ZIP.
2. Dans Godot 4.7, importer le fichier `project.godot` et attendre la fin de l’import des maillages.
3. Appuyer sur F6 depuis `sector.tscn` ou sur F5 pour lancer le projet.

## Essayer
- Clic : sélectionner une centrale, le stockage, le poste ou une ligne jaune ; le nom apparaît en haut.
- Inspecter ou Entrée : cadrer la sélection à courte distance. Le tracé stratégique maintient une largeur de 2,5 pixels (3,5 pixels lorsqu’il est sélectionné). La ligne schématique est remplacée par les câbles et leurs attaches. Les pylônes sont eux aussi cliquables.
- Molette : zoomer autour du pointeur ; clic-glissé : déplacer la carte sans changer de sélection.
- Échap ou Vue secteur : revenir à la vue large. La sélection reste mémorisée.

## Réseau visualisé
Chaque portée possède trois conducteurs avec une flèche, portés par des structures en treillis appuyées sur le relief. Les supports sont relevés si la marge de dégagement échantillonnée est insuffisante. Les tracés, portées et gabarits sont amplifiés à l’écran pour l’inspection ; ils ne constituent ni un relevé du réseau d’Aix ni un calcul d’ingénierie électrique. La fiche indique les supports et portées, pas des valeurs d’exploitation inventées.

## Configuration et limites
Forward+ est configuré : Direct3D 12 sous Windows, Vulkan sous Linux et Metal sur Mac Apple Silicon. L’import et le scénario de test ont été exécutés sous Linux sans affichage avec Godot 4.7.2. Cela ne valide pas le rendu visible, la fluidité sur carte graphique, le lancement du build Windows ni le lancement sous Metal sur Mac. Le ZIP contient les sources, pas un installateur ni une application Mac signée. Pas de SDFGI, de brouillard volumétrique, ou de branchement à Node dans ce jalon. Les données de relief et d’imagerie sont créditées séparément.

## Rejouer le test automatisé
```sh
godot --headless --path . --editor --import --quit
godot --headless --path . --script tests/sector_test.gd
godot --headless --path . --script tests/line_test.gd
godot --headless --path . --script tests/ribbon_test.gd
```

## Banc Node → Godot en lecture seule
Le serveur de test Node utilise le moteur économique déjà inclus dans le Worker compilé de Volt Dominion. Il crée une partie d’Aix en mémoire ; il n’importe aucune sauvegarde utilisateur et ne lance pas le Worker ni sa base de données. Il écoute uniquement sur 127.0.0.1. Une seule route GET fournit d’abord un état complet, ensuite des deltas numérotés. Les valeurs non modélisées sont déclarées séparément ; les deux liaisons, l’interconnexion et les batteries de présentation ne sont pas appariées à des éléments de cette partie témoin.

Lancer la recette automatisée :
```sh
VOLT_FIXTURE_WORKER=/chemin/vers/dist/server/index.js node --test bridge/telemetry.test.mjs
VOLT_FIXTURE_WORKER=/chemin/vers/dist/server/index.js node bridge/check-godot.mjs
```
Le test d’intégration démarre et arrête lui-même les deux processus, compare le résultat Godot à la projection du moteur Node et vérifie une reconnexion sur une nouvelle session. Une valeur affichée hors ligne n’est pas réutilisée comme un relevé actuel. Aucune commande d’exploitation, diffusion publique, reconnexion à la vraie campagne ou application système embarquée à ce stade.

Sur un ouvrage, ouvre **Fiche d’exploitation**. Les fiches de la centrale à gaz et du parc solaire affichent leur état, la production du pas courant et la capacité nominale du catalogue. **Voir sur la carte** recentre et zoome sur le bon ouvrage. La fiche masque les chiffres si la connexion est coupée et ne donne aucune valeur aux éléments du décor. Sans serveur local, la fiche reste utilisable en visite libre, sans chiffres de simulation.

Au poste **Interconnexion**, la fiche donne le bilan d’échanges du secteur : imports et exports modélisés, limite disponible, capacité installée et demande non servie. Le bilan agrégé ne donne pas de transit, de charge ou de congestion par câble dessiné. Le banc teste l’actualisation de la fiche avec une limite ramenée à zéro, sans modifier une campagne réelle.

Le bandeau d’Aix reste visible sans sélection. Il indique la production et la demande à couvrir du moteur, le solde import/export et la demande non servie. Un solde nul n’implique pas que la demande soit couverte. Le raccourci ouvre l’interconnexion ; en l’absence de données valides, les chiffres deviennent des tirets.

Le choix HTTP loopback est limité au banc de lecture seule (deltas au fil des requêtes GET, aucun paquet d’ordre, pas de dépendance supplémentaire). Il ne préjuge pas du futur transport pour le client complet.

### Apparition, déplacement et retrait
Les deux centrales pilotées par le banc n'apparaissent qu'après le premier état complet. Le banc transmet leur identifiant, le type de modèle, le cap et la pose horizontale en mètres. Godot convertit en kilomètres et applique la hauteur du maillage d’Aix ; les coins et bords de l'emprise tournée servent à éviter l'enfoncement. La zone cliquable est calculée à partir des sous-maillages dans le repère du modèle ; le rayon est ramené dans ce repère, donc il suit aussi la rotation. Aucun nouvel objet n'est créé pour une simple mise à jour. Seul un état complet peut retirer une centrale ; les lignes illustratives et le relief restent indépendants.

```sh
VOLT_FIXTURE_WORKER=/chemin/vers/dist/server/index.js node bridge/check-topology.mjs
```
La recette pilotée par Node déplace la centrale d'essai à (1 420,5 m ; −830 m), la pivote de 90°, vérifie le clic sur l'aile tournée, puis retire cette centrale. La pose est une donnée de scénario, pas une position officielle d'installation réelle. Les mutations de ce scénario ne peuvent pas être appelées via HTTP.

## Benchmark natif Forward+ : scène d’Aix figée
Le banc présente la scène de démonstration hors ligne, sans télémetrie et sans campagne. Le viewport 3D reste à **1 600 × 900**, MSAA 2×, indépendamment de la définition ou du facteur Retina du moniteur. Le trajet est échantillonné en **900 images** (300 vue stratégique, 300 descente, puis 300 inspection des câbles et de la centrale). Il correspond à 15 s *nominales à 60 Hz*. Le temps mural est laissé libre ; deux machines lentes ou rapides rendent le même ensemble de poses. Le profil demande la désactivation de la VSync et consigne le mode réellement rapporté. Garder la fenêtre au premier plan pendant toute la passe.

Depuis le projet importé, avec le binaire Godot graphique :
```sh
godot --path . --script benchmark/aix_forward_plus.gd
```
Le CSV et le manifeste JSON du même nom sont enregistrés dans `user://`. Ils incluent les temps de rendu du viewport CPU/GPU (pas le temps CPU de tout le jeu), les intervalles entre images terminées, les appels de dessin visibles et d’ombre, les primitives, et les p50/p95/p99/pics segmentés. Les temps GPU/CPU correspondent aux derniers compteurs remontés par le backend ; le pipeline peut décaler certaines mesures aux frontières des paliers. Les zéros indisponibles restent vides. Si le moteur se replie hors de Forward+, s'exécute sans affichage, perd le focus ou ne retourne pas assez de compteurs, le banc ne comptabilise pas cette passe comme comparaison. Un premier passage et une répétition dans le même contexte sont préférables pour estimer l'effet du cache de pipelines.

```sh
node benchmark/compare.mjs perf_windows.json perf_macos.json
```
Le comparateur rejette des réglages incohérents ou des paires n’incluant pas Windows et macOS. Une comparaison entre deux machines mesure le couple matériel/pilote, pas un effet isolé de l’OS. Les essais sans affichage valident le calcul du trajet, pas les performances graphiques.

## Inspection locale d’une copie web
Le mode `node bridge/telemetry.mjs <worker-compilé-local> --save-copy <copie.json>` lit uniquement un export `volt-campaign-copy/v2`. Il vérifie la taille et l’empreinte, calcule un relevé avec le même moteur et ne lance ni l’horloge ni des commandes. Le fichier n’est jamais ouvert en écriture. Aucun chemin ni compte utilisateur ne transite dans le flux. Pour le banc Godot, passer le port affiché avec `-- --volt-readonly-port=<port>`.

Le bandeau se nomme **Copie de campagne · Lecture seule** et affiche le bilan global, à l’instant sauvegardé. Les modèles de démonstration de la centrale et du parc solaire ne représentent pas les ouvrages de la copie. La scène ne déduit aucun emplacement à partir des seuls identifiants.

## Pilotage de la centrale (banc uniquement)
Le banc dédié démarre avec `node bridge/telemetry.mjs <worker-compilé-local> --sandbox --allow-commands`. Il crée un jeton éphémère de session et une partie d’essai en mémoire, sans charger de fichier. Le client Godot reçoit ce jeton via `VOLT_NATIVE_PILOT_TOKEN` et le port via `-- --volt-readonly-port=<port>`. Aucun ordre n’est accepté en inspection d’une copie, même si le client présente un jeton. Seule la centrale gaz d’essai est pilotable.

Le bouton de la fiche propose **Arrêter** ou **Démarrer**. Si le reçu est perdu, **Réessayer le même ordre** conserve l’identifiant. Le banc garde les reçus jusqu’à la fin de sa session (pas de rejeu entre deux sessions). Un reçu confirme l’ordre ; la puissance affichée provient toujours du flux d’état.
