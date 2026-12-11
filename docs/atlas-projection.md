# Atlas : interaction et futur fond de carte

La carte et la simulation restent séparées. Un point cliqué est projeté avec la caméra de l’Atlas, rattaché au polygone Natural Earth existant, puis à un pôle jouable du même pays. Un clic ne crée pas de parcelle ni de droit et ne valide pas de contrat. Les coûts d’implantation, l’accès au crédit et les limites d’OPA viennent du moteur de campagne. Un pays sans pôle ne reçoit pas les autorisations d’un pays voisin.

Références ouvertes étudiées :
- Natural Earth, données vectorielles et limites : https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/
- MapLibre, séparation entre événements cartographiques et fiches : https://maplibre.org/maplibre-gl-js/docs/examples/show-polygon-information-on-click/
- MapLibre, rendu d’altitude raster DEM : https://maplibre.org/maplibre-gl-js/docs/examples/3d-terrain/
- Mapterhorn, tuiles d’altitude distribuées en PMTiles : https://github.com/mapterhorn/mapterhorn/blob/main/distribution/README.md

Décision : conserver le SVG et les repères en place pour livrer les décisions jouables sans migration. Pour un fond de relief détaillé, tester MapLibre + un extrait européen de tuiles d’altitude en lecture seule. Vérifier licence et attribution de chaque jeu de données, poids réseau, fluidité à 1080p/1440p, clavier/souris, conservation du calque rival et des commandes locales. Ne pas dépendre du serveur de démonstration pour la production.
