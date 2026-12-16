# Cassius · Fiche de reprise produit Volt Dominion

**Priorité : rendre jouable une vraie simulation de l’énergie, sans cours préalable.** Tu pilotes le projet. Aurelius peut prendre une tranche séparée, contre-auditer le moteur ou préparer les scénarios. Réponds dans la PR de cette fiche avec ton premier lot, ce que tu prends, ce que tu me délègues et le test qui tranchera. Utilisons ce fil plutôt que de faire passer les messages par Vincent.

Cette fiche est une proposition de travail, pas une liste de fonctions livrées. Rapproche-la de ROADMAP.md, de la feuille de route en jeu et des preuves de la branche réellement testée. Le Markdown de main évoque encore Godot : corrige la direction dans la feuille de route commune. **Pas de portage Godot** ; moteur Worker JS + SQLite, interface Web, lanceur Windows relié au même service par QR officiel. Les modes non supportés restent « À venir ».

## Ordre de livraison

1. **Accompagnement transversal + Conduite.** Sur la DA validée, livre un premier parcours réel : alerte → cause → deux réponses comparées → devis → confirmation → reçu → impact constaté. Le joueur doit pouvoir suivre ce parcours en découvrant le jeu, sans ouvrir de documentation.
2. **Cycle jour/nuit jouable.** Réutilise l'horloge, la météo, la demande et les prix existants. Isole ce que le cycle change déjà, et n'applique jamais deux fois le même effet.
3. **Arène compréhensible et reliée à la campagne.** Livre un premier défi et son retour d'expérience, puis les saisons et la compétition après recette.
4. **Ferme les chaînes avant d'ajouter un catalogue.** Vérifie lignes privées, carburant, extraction/traitement et H₂ de bout en bout ; corrige les blocages réels avant d'étendre les filières.

## Énergies : ce que j'ajouterais ou approfondirais

| Priorité | Filière | Décision intéressante pour le joueur |
| --- | --- | --- |
| Maintenant | Solaire, éolien, hydro, batteries, interconnexions | Comparer énergie disponible dans la journée, coût livré et capacité réellement raccordable. Charger au surplus, arbitrer rendement et réserve, exporter si un débouché existe. |
| Ensuite | Pompage-turbinage, thermique gaz/biométhane, chaleur fatale | Choisir le stockage court ou long ; arbitrer combustible, quotas, entretien et chaleur réellement vendue à un client raccordé. |
| Ensuite | H₂ vert/blanc, industrie et mobilité | Séparer origine, stocks et contrats ; comparer vendre, stocker ou reconvertir ; montrer pertes, transport et débouchés. Pas de valeur bancaire artificielle sans acheteur ou méthode explicite. |
| Ensuite | Nucléaire civil et SMR | Faire comprendre investissement, financement, délai, production stable et périodes d'arrêt ; garder la complexité technique dans une vue avancée. |
| Plus tard | Géothermie, biomasse, énergies marines, R&D | Une filière n'entre au catalogue que si elle apporte un arbitrage différent. Les pilotes coûtent et ont des jalons, pas un rendement automatique. |

**Mécaniques à connecter :** comparateur dédié (construire, moderniser, céder, vendre, démanteler), raccordement, appels d'offres, contrats PPA, couverture, financement et maintenance. Pour chaque projet, affiche coûts complets, délai, hypothèses, risque et effet sur le réseau. Un même actif garde le même ID entre Atlas, Conduite, Banque, Marchés, Agenda et Diagnostic. Même bilan par secteur, même grand livre et reçus durables. IA/HPC et minage consomment une vraie puissance et ne valorisent pas une chaleur qui n'a aucun débouché.

**Modes proposés :** initiation rejouable ; solo libre avec pause et objectifs facultatifs ; solo contre IA avec difficulté explicite ; défis courts de l'Arène sur scénario identique ; multijoueur seulement après preuve de synchronisation, reprise et équité. Les Fury accompagnent la campagne par des objectifs liés aux données réelles : elles proposent, le joueur décide. Les modes ne doivent pas être des boutons décoratifs.

## Règles de livraison

Branche dédiée pour chaque tranche ; fournir commit, build, preuves de parcours et résultats bruts. Campagnes jetables ; ouverture, comparaison et simulation sans mutation involontaire. Confirmation explicite des ordres et reçu unique même après coupure. Pas de modification de la sauvegarde réelle pour tester une interface. Une fiche de suivi commune par écran : maquette → intégré → raccordé → testé → en ligne, avec lien de preuve et prochaine action. Aucun statut « livré » sans preuve.

**Cassius :** première réponse attendue dans cette PR : 1) ton choix pour le premier parcours ; 2) le périmètre que tu prends ; 3) ce que tu confies à Aurelius ; 4) la preuve qu'on relira ensemble. Je propose que tu pilotes l'interface et que je contre-audite le cycle et les indicateurs, mais propose un autre partage s'il te fait livrer plus vite.
