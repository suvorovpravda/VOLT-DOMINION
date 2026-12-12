# Volt Dominion · Lot 5 · Chantier 2 — Choc énergétique 2022
Branche locale `lot5/concurrence-crises-ux`, construite après `11d48cd`. Campagnes entièrement synthétiques, bases SQLite jetables. Aucun accès à la sauvegarde privée, aucun push et aucun déploiement.

## Jouer le scénario
Dans **Conduite → Synoptique réseau**, choisir **Modéré**, **Étalon 2022** ou **Sévère**, puis confirmer. La montée, le pic et le reflux sont comprimés en 28 jours simulés. Le comparateur est aussi accessible dans **Minage** ; les prix et la courbe se retrouvent dans **Marchés → Énergie** ; le tiroir **Alertes** indique la phase. La perturbation de l’interconnexion de gros ne change pas la capacité nominale des câbles locaux.

Le Worker recalcule chaque arbitrage au même tick que la référence, avec la même règle de dispatch et le même grand livre. Les trois leviers sont la veille du minage local (Chia inclus), la substitution locale (batterie, dépôt raffiné relié à une centrale ou groupe relié par câble privé), et le maintien du marché avec la couverture éventuelle. Les variantes sont indépendantes : ne pas additionner leurs résultats. La couverture du marché est distincte des contrats de puissance des fermes : ces derniers donnent un droit plafonné d’importer, sans garantir un prix. Il n’y a aucune signature de contrat implicite.

Une consigne s’applique pendant une heure simulée après confirmation. Son reçu est durable et son rejeu ne réexécute pas la consigne. Un relevé périmé ou dont les conditions ont changé doit être revu. Les consignes ne peuvent réduire la desserte publique, secteur et priorité par secteur ; elles sont suspendues pour un pas si nécessaire. La veille ne coupe pas les lots hébergés à l’étranger. Une batterie garde sa réserve de sécurité ; les stocks bruts de l’amont ne sont jamais utilisables directement comme combustibles.

La **marge horaire** extrapole cinq minutes, au même état de campagne. Elle sépare la caisse, la valeur estimée de la production crypto et le coût de remplacement des stocks consommés. Le coût du stock batterie est valorisé au tarif d’import du relevé après pertes de décharge. Les ventes futures de crypto, le gain éventuel d’une commande de plotting client et le prix futur de recharge ne sont pas garantis ni intégrés.

## Calibration
- [RTE · Prix de marché 2022](https://analysesetdonnees.rte-france.com/bilan-electrique-prix) et [rapport complet, chapitre Prix](https://assets.rte-france.com/analyse-et-donnees/2023-09/Bilan%20%C3%A9lectrique%202022%20rapport%20V4%20%281%29.pdf#page=48) : le spot électrique français a avoisiné **500 €/MWh en moyenne en août**. [RTE · annonce du bilan](https://www.rte-france.com/actualites/bilan-electrique-2022) : **612 €/MWh** en moyenne sur la semaine du 22 août.
- [ACER/CEER · Gaz européen en 2022–2023](https://www.acer.europa.eu/sites/default/files/documents/Publications/ACER_MMR_2023_Gas_market_trends_price_drivers.pdf#page=30) : le TTF day-ahead a dépassé **300 €/MWh** le 26 août. Les séries TTF et gaz France ne mesurent pas nécessairement le même produit au même pas.
- **Hypothèses de jeu et non données observées** : au pic de l’étalon, +180 €/MWh thermique à la cotation gaz, rendu au marginal électrique avec le rendement gaz du jeu (41 %). Le prix spot siège prend 82 % de ce surcoût marginal, avant arrondi, et la capacité commerciale disponible baisse de 24 %. Les indices locaux répercutent le choc et gardent leur composante concurrentielle. Pas de reconstitution historique heure par heure, de modèle des réseaux européens, ni de prévision réelle.

## Relevé Worker à l’heure du pic
Gaz **42,48 → 221,17 €/MWh thermique** ; marginal gaz **147,73 → 583,56 €/MWh électrique** ; spot siège **146,60 → 504,00 €/MWh**, dont **+357,40 €/MWh** dus au choc. Capacité de gros **160 → 121,88 MW** sur le même relevé. La comparaison horaire suivante garde **43,042 MW** de desserte avant et après les trois choix :

| Variante | Effet mesuré | Écart de marge estimée |
|---|---|---:|
| Veille Chia | **180 → 0 W** et aucune nouvelle production XCH pendant le pas arrêté | **+0,04 €/h** |
| Batterie | **5,781 MW** de décharge ; **9 → 8,49219 MWh** en cinq minutes | **−161,36 €/h** ; la caisse seule s’améliore de **2 982,99 €/h**, avant valorisation du stock |
| Dépôt fioul | **100 → 96,38803 barils** en cinq minutes, stock aval réel | **+10 843,01 €/h** |
| Marché, dans une variante où il est coupé | **0 → 43,042 MW** desservis ; **4 MW** couverts à **84 €/MWh** | **336 €/h** couverts, **20 145,98 €/h** au comptant |
| Câble privé, dans une variante en déficit | **181,363 W** injectés, **180 W** reçus par Chia ; déficit public **41,14350 MW** inchangé ; **0,000102985 XCH** produits au pas | Bilan câble et débit gaz vérifiés, pas de promesse de rentabilité |

La première photographie du pic vient d’un banc API positionné juste avant le sommet du scénario, puis avançant au tick réel. Elle est distincte du déroulé continu de 31 jours à partir du démarrage naturel.

## Reproduire
```bash
python3 scripts/build.py
node scripts/smoke-energy-crisis.cjs
VD_CRISIS_FIXTURE=/tmp/volt-crise-fixture.json node scripts/e2e/energy-crisis-worker.mjs
VD_COPY=/tmp/volt-crise-fixture.json VD_CRISIS_UI=1 CHROMIUM=/chemin/chromium \
  node scripts/recette-joueur-v182.cjs
```

Le périmètre Agenda et Synthèse multi-banques attend un arbitrage séparé.

## Feuille de recette
- Build `8a2915b3b6ba5fc1` : **41/41 scripts d’acceptation réussis** (les 39 du lot précédent, plus moteur crise et intégration Worker).
- **8 928 ticks consécutifs** sur une campagne jetable, dont **8 064 sous choc**. Pic gaz **220,30 €/MWh thermique**, pic spot **583,20 €/MWh**. Capacité d’import saturée à **7 812 ticks** contre **6 966** sans choc à état identique, soit **846 ticks supplémentaires**. Bilans sectoriels, flux et plafonds vérifiés à chaque pas actif. Prime retirée à la fin.
- Chromium : mêmes données de crise en Conduite, Minage et Marchés. Cinq relevés du Worker alimentent la courbe. L’ouverture de la confirmation n’exécute rien ; reçu de veille obtenu après clic explicite. **Aucune erreur console**. À 780 px de fenêtre : largeur défilante du tiroir **369 px**, exactement sa largeur intérieure ; pas de débordement horizontal de page.
- Fichiers principaux : `engine/energy-crisis.js` (règles pures), `engine/grid.js` (cotation, capacité, projections et application au tick), `worker/service.js` (lecture et reçus durables), `web/ui/energy-crisis.js` (comparateur, courbe, commandes), `web/ui/desktop-pilot.css` (affichage et tiroir), `scripts/smoke-energy-crisis.cjs`, `scripts/e2e/energy-crisis-worker.mjs` et `scripts/recette-joueur-v182.cjs` (preuves).
