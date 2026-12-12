# Volt Dominion · Lot 4 · Chantier 2
**Recette sur campagne synthétique et SQLite jetable. Aucun déploiement, aucun push, aucune donnée de la campagne de Vincent.** Valeurs de jeu, non mesurées sur les sites réels. Le Worker JavaScript et `GRID.tick` restent l’unique autorité. Les sauts d’horloge passent jusqu’au pas précédant chaque échéance ; la bascule elle-même passe par un vrai tick.

## Offshore, du devis à l’injection
- Golfe de Fos : 32 m, 30 km. Large du Var : 92 m, 51 km. Provence profonde : 160 m, 83 km. Les fondations posées ne sont pas disponibles à 92 m. Le prix du câble intègre la distance, le fonctionnement intègre pertes et plafond ; une base portuaire intervient dans le coût initial puis dans l’entretien.
- Large du Var à cinq éoliennes : 60 MW nominaux, 48 MW de plafond du câble marin, **126 435 500 €** pour cinq lots. Les cinq rejeux renvoient le même reçu ; aucune révision ni aucun débit supplémentaire. Une référence réutilisée pour un autre ordre est refusée.
- Avant mise en service : **0 MW**. Après un vrai tick : **10,059668 MW bruts**, **0,427536 MW perdus** sur le câble, **9,632132 MW injectés**. Le pas de 5 minutes suivant ajoute **0,802678 MWh** au compteur. Le câble marin, le plafond public du secteur et l’écrêtage public sont des notions distinctes.
- Entretien constaté : **715,45 €** une seule fois au pas horaire. Déconnexion du poste côtier : **0 MW** proposé et livré, **7,179606 MW** indisponibles au vent du pas de déconnexion.

## Combustibles : le brut n’entre jamais en cuve aval
- Construction du bassin pétrole : **3 600 000 €**, puis mise en service. Les deux gestes sont idempotents. Les quatre premiers pas montrent la séparation :

| Pas après démarrage | Brut (barils équiv.) | Traité en tampon (barils) | Raffiné en cuve (barils) | Électricité thermique cumulée (MWh) |
|---:|---:|---:|---:|---:|
| 1 | 4,8 | 0 | 0 | 0 |
| 2 | 5,6 | 3,2 | 0 | 0 |
| 3 | 6,4 | 3,2 | 3,2 | 0 |
| 4 | 7,2 | 3,2 | 3,2 | 2,0672 |

- Le groupe consomme **3,2 barils déjà livrés** au pas 4 ; le flux amont les remplace ensuite. Un ordre d’achat aval indépendant livre **350 barils** pour **31 795,93 €** : la cuve passe de **3,2 à 353,2 barils** uniquement à réception. Le rejeu ne débite pas deux fois. Les compteurs d’extraction ne bougent pas lors de cet achat aval.
- Les modèles pétrole **et** gaz vérifient la conservation sur **240 pas chacun**, incluant saturation, évacuation interrompue/reprise et risque d’incident déterministe. Le premier arrivage gaz, dans le test de règle pure, est de **14,4 MWh PCI**. La traversée complète Worker → centrale a été mesurée pour le fioul, pas pour le gaz.

## Refaire la recette
```bash
python3 scripts/build.py
node scripts/smoke-offshore.cjs
node scripts/smoke-upstream.cjs
VD_EXPORT_SYNTHETIC=/tmp/volatile-offshore.json node scripts/e2e/offshore-worker.mjs
VD_COPY=/tmp/volatile-offshore.json VD_OFFSHORE_LOT4=1 VD_OUT=/tmp/offshore-captures \
  CHROMIUM=/chemin/vers/chromium node scripts/recette-joueur-v182.cjs
```
L’Atlas maritime est une carte schématique de simulation, pas une carte de bathymétrie réelle. Les concessions jouables testées sont rattachées au siège Aix. Ne pas ouvrir le Chantier 3 avant arbitrage.

## Résultat de recette candidat `13b35bbc`
**30/30 scripts ciblés**, plus **1/1 parcours Chromium** 1440 × 900. Ce dernier a traversé les trois portées maritimes, vérifié les données du Large du Var, signé le premier lot du Golfe de Fos avec reçu, ouvert le planificateur de raccordement et utilisé le lien de Dépôts vers Amont. Aucune erreur JavaScript, réseau interne ou console observée. Les sorties brutes accompagnent les captures.
