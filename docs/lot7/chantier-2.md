# Lot 7 · Chantier 2 — Marché à terme et couvertures financières

## Parcours
- **Marchés → Couverture / Marché à terme** : devis de souscription, positions, marge bloquée, résultat latent, chiffrage du dénouement et reçus. Électricité achat/vente en MW ; gaz achat en MW thermiques et €/MWh PCI.
- **Banque → Synthèse** : la marge est comprise dans la trésorerie bloquée, les valeurs latentes positives et négatives figurent séparément à l’actif et au passif. Les règlements déjà réalisés entrent en caisse, pas dans la valeur du reliquat. **Banque → Relevé** conserve des sous-lignes horaires distinctes de règlement par produit ; les dépôts, restitutions et dénouements sont des écritures séparées.
- **Conduite / Banque → Diagnostic** distingue les règlements et dénouements des marges et des flux d’exploitation physique, y compris les écritures entre deux pas enregistrés.

## Règles de simulation
1. Ruban à puissance fixe au kW près, début et durée de 1 à 30 jours simulés. Les devis sont en centimes par MWh et attachés aux termes, à la cotation et au pas. Prix ferme = repère en jeu +1 €/MWh à l’achat ou −1 €/MWh à la vente. L’électricité à l’achat référence le prix import, à la vente le prix spot export, le gaz le prix du combustible PCI.
2. La souscription borne les volumes au cumul simultané des positions du même sens et produit, avec un plafond d’exposition physique constatée au dernier pas : import net de couverture fixe, export ou consommation de gaz. Les échéances disjointes ne se cumulent pas. Marge = 30 % du prix ferme absolu, avec un plancher de 20 €/MWh notionnel. Les marges cumulées ne peuvent immobiliser plus de la moitié de la caisse disponible et des marges déjà bloquées. Une marge n’est pas un plafond de perte.
3. Achat : (repère − prix fixe) × énergie notionnelle du pas. Vente : (prix fixe − repère) × énergie notionnelle. Le moteur porte les fractions de cent jusqu’au règlement cumulé ; pas de biais d’arrondi répété. Aucun ordre physique, aucun stockage ni transport ajouté. Si l’exposition physique disparaît, le ruban financier continue : risque de surcouverture.
4. Le repère actuel valorise les pas futurs restants, sans courbe de terme ni actualisation estimées. Le dénouement réalise exactement ce reliquat signé et libère la marge ; l’échéance naturelle libère la marge sans deuxième règlement. Aucune marge de maintenance ou liquidation automatique dans ce modèle.
5. Les devis lisent le dernier état enregistré sans rattraper l’horloge ni écrire. Le Worker authentifié valide de nouveau la cotation à confirmation. Code de référence, campagne et écritures sont persistés ensemble par mise à jour conditionnelle de révision dans SQLite ; un rejeu renvoie le premier reçu. Il peut être utile de mettre la campagne en pause pour conserver le même pas entre devis et confirmation. Registre borné, sans purge silencieuse des reçus.

## Rejouer sans sauvegarde réelle
```sh
python3 scripts/build.py
node scripts/smoke-lot7-forwards.cjs
node scripts/smoke-lot7-diagnostic.cjs
VD_LOT7_FORWARD_LONG=1 node scripts/e2e/lot7-forwards-worker.mjs
CHROMIUM=/chemin/vers/chromium node scripts/e2e/lot7-forwards-browser.cjs
```
Le banc crée des campagnes et comptes synthétiques. Il compare, à exposition identique, un achat d’électricité de 8 MW et un achat de gaz de 12 MW PCI pendant 12 jours contre une référence sans contrats, et teste séparément la vente électrique et le dénouement anticipé. Les flux sont rapprochés indépendamment des reçus du moteur.
