# VOLT DOMINION — audit interne de l’économie

**Conclusion : les décisions ont un effet mesurable et les flux électriques s’équilibrent dans les essais. La campagne est jouable, mais l’économie n’est pas encore calibrée.** Les deux écarts les plus sensibles sont les contrôles d’installations qui s’enchaînent au démarrage et les échéances bancaires qui restent des projections, sans amortissement au fil du temps.

## Cadre de la recette

- `node scripts/audit-economy.cjs > /tmp/volt-economie.json` depuis le dépôt ; Node uniquement. Le script contient les configurations et les assertions de bilan et de capacité.
- Parties fictives neuves en solo, moteur exécuté à pas de 5 minutes, sans accès à la campagne de Vincent. Redémarrage après contrôle uniquement dans le scénario explicitement indiqué, au moyen de la commande normale du jeu. Simulations de 72 h à 30 jours ; le script n’évalue ni le minutage navigateur ni les interruptions de session.
- Archives météo, demande, spot électrique et crypto de 2025 incluses ; la demande régionale est redimensionnée et les prix du jeu sont ajustés. Les prix des combustibles, du carbone, des contrats et les conditions bancaires restent des **modèles de jeu**, pas des observations du marché en décembre 2026. Sources et limites détaillées dans [DATA.md](../DATA.md).
- « Résultat d’exploitation » = cumul du résultat du moteur. Il ne comprend pas les opérations ponctuelles comme les frais de contrôle, achats d’actifs et décaissements de financement. La couverture est l’énergie servie divisée par l’énergie demandée ; les « heures avec manque » peuvent désigner un déficit partiel.

## Résultats reproductibles

| Scénario | Durée | Demande servie | Heures avec manque | Résultat d’exploitation |
|---|---:|---:|---:|---:|
| Aix, moyen, départ hiver, sans intervention | 30 j | 84,04 % | 522,92 h | −1 666,62 k€ |
| Aix, même partie, réactivation manuelle immédiatement après chaque contrôle | 30 j | 99,81 % | 19,50 h | −162,85 k€ |
| Aix, moyen, départ « prix négatifs », sans intervention | 30 j | 99,97 % | 7,50 h | +1 238,75 k€ |
| Berlin, moyen, départ hiver, sans intervention | 30 j | 75,91 % | 534,42 h | −3 669,79 k€ |
| Aix, réaliste, départ hiver, sans intervention | 30 j | 84,04 % | 522,92 h | −1 718,41 k€ |
| Aix, imports seuls | 14 j | 78,54 % | 333,50 h | −983,63 k€ |
| Aix, gaz seul et pas d’import | 14 j | 50,98 % | 160,92 h | −2 747,35 k€ |
| Aix, panne totale, trésorerie de départ réglée à 1 M€ | 7 j | 0 % | 168 h | −2 570,51 k€ |

**Garde-fous vérifiés.** L’écart maximal du bilan production + imports + décharge contre demande servie + exports + charge + minage réseau + hydrogène est inférieur au seuil de 0,0000001 MW dans ces essais (arrondis flottants). L’import ne dépasse pas la capacité effective. La fourniture critique est maintenue dans les cinq premières variantes et les imports seuls, pas quand toute alimentation tombe ni durant l’arrêt du seul groupe gaz.

**Marché et couverture.** Pour le contrat de simulation de 72 h à 84 €/MWh, sur jusqu’à 18 MW et prime de 6 k€, le gain net contre la même partie sans couverture est de **+20,28 k€** au départ hiver, **+36,86 k€** au départ en pointe et **−5,69 k€** au départ « prix négatifs ». Ce ne sont pas des probabilités ni une prévision. L’option amortit le prix, pas l’indisponibilité de la liaison.

**Carbone.** Sur deux parties gaz seul identiques, sans stock initial de quotas, achat auto actif : 247,41 k€ dépensés et déficit nul à la clôture. Achat auto coupé : 3 251,50 quotas manquants et 357,66 k€ de pénalité à la clôture ; le déficit reste dû. Le mécanisme de simulation opère une clôture tous les 30 jours de campagne, sans prétendre reproduire le calendrier réglementaire.

