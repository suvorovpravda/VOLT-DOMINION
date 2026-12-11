# VOLT DOMINION

## [→ Voir la feuille de route complète](ROADMAP.md)

Du petit producteur local au groupe énergétique européen : produis, raccorde, stocke, finance et négocie dans une seule simulation. Les décisions changent le réseau, les marchés et la trésorerie, pas seulement un écran.

| Livraisons | Où en est le jeu ? |
|---|---|
| **A. Partie stable et lisible** | Sauvegarde, pause et redressement en ligne. Agenda et reçus intégrés au build web `d9ab2296` ; le contrôle Agenda a été constaté en ligne, les reçus recettés sur copie. |
| **B. Réseau et industrie** | Chia multi-sites et parcours initial GPU intégrés à `d9ab2296` ; la recette de saturation et de reprise a été conduite sur copie. |
| **C. Europe et prospection** | Carte et premières études présentes. Reste à relier chaque dossier à la décision, au terrain et au chantier réel. |
| **D. Entreprises, banques et concurrents** | Systèmes présents ; activités concurrentes et équilibre sur campagne longue à vérifier. |
| **E. Interface PC/Mac et 3D** | Refonte planifiée. Le secteur Aix sous Godot est un prototype, pas un client final. |
| **F. Installation et modes définitifs** | Installation unique, mises à jour vérifiées, solo hors ligne et multijoueur : pas encore livrés. |

La [roadmap](ROADMAP.md) contient les dépendances, les tests de sortie et les différences entre **en ligne**, **candidat**, **prototype** et **à faire**. La [carte des moteurs](docs/ETAT-TECHNIQUE.md) explique quoi garder, clarifier, optimiser ou refaire.

## Travailler à plusieurs
Un collaborateur autorisé peut modifier le code ou la roadmap sur une branche, puis ouvrir une PR. Ne pas déposer de sauvegarde, de mot de passe ou de secret. Une fusion GitHub ne prouve pas que le site du jeu a reçu le même build. Consulter le [journal de publication](ROADMAP.md#journal-de-publication).

- Moteur web : [engine/](engine/) ; [interface web](web/) ; [serveur de campagne](worker/).
- Prototype natif : [Godot Aix](prototypes/godot-aix/) ; distinct du jeu web.
- Compiler : `python3 scripts/build.py` avec Python 3 et Node.js 24.
- Vérifier le menu Échap : `node scripts/smoke-roadmap.cjs`.
- Le serveur utilise le binding D1 `DB`, migrations dans [drizzle/](drizzle/). Le jeu privé conserve son propre manifeste de destination.
