# Contrôles officiels et redémarrage du parc

- Dans **Installations → Contrôles et remises en service**, distinguer les visites annoncées dans les prochaines 24 h simulées, les contrôles en cours et les ouvrages à redémarrer. Les visites plus lointaines sont consultables dans le volet « Autres visites prévues ».
- Chaque visite indique autorité, date, durée et frais prévus. Une ligne de journal informe à J−1 simulé (si une ancienne sauvegarde a déjà atteint l’échéance, il peut ne pas y avoir de nouveau préavis avant le contrôle).
- Le planning moteur et son aperçu utilisent le même ordonnancement. Les visites officielles ordinaires sont étalées avec 2 h simulées entre les interventions ; les sanctions peuvent tomber indépendamment. Une réparation, un arrêt ou une sanction peut déplacer une visite.
- La clôture ne commande pas un redémarrage. Le bouton de la file exige un clic du joueur et reste inactif en cas d’entretien, d’absence de liaison ou d’usure rédhibitoire. Un deuxième ordre identique est refusé, pas interprété comme une commande d’arrêt. Les installations déjà volontairement arrêtées lors d’une sanction ne sont pas réinscrites en reprise.
- Taux, coûts, durées de contrôle et mécanique des sanctions ne changent pas. Le jeu ne déclenche pas une pause globale simplement à cause d’un préavis.

## Vérification

`node scripts/smoke-inspection-agenda.cjs` : calendrier dès J1, dates théoriques et réelles alignées, contrôles legacy dus ensemble séquencés, préavis journalisé une seule fois, indisponibilité pendant le contrôle, aucune reprise automatique, redémarrage manuel et sanction distincte, rendu de la file. `node scripts/smoke-asset-lifecycle.cjs` : régression des devis, réparations, frais et sanctions différées.
