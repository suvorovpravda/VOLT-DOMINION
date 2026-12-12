# Lot 4 · Chantier 1 | Chia multi-sites et marché XCH
Base : V183, commit GitHub `70c5fa1`. Branche locale : `lot4/gameplay-xch-offshore`.
**Candidat pour arbitrage. Aucune publication ni modification de la campagne originale. Les chantiers offshore et liaisons dédiées n’ont pas été commencés.**

## Ce qui est jouable
- **Minage → Farming Chia** : lecture par site et par ferme des watts fournis et importés, kWh du pas et cumulés, plots actifs/terminés, file locale ou client, production estimée et XCH versés/en attente. L’achat de kits à deux sites distincts a été confirmé par devis puis commande dans le Worker.
- **Marchés → Marché XCH**, également accessible depuis une ferme : cours horaire fictif, historique, carnet à six niveaux acheteurs/vendeurs. La profondeur acheteuse est partagée par toutes les fermes et renouvelée à chaque heure simulée. Le portefeuille valorise les XCH au cours du jeu et estime séparément le net réellement couvert par ce carnet commun. Les offres vendeuses sont indicatives ; le périmètre exécutable est la vente des XCH produits par les fermes du groupe. Un ordre mal couvert est refusé intégralement, pas exécuté au-delà du cours limite.
- **Vente directe** : sélection de la ferme, quantité, prix limite facultatif, devis brut/frais/net, confirmation verrouillée et reçu persistant. À la reprise après coupure, la même référence renvoie le même reçu et ne peut pas débiter deux fois les XCH ni créditer deux fois les euros.
- **Vente programmée** : plafond en XCH et cours limite par ferme, un essai à chaque clôture du pool. Seul le solde versé peut être vendu. La consigne ne débite ni ne crédite rien ; une vente réussie génère un reçu et une écriture bancaire. Une limite non atteinte est affichée comme non exécutée. Désactiver revient à conserver les XCH.
- **Seuil électrique** : prix maximum estimé en €/MWh au-dessus duquel l’électricité coûte plus cher que la valeur nette attendue des XCH, pour les plots déjà terminés et une exploitation continue. Frais du pool et de vente inclus ; matériel, loyer, abonnement, autres charges et prestations client exclus. Ce seuil n’est ni une garantie d’exécution ni la rentabilité complète de la ferme.

## Preuves chiffrées
| Banc | Résultat |
|---|---|
| Moteur réel, campagne jetable, trois fermes à Aix et à Étang de Berre | **352 W** répartis entre les sites. **1,056 kWh** en 36 pas de cinq minutes. La projection et l’énergie comptée par le moteur coïncident à chaque pas ; coût importé attribué une fois. Après coupure : **0 kWh**, aucune progression de la file, aucun nouveau XCH en 24 pas. |
| Seuil électrique, scénario témoin | **4,527246 €/MWh** à 43,21 €/XCH pour la ferme instrumentée, après frais simulés. Il dépend des plots, du tarif et du cours de chaque relevé. |
| Carnet pur | Six niveaux, prix déterministe ; 180 cas de conservation du volume. À J587, 0,09921999 XCH sur deux niveaux : **3,38 € bruts, 0,04 € de frais, 3,34 € nets**. |
| Worker + SQLite jetable | Deux commandes de ferme réellement confirmées sur les sites 0 et 1. 0,10 XCH vendu pour **3,23 € nets**, même référence rejouée sans second mouvement. Devis périmé refusé après consommation du carnet ; solde en attente refusé. À la clôture, ferme nº 2 : **0,20 XCH pour 6,49 €**, une seule ligne bancaire ; l’autre ferme ne vend pas au cours limite de 100 €/XCH. |
| Chromium 1440 × 900, copie authentique J587 · 19:10 | **2 fermes à Aix, 4 à Berre**. À ce relevé, **0 W** sur les six à cause de la priorité clients ; on n’a pas simulé un redémarrage de l’original. Depuis la fiche de la ferme nº 1 : **0,06 XCH pour 2,01 € nets** en deux niveaux, puis coupure après validation Worker. Rechargement et contrôle de la même référence : **0 € et 0 XCH** de mouvement supplémentaire. Consigne de la ferme nº 2 : **0,03 XCH** à partir de **25 €/XCH**. Source de copie inchangée, SQLite intègre. |

## Contrats techniques
- `engine/xch-market.js` : module pur. Quantités dans `xchAtoms` (1 XCH = 100 000 000), tarifs et règlements en `priceCents` / `amountCents`, carnet déterministe. Rien n’est écrit par la cotation.
- `engine/xch-campaign.js` : raccordement à la campagne. Historique d’affichage borné ; les références directes persistent dans le registre d’ordres existant. Une clôture programmée mémorise son dernier passage par ferme, même si elle ne trouve pas d’exécution. Pas de deuxième moteur.
- `engine/chia-report.js` : valeurs calculées à partir du dispatch du moteur (`powerMW` et `energyMWh` convertis pour l’écran en W/kWh) et du cours de la même simulation.
- `worker/service.js` : les ventes, le mouvement de caisse et le reçu sont enregistrés dans le même état, par mise à jour conditionnée à la révision. Aucune migration de base nécessaire.
- `ui/modules/markets.xchmarket.json` : route enregistrée dans les fenêtres OS. Les liens historiques de Chia restent valides.

## Rejouer
`python3 scripts/build.py`, puis `node scripts/smoke-xch-market.cjs`, `node scripts/smoke-chia-site-report.cjs` et `node scripts/e2e/xch-market-api.mjs`.
Chromium : passer un export **autorisé** local à `VD_COPY`, un répertoire à `VD_OUT`, et `VD_XCH_LOT4=1` à `node scripts/recette-joueur-v182.cjs`. Le script isole une copie SQLite et bloque les origines externes. Aucun export n’est inclus dans le dépôt ou les livrables.

**Décision suivante :** arbitrer le chantier 1 avant de lancer les concessions offshore. Aucun déploiement dans ce lot.

Build candidat vérifié : `1f994c7d3e9193b6`. Suite ciblée : **26/26 scripts au vert**, plus le parcours Chromium bout en bout sur la copie authentique.
