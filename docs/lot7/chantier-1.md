# Lot 7 · Chantier 1 — analyse d’exploitation et calibrage spot

## Points d’entrée
- **Conduite → Synoptique réseau → Ouvrir le diagnostic**.
- **Banque → Synthèse → Ouvrir le diagnostic**.
- **Conduite → Production & stockage → Simuler et calibrer le plafond**.

## Contrat de vérification
- Le diagnostic lit le dernier pas enregistré et les fenêtres glissantes de 12 et 288 pas **effectivement observés**. La première heure ou journée peut être partielle après une migration. Les données qui n’existent pas ne sont pas reconstituées. Le Worker ne fait ni rattrapage d’horloge, ni écriture de campagne pour le relevé ou la simulation.
- Les lignes de caisse sont en centimes. Les coûts de recharge et du minage local sont ventilés à part dans l'achat spot. Les coûts thermiques sont présentés bruts et rapprochés des corrections stocks et CO₂. Les mouvements entre les pas, remboursements de capital et arrondis sont exposés séparément. Les marges indicatives des lots miniers ne sont pas des encaissements ; la revente de la recharge est un repère au cours affiché et non une vente fictive.
- La simulation compare jusqu’à quatre plafonds pendant une heure simulée sur clones, à profil de préséance identique. Chaque scénario utilise le même moteur et compare chaque secteur et priorité à chaque pas. La caisse affichée tient compte des écritures ponctuelles réellement produites par le moteur sur la copie. Les gains à égalité favorisent la consigne la moins restrictive. Un plafond qui dégrade le public ne peut pas être appliqué depuis l’assistant. Il ne s’agit pas d’une garantie au-delà de l’heure simulée.
- Le bouton d’application recalcule la variante sur le Worker authentifié et contrôle la révision, le pas et la campagne. La consigne et son reçu sont atomiques ; la même référence renvoie le premier reçu, sans restaurer un plafond déjà remplacé. Aucun nouveau schéma SQLite.

## Reproduction synthétique
```sh
python3 scripts/build.py
node scripts/smoke-roadmap.cjs
node scripts/smoke-lot7-diagnostic.cjs
node scripts/smoke-lot7-spot-simulator.cjs
VD_LOT7_LONG=1 node scripts/smoke-lot7-stress.cjs
node scripts/e2e/lot7-diagnostic-worker.mjs
CHROMIUM=/chemin/vers/chromium node scripts/e2e/lot7-diagnostic-browser.cjs
```

Le banc apparié démarre à 40 M€, avec une batterie Estuaire 10H chargée à 36 MWh et un ouvrage nucléaire déjà programmé au pas 252 dans **les deux** trajectoires. De 240 à 252, seule la consigne change : à 66,30 €/MWh, 18 MWh de recharge importée coûtent 1 194,30 €. Caisse de l’heure : −38,15 € sans plafond, +1 156,15 € sous plafond, soit +1 194,30 € exactement. Sur 4 096 ticks, les deux trajectoires profitent du même ouvrage : l’écart final, pas toute la hausse de caisse, mesure le bénéfice de la consigne.
