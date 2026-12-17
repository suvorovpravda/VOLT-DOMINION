# Minage, calcul et réserve de crise · proposition produit

**Statut : dossier de conception, aucun changement de l’application ni de sauvegarde.** Tranche destinée à Cassius. Le but : un centre de calcul avec plusieurs stratégies réellement viables, et une réserve de crise mesurable pour le joueur qui conserve ses jetons.

## Ce qui existe et doit être réutilisé
- `engine/grid.js` : décisions automatiques (site et colocation), contraintes du lot, coût et marge, production, portefeuille et crédit garanti. Les plafonds et les conditions bancaires existantes restent la source de vérité. Si la valeur nette du groupe est non positive ou si les conditions de risque suspendent le crédit, accumuler des jetons ne débloque pas automatiquement un prêt.
- `web/atlas/mining-console.js` : exploitation, profils de lot, rentabilité, usure, maintenance et capacité ; `web/atlas/gpu-compute.js` : devis et contrats de calcul ; `web/atlas/bank-portal.js` : dépôts, unités libres, garanties actives et nouveaux prêts.
- La faible rentabilité ressentie par le joueur est un signalement, pas une mesure de son atelier. L’audit doit séparer production brute, interruption, rendement des machines, coût du courant, hébergement, maintenance, amortissement, récompenses en attente, ventes déjà faites et valorisation. Ne pas modifier globalement les récompenses avant d’avoir cette décomposition.

## 1. Styles de jeu combinables, sans classe imposée
| Intention | Décision récurrente | Prix à payer |
|---|---|---|
| Réserve de crise | Conserver les jetons libres, décider entre vente partielle, dépôt et crédit. | Immobilisation et volatilité ; la banque peut fermer le crédit au mauvais moment. |
| Cash régulier | Vendre de quoi payer les charges, choisir des conditions de règlement prévisibles. | Moindre exposition à la hausse et frais de vente. |
| Valoriser les surplus | Allouer le courant entre vente, stockage et minage ; priorité à la desserte publique et aux contrats. | Moins d’heures de marche et dépendance au réseau. |
| Calcul IA/HPC | Réserver des GPU compatibles à des travaux sous SLA, exploiter les créneaux libres. | Fibre, refroidissement, immobilisation, pénalités lorsqu’une promesse n’est pas tenue. |
| Jouer les cycles | Choisir actifs et pools, revente/achat opportuniste du matériel. | Variance, obsolescence et liquidité réduite. |

Permettre de combiner les profils par site ; un ASIC ne devient pas une baie GPU. Réutiliser le même réseau nodal, le grand livre, les identifiants de sites et les échéances. Pas de flux financier ou thermique séparé qui produit de la valeur sans contrepartie.

## 2. Deux écrans de décision
### Exploitation
- Premier lot : sur un site raccordé, comparer louer et acheter, puis choisir la puissance et un profil d’exploitation. Devis lecture seule avec coûts complets, étapes avant ouverture et sensibilité au prix du courant.
- Tableau « maintenant / prochain jour » : puissance allouée, consommation et coût d’opportunité du MWh, production brute, loyers/refroidissement/maintenance/amortissement, marge en cash et marge valorisée séparées.
- Trajet vers la cause de la baisse : ligne, prix, stock, chaleur, service, matériel, contrat, panne. Pour chaque arrêt, montrer la raison et la prochaine condition de reprise ; garde anti-bascule répétée. La politique encadre, ne passe pas d’ordre financier.
- Progresser en rendant le site plus efficace, pas en empilant des bonus : consigne, réseau, emplacement, refroidissement, maintenance, durée utile et revente. Vendre la chaleur uniquement avec débouché, capacité et contrat réels.

### Réserve
- Afficher **jours de dépenses essentielles couverts**, avec horizon et hypothèses. Séparer jetons en attente, détenus, libres et gagés, produit net de vente, crédit disponible aujourd’hui et scénario stressé. Ne jamais cumuler vente et crédit sur le même actif. Le placement en garantie n’est pas un virement, et aucun crédit ne part au seul paramétrage du profil.
- Trois poches : **couvrir l’exploitation**, **réserve**, **réinvestissement**. Les ventes ne suivent un seuil qu’après activation explicite de la règle. Dépôts et prêts affichent seuils, coût, échéance, contrepartie et conditions de libération. Préserver tous les prêts et accords signés.
- Exemple simulé : gains valorisés 18 k€, charges d’exploitation 12 k€. Une vente équivalente aux charges couvre la période et laisse environ 6 k€ valorisés en jetons, avant frais ; tout conserver fait sortir 12 k€ de caisse. Exemple énergétique : 10 kW × 6 h = 60 kWh. À 15 € de gains, reste 9 € avant frais si le courant coûte 6 € ; résultat déjà −3 € si le courant coûte 18 €. Les ordres de grandeur ne sont ni rendements promis ni résultat de la partie réelle.
- Réserve stressée : tester simultanément cours bas, électricité chère, dettes ou crédit bloqué. Proposer les choix disponibles et leurs conséquences : vendre des unités libres, réduire ou suspendre les charges, ou simuler un prêt en Banque quand il est éligible. Ne pas inventer une liquidation automatique.


