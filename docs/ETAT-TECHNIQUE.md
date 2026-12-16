# Volt Dominion — état technique et décisions de reprise
Mise à jour de statut du 16 décembre 2026. Ce document décrit l’architecture ; les statuts produit, les blocages signalés et les critères de sortie sont dans le [plan de reprise](../ROADMAP.md). Les Lots 5, 6 et 7 sont présents en production mais à fiabiliser. Une fusion GitHub n’est ni une qualification de jouabilité ni une mise en ligne.

## Architecture et lancement
- `engine/grid.js` : simulation centrale, horloge, production/consommation, allocation de l'énergie, finances, décisions de campagne. Modules voisins pour minage, GPU, redressement et capital, Agenda et prospection.
- `worker/service.js` et `drizzle/` : serveur de la campagne, persistance, lecture, validation des commandes, devis et reçus. Le client ne fait pas autorité sur la caisse.
- `web/client.js` et `web/atlas/` : interface, carte, navigation, Banque, contrôles, Agenda et feuille de route. `web/scenarios/` : bancs 3D du jeu web.
- `prototypes/godot-aix/` : prototype historique archivé, non distribué. Godot 4 n’est plus une cible ; conserver le Worker JS/SQLite et la stack Web, puis valider le lanceur QR Windows/macOS.
- Compiler le web : `python3 scripts/build.py` ; tests Node 24 dans `scripts/` et `scripts/e2e/`. D1 local nécessaire pour exécuter une campagne serveur. Ne jamais importer la sauvegarde réelle pour la recette.
- Le dossier produit daté est une archive de contexte. Pour l’état de livraison, prendre le plan de reprise et la feuille de route Échap du build affiché.

## Quoi garder, corriger ou reconstruire
| Domaine | État et limite | Décision et preuve attendue |
|---|---|---|
| Horloge, réseau et transactions | Simulation web existante ; un cycle complet ne se résume pas à un écran | **Garder** les règles serveur et leurs tests. **Optimiser** sur profilage : temps par pas, mémoire et ralentissement des campagnes longues ; comparer avant/après sans changer les résultats. |
| Caisse et redressement | La reprise de la gestion courante fonctionne ; ce n'est pas le rachat des parts | **Clarifier** gestion, veto et majorité. Conserver le journal des mouvements et l'idempotence des devis et reçus ; vérifier transactions, seuils et retour au dossier. |
| Banque et chantiers | Liaison réelle et échéances vérifiées ; reçu vers chantier et retour au filtre testés sur copie | **Moderniser** les interfaces par établissement, afficher coût, origine, solde et droits. Ajouter un parcours facture → reçu → bon chantier sans nouveau débit. |
| Agenda / rappels | Le contrôle hydraulique exact a été vérifié en ligne dans `d9ab2296` | **Conserver** le lien vers l'ouvrage exact et le focus, puis **refaire la présentation** calendrier, urgences et dossiers, sans réécrire le moteur des échéances. |
| Prospection et Atlas | La fiche autrichienne solaire est locale ; l'étude suédoise payée est conservée ; livraison du rapport pas encore jouée | **Clarifier** l'enregistrement et les états. Clic hors pôle → pistes contextualisées → étude ou refus explicite. Ajouter réception du rapport et navigation inverse, sans promettre un chantier fictif. |
| Chia, GPU, ASIC | Chia multi-fermes raccordé et premier devis GPU intégrés à `d9ab2296`. Recette de coupure et de reprise sur copie. | **Vérifier** au-delà de la copie ; deux sites/coupure/reprise, puissance réellement consommée, comptabilisation unique, commandes et reçus vérifiés. Tester aussi la concurrence entre usages. |
| Raccordements / énergie | Étang de Berre 64 MW vérifié ; Vallée du Rhône hors concession ; dépôts à améliorer | **Simplifier** les formulaires et réécrire les écrans trop denses, conserver les validations : pas de capacité livrée avant réception. Vérifier dépôts, transport et raccordement du combustible. |
| 3D et menus | Ancien banc web Aix non refait ; pilote Godot isolé | **Refaire** modèles, éclairage et matériaux. Garder Godot 4 au premier plan pour le natif ; version web toujours jouable. Mesurer au lieu de promettre la performance. |
| Concurrence et Fury | Impact dans une campagne longue et parcours des conseillères pas encore suffisamment prouvés | **Revoir** ce qui ne crée aucune conséquence ; tests de décisions de rivaux visibles et d'aide contextuelle utile. |
| Distribution Windows/Mac et multijoueur | Pas de client final ni de PvP public | **Après la stabilisation**, qualifier le lanceur connecté au même service, connexion QR officielle et mises à jour signées. Solo libre et multi restent indisponibles tant que logiciels et recettes serveur ne correspondent pas. |

**Pas de réécriture intégrale recommandée maintenant.** Isoler les écrans à refaire et leurs tests ; ne remplacer un module du moteur qu'avec un cas reproduit, une comparaison de résultats et un plan de migration.

## Historique des candidats, avant intégration au build d9ab2296
- Chia/GPU : build de copie `8c19ccfc73ec4c4d` ; deux kits de 1 To distincts dans Chrome, coupure et reprise vérifiées au moteur, reçu unique après coupure.
- Agenda : build de copie `f5db4b8f510c7e43` ; deux contrôles ouvrent deux ouvrages distincts et restituent le focus, sans avancer l'horloge.
- Banque : candidat `e40353f694529066` ; deux reçus de même montant ouvrent le bon chantier ; retour sur Dépenses page 2.
- La CI du socle fusionné a réussi après migration du smoke vers le parcours devis → confirmation. Ce résultat ne remplace pas une recette Chrome/D1 hébergée.
- Chaque mise en ligne actualise la feuille de route dans le même paquet : « en ligne », « testé sur copie », « à faire ». Pas d'annonce de mise en ligne tant que le site ne sert pas la bonne version.