**Dette.** La simulation à 20 M€ de dette, taux annuel 4,2 %, comptabilise 69,04 k€ d’intérêts sur 30 jours ; le principal est encore de 20 M€. L’étude à 5 M€ sur 60 mois (cas séparé, départ réaliste et dette nulle) affiche autour de 96 k€/mois. Le moteur traite cependant un tirage comme une dette globale et ne prélève pas cette mensualité ; le remboursement de capital nécessite une action. Ce n’est pas encore un prêt amortissable en exploitation.

**Minage.** Lot hébergé de 50 Foudre Pro, contrat de 14 jours, campagne hiver ; vente automatique, stratégie « marge d’abord ». Les chiffres ci-dessous sont en euros et couvrent toute la durée de fonctionnement après livraison.

| Hébergement | Coût initial | Valeur produite | Charges directes | Marge hors mise | Marge après mise |
|---|---:|---:|---:|---:|---:|
| NorrGrid, Finlande | 90 000 € | 8 162,58 € | 2 384,03 € | +5 778,55 € | −84 221,45 € |
| Hébergement SLA | 77 000 € | 8 386,51 € | 4 025,45 € | +4 361,06 € | −72 638,94 € |

Dans ces deux fenêtres, « production prioritaire » ne change pas le résultat car le coût marginal demeure couvert à chaque heure éligible. Cet essai ne classe pas l’ensemble des matériels, cryptos, horizons ou sources d’énergie. Rentabilité d’exploitation et rentabilité après mise sont bien deux choses différentes : le devis les calcule, mais un écran qui ne mettrait en avant que la première ferait mal comprendre le risque.

## Priorités de correction

1. **P1 · Inspection et redémarrage.** Les premières inspections sont programmées à quelques heures d’intervalle autour de la première semaine ; elles laissent les installations arrêtées une fois closes. Expliquer l’effet sur le réseau, annoncer les prochains contrôles, lister les installations « à redémarrer » et réunir les commandes sur une même vue. Conserver le redémarrage manuel.
2. **P1 · Emprunts et trésorerie.** Distinguer crédit renouvelable, tirage, intérêt et dette à terme. Pour un prêt amortissable, matérialiser les échéances, séparer intérêt et principal, puis faire apparaître retard et défaut. À défaut, étiqueter la mensualité du devis comme une projection sans prélèvement. Laisser le temps de redresser l’exploitation, mais afficher un plan de trésorerie si le compte peut passer durablement sous zéro : dans la panne extrême, il y reste plus de 104 h simulées.
3. **P1 · Raison d’être des contrats de minage.** Avant de retoucher les tarifs, mesurer au moins les baux 3/14/45 j, les achats avec décote, et plusieurs profils/cryptos/saisons. Rendre visible le résultat après mise et le point mort près du bouton de commande. Les deux offres testées permettent de produire avec une marge courante positive, mais ne récupèrent pas leurs coûts initiaux.
4. **P2 · Économie réseau.** Les clients du jeu rémunèrent l’énergie servie à un tarif unique de 105 €/MWh ; en hiver à Aix, le spot appliqué moyen est 105,76 €/MWh avant 12 €/MWh de frais d’import et le coût marginal gaz moyen atteint 145,26 €/MWh. Séparer les contrats clients à échéance, leurs tarifs et renouvellements ; calibrer les conditions de début de partie par zone et avec plusieurs périodes, sans garantir la rentabilité.
5. **P2 · Banc d’essais permanent.** Conserver ces cas, ajouter au moins une année multi-zone, des profils joueur actifs, arbitrage batterie et coût des exportations, projets/contrats/OPA, scénarios de crise et stocks. L’audit mesure un sous-ensemble des trajectoires et ne certifie ni tous les parcours UI ni les données temps réel externes.

La campagne de Vincent n’a pas été modifiée.