### Trois activités, trois contrats, dans Minage & calcul
L’entrée **Contrats de calcul** se trouve dans cette application, au côté de **Mes ateliers**, **Matériel**, **Gains & dépenses** et **Réserve crypto**. Conduite montre la puissance et la chaleur ; Banque rapproche les sommes réellement encaissées ; l’Agenda rappelle les échéances. Aucun de ces écrans n’exécute une opération à la place de Minage & calcul.

| Activité | Ce que le joueur comprend et décide | Flux et état actuel |
|---|---|---|
| **Vendre du calcul (IA/HPC)** | Réserver une baie pour un client, comparer énergie, marge, délai et pénalité en cas de service insuffisant ; choisir contrat ferme ou flexible si les offres le permettent. | Le moteur rémunère le service mesuré et peut débiter la pénalité SLA. Montrer le relevé et distinguer prévision, livré, encaissé et pénalité. |
| **Produire des preuves (ZK)** | Répondre à une demande bornée, avec délai, volume attendu et débit de traitement ; arbitrer intercaler un travail flexible ou réserver une baie. | Récompense en jetons fictifs hors caisse aujourd’hui. Un futur débouché exige contrepartie, frais et liquidité ; pas de conversion magique en euros. |
| **Exploiter un nœud (DePIN)** | Choisir un site en fonction du service et de la disponibilité attendue ; comparer revenu, couverture utile et coût de continuité. | Récompense hors caisse aujourd’hui. L’évolution doit rémunérer un service effectivement fourni, non un GPU simplement allumé. |

**Défaut repéré au SHA `fc291bea`.** Les lignes `upgradeOnly` (ASIC/Chia) sont projetées avec les baies ; leur formulaire propose des activités GPU que le serveur refuse. Séparer **matériel modernisable uniquement** et **baies de calcul éligibles**. Avant le devis, présenter manque de fibre, stockage, puissance/raccordement, bail trop court, baie occupée, couplage indisponible ou impact post-quantique, avec une action ciblée. Une absence de baie doit mener au devis existant, pas à une commande automatique. Ce constat ne suffit pas à identifier la cause exacte sur la campagne de Vincent.

**Premier parcours à prouver : IA/HPC**, devis net estimé → réservation → résultat du service → versement ou pénalité → relevé bancaire → fin et libération de la baie. Puis prouver ZK et DePIN sur des besoins distincts qui changent les décisions du joueur. Pour chaque parcours, tester absence de baie, ASIC, capacité insuffisante, bail court, indisponibilité de couplage, service normal, coupure/reprise et même reçu sans double règlement. Vérifier l’alignement énergie/contrats/grand livre, droits acquis post-quantique, et absence de jetons fantômes ou non éligibles dans la réserve bancaire.

