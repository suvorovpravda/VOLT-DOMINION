# Lot 7 · Chantier 3 — filières H₂ et nucléaire civil

## Parcours
- **Administration → Dossiers énergétiques** : devis des cinq paliers, dépôt, permis, lancement, raccordement et aide à la mise en service. Secteur détenu et raccordé ; pour le nucléaire hors siège, haute tension/HVDC exigée. La banque peut financer une tranche d’un projet nucléaire, dans le plafond d’endettement existant et sous condition de couverture des mensualités. Les fonds vont directement au chantier, pas en trésorerie libre.
- **Conduite → Hydrogène** : électrolyse 50 MW, rendement 68 % sur PCI ; cavité saline modélisée à 15 000 MWh PCI (450 t), débit 65 MWh PCI/h, perte 0,015 %/jour. Reconversion jusqu’à 30 MW à 48 %. Réserve minimale, secours et plafonds prix sont réglables. La provenance renouvelable est certifiée en jeu uniquement sur un surplus attribuable sans import, thermique ni décharge. Un prix bas ne certifie pas une origine verte.
- **Conduite → Production & stockage** : nucléaire civil fictif, 180 MW / 950 M€ / 840 j pour le SMR, 680 MW / 4,35 Md€ / 1 825 j pour la tranche. Ces chiffres sont des hypothèses de jeu, pas des spécifications industrielles. Crédit-cycle abstrait prépayé, modulation graduelle, limites chaleur/eau, rechargement et maintenance avec départ et reprise visibles dans Agenda. La sécurité et les arrêts programmés priment toujours sur le suivi de consigne.
- **Banque → Synthèse** : le stock de la cavité (vert ou non) s’ajoute à la ligne H₂ sans créer un doublon ; travaux avant service, ouvrages en service à leur VNC. Le noyau du moteur de production ne compte aucun MWh qui n’a pas été attribué à une source.

## Hypothèses et limites
- Modèle de jeu, sans prescriptions d’exploitation, dimensionnement, géologie réelle ni données de conception de réacteurs. Crédits-cycle en MWh d’électricité simulée. Autorisations et aides fictives conditionnées à la situation du projet.
- Secours H₂ intégré au dispatch avant mobilisation thermique en préséance locale ; service demandé d’abord. L’export direct de reconversion au prix cible est modélisé au siège uniquement ; les autres secteurs reconvertissent pour une demande physique accessible. Aucune charge et décharge simultanées par cavité, calcul en MWh PCI puis en tonnes.
- Devis strictement en lecture seule. Confirmation liée au contenu et au pas côté Worker. Reçu durable et mouvement atomique dans la sauvegarde. Mettre en pause facilite la confirmation au même pas.
- Le banc distingue le passage des jalons longs, déclenchés à leurs frontières sur un scénario synthétique, du rejeu continu des pas d’exploitation.

## Reproduire
```sh
python3 scripts/build.py
node scripts/smoke-lot7-hydrogen.cjs
node scripts/smoke-lot7-nuclear.cjs
node scripts/smoke-lot7-infra-finance.cjs
VD_LOT7_INFRA_LONG=1 node scripts/e2e/lot7-infrastructure-worker.mjs
CHROMIUM=/chemin/vers/chromium node scripts/e2e/lot7-infrastructure-browser.cjs
```
