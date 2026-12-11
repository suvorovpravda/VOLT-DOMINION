# Volt Dominion · Refonte de la navigation

## Ce qui change

La campagne utilise une barre de pilotage fixe et cinq pôles. La barre sépare la caisse libre, les fonds réservés, le crédit mobilisable et les sorties fermes à J+7. Le montant J+7 est un total de sorties ; la date affichée en dessous est celle de la prochaine échéance. Le crédit non tiré n'est pas ajouté à la caisse. La version chargée, le mode et le thème sont visibles. Le thème et le réglage de taille du texte existants sont conservés.

L'inspecteur affiche un diagnostic, les chiffres disponibles et une action principale. Il couvre les installations, lots, dossiers énergétiques, dépôts, contrats, prêts et solde du siège. Le devis du minage emploie les données du devis V72, y compris l'horizon et la revente isolée. Il se périme si la configuration change. Le panneau ne calcule pas un nouveau devis pour les autres filières, ni les MW d'import attribuables à chaque remise en service. Pour une dépense, la navigation mène à l'écran de décision : rien n'est acheté ni signé par le seul fait d'ouvrir l'inspecteur.

Sur PC, les zones ont 220 px pour la colonne gauche, 44 px pour la barre et 320 px pour l'inspecteur. Sous 1 170 px, l'inspecteur passe en superposition ; à 920 px et moins, le bouton Pôles ouvre la colonne. Sous 640 px, la barre est sur deux lignes pour garder visibles les indicateurs financiers ; ceux-ci peuvent défiler horizontalement.

## Correspondance exacte des anciennes adresses

Préfixer chaque adresse de poste par `#poste-`. La première sous-route de chaque ancien poste est aussi accessible sans suffixe (ex. `#poste-fuels` = Énergie, pas Dépôts).

| Nouveau pôle | Onglet | Anciennes adresses et destinations |
|---|---|---|
| Réseau & Carte | Atlas | `map` / `map/europe` : Europe ; `map/france` : France ; `map/local` : Mes secteurs |
| Réseau & Carte | Flux & Postes | `ops` : Conduite ; `connections` : Raccordements ; `arena` / `arena/market` : Interconnexions |
| Réseau & Carte | Stocks | `fuels/depot` : Dépôts et livraisons ; `fuels/h2` : Hydrogène |
| Parc & Minage | Production | `plant` : Parc, contrôles, stockage électrique et choix de construction |
| Parc & Minage | Minage | `mining` / `mining/fleet` : Exploitation ; `mining/room/N` : salle du lot N et sélection dans l'inspecteur ; `mining/configure` : Nouveau lot ; `mining/sites` : Implantations ; `mining/wallet` : Portefeuille |
| Parc & Minage | Catalogue | `mining/market` : matériel de minage, constructeurs et R&D |
| Projets & Contrats | Chantiers | `projects` / `projects/files` : Dossiers énergétiques ; `projects/mining` : Dossiers de minage ; `projects/municipal` : Collectivités |
| Projets & Contrats | Contrats | `tenders` : Appels d'offres et suivi des marchés publics ; `powerdesk` : Contrats et garanties |
| Projets & Contrats | Siège | `market/property` : Immobilier et solde différé |
| Finance & Marchés | Trésorerie | `overview` : Tableau de bord ; `market` / `market/overview` : Synthèse bancaire ; `market/statement` : Relevé et radar J+7/J+30 |
| Finance & Marchés | Dettes & Crédits | `market/credit` : Financements ; `market/collateral` : Garanties crypto ; `market/providers` : Établissements ; `market/inbox` : Courriers ; `market/compliance` : Conformité ; `advisory` : Conseil et audit |
| Finance & Marchés | Marchés | `fuels` / `fuels/spot` : Énergie ; `rivals` : Actions ; `carbon` : Quotas CO₂ ; `cryptomarket` : Crypto ; `arena/intelligence` : Veille concurrentielle ; `marketref` : Repères réels |
| Système & Aide | Sauvegardes | Nouvel onglet `archive/saves` : point de reprise, relecture du serveur, réglages, Spotify et version |
| Système & Aide | Journaux | `log` : Journal de campagne ; `archive` / `archive/records` : Archives ; `mining/history` : Journal du minage |
| Système & Aide | Guide | `guide` : Tutoriel ; `wiki` : Wiki ; `sources` : Sources |