[Retour joueur et constat initial](https://github.com/suvorovpravda/VOLT-DOMINION/pull/42#issuecomment-7790011638). Cassius choisit comment approfondir ces mécaniques et les raccorder sans réécrire le cœur : réutiliser les baies, la file des lots, la capacité par secteur, le devis et le reçu serveur et les flux du grand livre.

## 3. Livraison en quatre tranches testables
1. **Mesurer et rendre lisible** : un atelier, un lot loué, production, coûts, arrêt, reprise ; le reçu ouvre la bonne ligne en Banque. Ne modifie pas les taux ni les règles.
2. **Réserve de secours** : trajectoire et distinction cours/vente/crédit. Tester valeur nette négative, solde en attente, jetons bloqués, blocage crédit, coupure de réponse, remise en route et replay sans double débit ni vente.
3. **Pilotage multi-sites** : vive priorité au réseau, créneaux de calcul sous SLA et surplus. Comparer trois joueurs sur une même graine et un même horizon, avec prix bas, énergie chère et coupure. Vérifier bilan par tick, rentabilité et disponibilité ; une stratégie ne doit pas dominer partout.
4. **Investissement et long terme** : hangars, fibre, maintenance, revente/reconversion, contrats de chaleur réellement raccordés. Tracer causes, coûts et résultats ; ouvrir de nouvelles technologies seulement après une campagne jouable. Droits acquis et secteur conservés.


## 4. Refonte Chia de bout en bout : stockage, services et portefeuille XCH

**Retour joueur : Chia est signalé injouable.** L’ancienne [recette Lot 4 Chia](https://github.com/suvorovpravda/VOLT-DOMINION/blob/fc291bea59eafc37253fd7d8783eff02b81414ef52ed0dfb12be36a96bee46d2/docs/lot4-chia/RECETTE.md) prouve des achats, des ventes, la profondeur du carnet et des reçus sur son candidat, pas la jouabilité complète sur V201 ni la cause du blocage réel. Elle documente aussi un ancien relevé avec six fermes à 0 W par priorité clients et un seuil électrique de 4,53 €/MWh sur un témoin, hors CAPEX et charges fixes : ce n’est pas la mesure de la ferme actuelle. Réutiliser les comptes XCH, la file, le dispatch et le carnet commun existants. Ne jamais régler une sensation de blocage en multipliant la récompense sans mesure.

### Un premier parcours que le joueur peut vraiment terminer
1. **Choisir un site** et un petit lot loué ou acheté. Le devis compare capacité disque utile, budget total, puissance de préparation, énergie de maintien, arrivée, raccordement et capacité d’export. L’ordre ne promet aucun XCH avant mise en service.
2. **Préparer les disques (plots)**. Introduire le mot technique après l’explication : les fichiers préparés prennent de la place et permettent de participer au farming. Afficher file, travail effectué, énergie et date estimée ; distinguer énergie de préparation et de maintien. Si la campagne ou le site est en pause, montrer le motif et l’action pertinente : livraison, horloge, ligne saturée, priorité clients, courant trop cher, disque plein ou défaut.
3. **Exploiter et choisir le débouché.** Trois activités distinctes : fabriquer des plots pour un client et encaisser un prix de prestation ; héberger des disques avec une obligation de disponibilité ; farmer pour son compte avec une récompense XCH variable. Pour la même capacité, une tâche réservée à un client n'est pas considérée libre. Clarifier qui paie le courant, les interruptions et le remplacement.
4. **Encaisser ou conserver.** Séparer XCH en attente, XCH versés, valeur au cours et produit net d’une vente. Présenter dépôt ou garantie uniquement si le contrat bancaire du jeu accepte effectivement XCH ; le registre examiné n’en fait pas aujourd’hui un actif éligible au crédit garanti standard. Le carnet peut refuser une vente à la limite ; orienter vers réduction de la taille, révision de la consigne ou attente, jamais vers une fausse exécution.

### Échelle d’un groupe multinational : un réseau de sites, pas dix fermes identiques
- **Spécialiser les sites** : centre de préparation près du surplus ou d’un fournisseur, centre de stockage où l’énergie et la maintenance sont stables, site proche du client pour les engagements de disponibilité. Donner une décision de bout en bout : préparer à A, exploiter à B si le transfert est viable, ou tout centraliser pour éviter les frais. Déplacement sur support ou transfert via réseau abstraits avec coût, débit/temps, indisponibilité et intégrité. Un même plot actif sur un seul site à un instant donné ; aucune duplication de capacité ou de récompense.
- **Piloter les filiales** : vue mondiale par pays/site avec investissement, capacité libre/réservée, kWh, disponibilité, engagement client, marge, XCH libres et cash net. Séparer comptes locaux et vision consolidée ; les transferts internes ne fabriquent pas de chiffre d’affaires. Un contrat réellement local, un prix d’énergie et une liaison locale limitent chaque site. Ne pas bloquer la desserte publique pour honorer artificiellement un SLA.
- **Diversifier pour une raison** : un hub central est efficace mais expose à une panne ; deux sites coûtent plus cher et peuvent permettre un repli si contrat, énergie, fibre et disques le permettent. Aucune redondance rémunérée si les deux sites dépendent du même goulot. Différencier les contrats : ferme en propre, capacité hébergée, prestation de plots, capacité de secours. L’Avocat explique la répartition du risque et la sortie ; l’Agenda suit échéances et indisponibilités.
- **Gérer le patrimoine et la réserve commune** : moderniser ou céder les disques, transférer un lot client avec accord, conserver ou céder une fraction de XCH en fonction de la trésorerie. Définir qui peut mobiliser les fonds d’une filiale ; ni la réserve de la filiale ni une créance n’est automatiquement la caisse de la holding. Pas d’emprunt ni de vente automatique sans consentement explicite. Distinguer devise, frais, transit et délai selon le périmètre fiscal effectivement livré (#40), sans lancer la fiscalité par anticipation.

### Tranches et preuves propres à Chia
A. Reproduire panne et premier parcours sur build exact : achat → livraison → préparation → farming → versement → vente nette. Afficher attente et cause. Réconcilier pas par pas puissance/énergie/XCH/€ ; rejouer à prix et capacité différents.  
B. Mettre trois débouchés en concurrence : prestation client, hébergement, farming. Comparer coût complet et délai de récupération sur 7/30/90 jours. Si aucune version raisonnable ne couvre ses coûts sur un bon site, corriger la cause étayée (débit de préparation, coût, faible liquidité ou débouché), pas le taux de tout le minage.  
C. Deux sites, puis multinational : vérifier saturation, déplacement sans double farming, échec et reprise, panne commune vs indépendante, SLA et sortie ; comparaison portefeuille/site/filiale, migration sans perte de ferme, de plots et de XCH. Vente après perte de réponse : même référence, un seul débit de XCH et un seul crédit d’euros. Les anciennes campagnes gardent leurs actifs et leurs droits.

**Décision pour Cassius :** approfondir les stratégies et choisir la meilleure couture avec `chiaDispatch`, `engine/chia-report.js`, `engine/xch-campaign.js`, `engine/xch-market.js`, devis/ordres/reçus, Banque et réseau communs. Pas de réécriture du cœur ni de notion de « site mondial » déconnecté de sa capacité physique. Tester d'abord le petit parcours, sans en faire le plafond d’ambition du système.


### Direction joueur validée : faire vivre les sites autour de Chia

Vincent valide la boucle des **nouveaux quartiers** comme direction à suivre pour Chia. Elle prime sur une refonte qui ne ferait qu’ajouter du matériel, des formulaires ou des rendements. Une activité choisie doit **faire apparaître un changement visible sur l’Atlas ou sur la fiche du site**, attirer de nouvelles demandes et transformer les choix suivants.

Un même atelier raccordé reçoit trois propositions, et n’a pas les moyens de toutes les accepter d’emblée :
- **Atelier de préparation pour des clients** : un premier lot livré attire un client plus important. Le joueur choisit d’agrandir ou de rester flexible face à une charge en pointe.
- **Quartier d’hébergement de données** : des clients installent leurs équipements autour du site ; la demande s’accroît seulement si le réseau et la disponibilité suivent. Garder une réserve de secours a un coût mais peut ouvrir de meilleurs contrats.
- **Ferme en propre** : le site conserve ses XCH, choisit son débouché et peut constituer une réserve. L’incertitude des revenus et les coûts visibles la distinguent de la prestation client.

Proposition de prototype, non spécification rigide : un site, trois offres, une ou deux acceptables selon sa capacité, un client qui ouvre visiblement, puis une conséquence qui appelle une deuxième décision. Le joueur non spécialiste doit comprendre et finir ce parcours en une courte session, sans apprendre les unités de stockage avant son premier choix. Cassius approfondit, compare les variantes et garde la mécanique qui donne le plus envie de continuer. Les choix impliquent des coûts, des délais et des obligations réels ; ils ne sont ni cosmétiques ni un gain garanti.

L’Atlas reflète des états déjà prouvés dans le moteur, Minage & calcul gère le site, Conduite mesure la charge et Banque ne règle que le service effectivement livré. Aucune nouvelle simulation parallèle. **La fusion peut devenir une extension tardive pour un campus plus vaste, pas un prérequis pour rendre Chia amusant.** Le signalement de parcours cassé reste à reproduire et corriger avant extension.

## Critères transverses
Devis et consultation en lecture seule ; confirmation et reçu durables, aucune création de cash via valorisation ; électricité/stock/chaleur reconciliés et charge publique prioritaire ; données inconnues signalées, pas de gain fictif ; reprise après deux onglets et perte de réponse ; interface clavier et deux thèmes ; SHA, campagne jetable et commande reproductible. Point d’arrêt avant tout changement comptable, migration, modification de production ou interprétation d’un résultat local comme verdict sur l’atelier de Vincent.

Liens : [plan neuf applications](PLAN-PRODUIT-NEUF-APPLICATIONS.md) · [Bourse et Holding #38](https://github.com/suvorovpravda/VOLT-DOMINION/issues/38) · [tranche de lecture Bourse #41](https://github.com/suvorovpravda/VOLT-DOMINION/pull/41).
