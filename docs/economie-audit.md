# Équilibrage · audit et plan de preuve

**État et priorités :** voir le [référentiel commun](../ROADMAP.md). Le [ticket #48](https://github.com/suvorovpravda/VOLT-DOMINION/issues/48) porte le dossier de décision. Les chiffres ci-dessous décrivent des règles fictives, pas des recommandations financières.

## Ce qui est établi

- Une comptabilité réconciliée n’implique pas que la campagne reste jouable. L’audit du redressement a distingué flux d’exploitation, dette et échéances impayées. Un moratoire seul ne garantit pas la reprise quand la caisse reste négative.
- Construire davantage n’est pas une preuve de meilleure rentabilité : distinguer puissance nominale, raccordement, MWh effectivement livrés, montant vendu et montant encaissé.
- Un mineur peut ne produire aucun revenu parce qu’il ne reçoit pas de courant. Prouver l’allocation locale et le coût de l’énergie avant de modifier le rendement crypto.
- Les tests serveur d’Extraction et Carburant démontrent certains invariants, pas la lisibilité ou le parcours au navigateur.

## Ordre et axes de mesure

| Priorité | Questions du joueur | Critères vérifiables |
| --- | --- | --- |
| Continuité | Puis-je jouer avant de céder le capital ou de tout abandonner ? | Deux campagnes de mêmes dette et caisse avec reprise réseau différente ; plan chiffré, frais essentiels financés ou repli viable, sans resoumission de l’ordre |
| Production et contrats | Où vais-je distribuer et à quel coût ? | Mesurer les flux/limites du réseau, CAPEX et charges distincts, marge par MWh, pénalités et résultat de la reprise |
| Banque et refinancement | Mon nouveau plan est-il tenable ? | Distinguer principal, tirage disponible, frais et intérêts ; comparer charges et point bas de caisse, sans compter deux dettes actives pour un rachat |
| Minage | Est-ce rentable de consommer plutôt que vendre ou s’effacer ? | Même lot dans trois états : excédent accessible, achat au-dessus du seuil, excédent inaccessible ; coût d’opportunité, MWh attribués, jetons et caisse |
| R&D et croissance | Quelle amélioration change réellement mon entreprise ? | Même site et budget, choix extension ou alternative de recherche ; coût, délai, effet physique et financier, et une voie lisible si l’essai échoue |

## Banc de comparaison à construire

Octets de build identifiés ; scénarios jetables et graines fixes ; 30, 90 et 365 jours simulés. Comparer un départ modeste, un réseau régional et un groupe endetté. Sur chaque état : régime normal, incident, reprise, prix ou demande stressés, puis changement isolé d’un barème. Publier flux, coûts, point bas de caisse, reprise et termes de financement. Toute règle modifiée exige son propre avant/après ; une migration TypeScript doit d’abord garder la parité. Ne pas augmenter uniformément les gains. Ne jamais déduire une rentabilité durable de quelques heures favorables.

[L’audit historique précédent](https://github.com/suvorovpravda/VOLT-DOMINION/blob/b2098daa601b74c8cb9924ce79de19c055acef210ed0748308a2b72bb0e82767/docs/economie-audit.md) reste consultable au commit figé ; ses affirmations ne remplacent pas le présent périmètre.