Les cinq anciennes pages de service restent lisibles : `#service-enterprise` → Finance & Marchés / Trésorerie ; `#service-network` → Réseau & Carte / Atlas ; `#service-energy` → Finance & Marchés / Trésorerie (sommaire historique, cotations dans Marchés) ; `#service-assets` → Parc & Minage / Production ; `#service-records` → Système & Aide / Sauvegardes. Elles conservent leur sommaire et ne s'ajoutent pas comme pôles. Retour du navigateur et bouton Retour du jeu conservent les adresses historiques.

Pour les objets précis : les alertes de projet, de contrôle, de marché public et de lot ouvrent directement leur fiche. Spotlight indexe les objets récents de la campagne (32 installations, lots et dossiers par catégorie, 12 prêts ou dépôts) et une liste de destinations ; ce n'est pas encore une recherche exhaustive sur toutes les archives.

## Vérifications en navigateur

1. Ouvrir une **partie de test** ; constater 5 pôles de gauche et 3 onglets par pôle. Cliquer sur les 4 montants et contrôler leur séparation. Pour une échéance connue, vérifier que l'inspecteur ouvre le bon prêt, le siège ou l'installation concernée. Passer de ×1 à ×4, puis en pause.
2. Windows/Linux : `Alt+1…5`. Mac : `⌘1…5` ; vérifier les éventuels raccourcis réservés par le navigateur. Tester `Ctrl+K`/`⌘K`, accents, flèches et Entrée ; tester `Échap` et Espace hors d'un champ. Exemples : `0 MW` (centrales à zéro au relevé), `lot 5`, `Sélène`, `Dossier #90`. « Turbine » peut trouver à la fois une centrale livrée et un dossier.
3. Suivre une alerte puis utiliser Retour. Réouvrir `#poste-mining/room/5`, `#poste-market/credit` et `#poste-fuels/depot`. Vérifier que l'inspecteur ne ferme pas le poste courant et qu'aucun bouton d'inspection ne valide une dépense.
4. Recalculer un devis de minage : le panneau doit montrer les deux scénarios et la revente sur une ligne distincte. Changer le nombre de machines : l'ancien devis ne doit plus être affiché comme valable, ni autoriser une commande.
5. Sur la partie de recette, vérifier macOS et Ubuntu à 1 920, 1 440, 1 024 et 640 px ou moins, avec zoom et largeur de fenêtre changés. Contrôler que « Pôles » reste explicite, qu'un tableau large se déroule sans masquer les montants et qu'Échap referme les panneaux. Étendre la recette à Firefox et Safari avant de marquer la compatibilité complète.
6. Depuis une sauvegarde existante : reprendre au même stade, vérifier la banque, les dossiers et les salles de minage. La session d'audit n'accède à aucune sauvegarde privée. Le point manuel **n'est pas un emplacement de restauration** ; export et restauration indépendants restent à développer.

## Éléments modifiés

- **Navigation et présentation :** `web/index.html`, `web/client.js`, `web/atlas/pc-desk.js`, `web/atlas/workspace-nav.js`, `web/atlas/workspace.css`.
- **Recherche et inspecteur :** `web/atlas/workspace-spotlight.js`, `web/atlas/workspace-inspector.js`.
- **Branchements des objets :** `web/atlas/bank-portal.js`, `web/atlas/connections.js`, `web/atlas/empire-ui.js`, `web/atlas/gas-infrastructure.js`, `web/atlas/project-dossier.js`.
- **Données en lecture seule :** `engine/grid.js` (la projection existante expose aussi le détail de la prochaine sortie), `worker/service.js` (indicateurs et index). Pas de changement de schéma de sauvegarde ni de règle économique.
- **Compilation et tests :** `scripts/build.py`, `scripts/smoke-command-bar.cjs`, `scripts/smoke-workspace-inspector-controls.cjs`, `scripts/smoke-workspace-inspector.cjs`, `scripts/smoke-workspace-routing.cjs`, `scripts/smoke-workspace-spotlight.cjs`.

## Suivi du dernier audit

Le rapport consolidé décrit surtout V70/V72. L'empreinte est arrivée au pied de page en V73 ; cette refonte la met aussi dans la barre. Le différé du siège a été exercé en Chrome sur une sauvegarde isolée et avec une échéance accélérée ; cela ne prouve ni l'encaissement sur une vraie campagne hébergée sur 30 jours, ni la reprise après panne d'hébergement. Lancer la recette visuelle multiplateforme d'abord, puis le carnet d'engagements (caisse datée et point bas, capital/intérêts, facturé/encaissé), le devis étendu et les campagnes comparatives J30/J60/J90 contrôlées. Les critères Steam/PvP restent la restauration éprouvée, les droits de données et une campagne solo lisible. Aucun nouveau territoire ni produit de crédit n'est nécessaire à ce jalon.
