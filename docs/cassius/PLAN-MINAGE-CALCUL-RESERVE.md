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

## 3. Livraison en quatre tranches testables
1. **Mesurer et rendre lisible** : un atelier, un lot loué, production, coûts, arrêt, reprise ; le reçu ouvre la bonne ligne en Banque. Ne modifie pas les taux ni les règles.
2. **Réserve de secours** : trajectoire et distinction cours/vente/crédit. Tester valeur nette négative, solde en attente, jetons bloqués, blocage crédit, coupure de réponse, remise en route et replay sans double débit ni vente.
3. **Pilotage multi-sites** : vive priorité au réseau, créneaux de calcul sous SLA et surplus. Comparer trois joueurs sur une même graine et un même horizon, avec prix bas, énergie chère et coupure. Vérifier bilan par tick, rentabilité et disponibilité ; une stratégie ne doit pas dominer partout.
4. **Investissement et long terme** : hangars, fibre, maintenance, revente/reconversion, contrats de chaleur réellement raccordés. Tracer causes, coûts et résultats ; ouvrir de nouvelles technologies seulement après une campagne jouable. Droits acquis et secteur conservés.

## Critères transverses
Devis et consultation en lecture seule ; confirmation et reçu durables, aucune création de cash via valorisation ; électricité/stock/chaleur reconciliés et charge publique prioritaire ; données inconnues signalées, pas de gain fictif ; reprise après deux onglets et perte de réponse ; interface clavier et deux thèmes ; SHA, campagne jetable et commande reproductible. Point d’arrêt avant tout changement comptable, migration, modification de production ou interprétation d’un résultat local comme verdict sur l’atelier de Vincent.

Liens : [plan neuf applications](PLAN-PRODUIT-NEUF-APPLICATIONS.md) · [Bourse et Holding #38](https://github.com/suvorovpravda/VOLT-DOMINION/issues/38) · [tranche de lecture Bourse #41](https://github.com/suvorovpravda/VOLT-DOMINION/pull/41).
