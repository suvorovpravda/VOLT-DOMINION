# VOLT DOMINION — variantes du catalogue énergétique

Les noms, budgets, délais, courbes de production, rendements choisis et seuils d’implantation des modèles ci-dessous sont **des paramètres de jeu**, pas des produits à acheter, des normes, des devis ou des études de projet. Les prix de base sont hors logistique et raccordement ; les durées sont des jours simulés. Le matériel des sauvegardes existantes conserve ses caractéristiques. Afficher distinctement le prix de base, la logistique et l’éventuel câble.

| Famille | Modèle | Taille nominale | Base | Chantier | Usage et contrainte |
|---|---|---:|---:|---:|---|
| Batterie | Relais 1H | 2 MW / 2 MWh | 1,05 M€ | 1,25 j | Petites pointes, peu de réserve |
| Batterie | Fulgur 1H | 7,5 MW / 7,5 MWh | 4,70 M€ | 2,5 j | Forte puissance, liaison dimensionnante |
| Batterie | Traverse 2H | 10 MW / 20 MWh | 6,40 M€ | 3 j | Transfert de surplus ou pointe ; réserve intermédiaire |
| Batterie | Quart de Nuit 4H | 8 MW / 32 MWh | 8,50 M€ | 4 j | Plus longue durée ; pertes supérieures et débit inférieur au Traverse |
| Batterie | Estuaire Flux 6H | 8 MW / 48 MWh | 13,75 M€ | 6 j | Batterie à flux, terrain plat, rendement de jeu 76 % |
| Éolien | Alizé R26 | 1 × 2,6 MW | 3,20 M€ | 2,5 j | Petite unité, vent faible peu productif |
| Éolien | Sillage L36 | 2 × 3,6 MW | 8,70 M€ | 4 j | Adapté au vent faible, arrêt précoce par vents forts |
| Éolien | Mistral T58 | 3 × 5,8 MW | 18,90 M€ | 5,5 j | Vent soutenu, travaux et entretien plus lourds |
| Éolien | Lame d’Azur O15 | 1 × 15 MW | 38,50 M€ | 9 j | Éolien en mer, accès côtier et haute tension |
| Solaire | Hélios Toitures | 1,2 MW AC | 1,25 M€ | 1,5 j | Site urbanisé, puissance de pointe modeste |
| Solaire | Ombre Claire | 3 MW AC | 3,90 M€ | 2,5 j | Ombrières, structure plus chère au MW |
| Solaire | Horizon Suiveur | 12 MW AC | 11,50 M€ | 4 j | Suivi mono-axe ; terrain plat et entretien mécanique |
| Solaire | Soleil de Sillon | 6,4 MW AC | 7,20 M€ | 3,5 j | Rangées espacées ; secteur rural ; pas de recettes agricoles |

Les suffixes de batterie 1H/2H/4H/6H désignent le rapport nominal MWh/MW, avant pertes et limites de ligne. Le débit instantané dépend des MW à charger ou décharger, des MWh présents et de la liaison. Les coefficients de transport sont relatifs au barème existant ; ils ne constituent pas une estimation de CAPEX réel.

## Repères techniques réels, et rien de plus

- [Vestas V150-4.2 MW](https://www.vestas.com/en/energy-solutions/onshore-wind-turbines/4-mw-platform/V150-4-2-MW) : exemple terrestre de la classe 4,2 MW ; le constructeur indique démarrage à 3 m/s, arrêt à 22,5 m/s et reprise à 20 m/s. Les nouvelles courbes fictives du jeu ne reproduisent pas celles du constructeur.
- [Vestas V236-15 MW](https://www.vestas.com/en/energy-solutions/offshore-wind-turbines/V236-15MW) : ancre pour la puissance de 15 MW d’une machine en mer. Aucun taux de charge ni rendement réel n’est appliqué automatiquement à la variante.
- [Sungrow PowerTitan 2.0](https://www.sungrowpower.com/en/products/utility-energy-storage-system/powertitan2) : exemple constructeur d’un module annoncé à 2,5 MW / 5 MWh ; documentation de variantes de puissance à 2 h et 4 h. Ces valeurs illustrent que puissance et énergie sont indépendantes. Les rendements aller-retour du catalogue sont des hypothèses.
- [PVWatts, manuel NREL](https://www.nrel.gov/docs/fy14osti/62641.pdf) : distinction entre surfaces fixes et suivi mono-axe. Le modèle du jeu n’exécute pas PVWatts.
- [ADEME, caractériser l’agrivoltaïsme](https://librairie.ademe.fr/energies/4992-caracteriser-les-projets-photovoltaiques-sur-terrains-agricoles-et-l-agrivoltaisme.html) : associe photovoltaïque et activité agricole en recherchant une synergie. Le jeu représente une contrainte d’implantation et de densité, pas une qualification juridique ni une exploitation agricole complète.

- [US Department of Energy : démonstrateur de batterie à flux](https://www.energy.gov/oe/articles/arra-sgdp-city-painesville-ohio-vanadium-redox-battery-demonstration-program) : exemple concret de stockage de 6 à 8 h ; Estuaire est un matériel fictif.
