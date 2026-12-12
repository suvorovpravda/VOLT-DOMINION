# Volt Dominion · Lot 4, Chantier 3
Tests exclusivement sur campagnes synthétiques et SQLite jetable. Aucun push, déploiement ni accès à la sauvegarde de production.

## Ligne privée : avant et après
Étang de Berre → ferme Chia du Pays d’Aix. Longueur de jeu 29,898 km, 190 kW de plafond à l’envoi, devis de 215 452,20 €. Un reçu, un débit. Rejeu identique et refus si la même référence est réutilisée avec une autre capacité.

| Indicateur (pas de mise en service) | Sans ligne privée | Avec ligne privée |
|---|---:|---:|
| Déficit public | 34,882475 MW | 34,882475 MW |
| Débit public du secteur | +1,000 MW | +1,000 MW |
| Clients critiques servis | 11,539511 MW | 11,539511 MW |
| Clients domestiques servis | 31,618533 MW | 31,618533 MW |
| Puissance Chia | 0 W | 180 W |

La source envoie 185,933 W : 180 W reçus, 5,933 W perdus. Le réseau public est calculé d’abord ; un câble privé récupère la production qui aurait été écrêtée, ou mobilise la puissance thermique encore disponible avec son combustible. Le calcul des charges publiques est inchangé. Une ferme insuffisamment alimentée n’entame pas son pas de plotting. Une ferme déjà entièrement servie n’est pas branchée une deuxième fois. Les câbles se partagent les budgets de la source, du dépôt et de la cible.

- **288 ticks réels**, 25 comparaisons à état identique, câble présent/absent : aucun recul de la desserte publique. **24 plots, 0,00133553 XCH versés, 0,00205161 en attente, 4,32 kWh, 0 € d’import.**
- **Batterie et hydrogène :** 0,500 MW envoyés / 0,483991 MW reçus par la batterie (+0,038263 MWh stocké après rendement) ; 0,800 MW envoyés / 0,774650 MW reçus par l’électrolyseur (+1,195447 kg en cuve). Les deux plafonds privés sont atteints et respectés, sans changement du déficit public.
- **Groupe autonome source d’un câble :** 0,500 MW envoyés à la batterie, 0,101626 MWh PCI pris dans son dépôt. Le stock déjà acquis n’est pas facturé une seconde fois ; l’entretien et le CO₂ restent comptabilisés.

## Gaz : du bassin au groupe autonome
| Tick | Brut (MWh PCI équiv.) | Gaz traité en sortie, en attente | Dépôt aval | Batterie |
|---:|---:|---:|---:|---:|
| 1110 | 18 | 0 | 0 | 0 |
| 1111 | 20 | 14,4 | 0 | 0 |
| 1112 | 22 | 14,4 | 14,4 | 0 |
| 1113 | 24 | 14,4 | 28,545935 | 0,098821 MWh |

Au tick 1113, 28,8 MWh PCI ont été expédiés cumulés, dont 0,254065 MWh PCI consommés par le groupe (1,25 MW). La réserve globale reste à zéro. Les rejeux de l’investissement de 2,9 M€ et de l’activation ne changent ni caisse ni état. La recette utilise un prix de référence élevé de jeu pour activer l’ancien parcours de stockage du groupe ; ce prix ne fait pas partie de la mécanique nouvelle.

## Rejouer
```bash
python3 scripts/build.py
node scripts/smoke-private-links.cjs
node scripts/smoke-private-sinks.cjs
VD_CABLE_SEED=/tmp/volt-seed.json VD_CABLE_ONLINE=/tmp/volt-online.json node scripts/e2e/private-link-worker.mjs
node scripts/e2e/upstream-gas-worker.mjs
VD_PRIVATE_LINKS=order VD_COPY=/tmp/volt-seed.json CHROMIUM=/chemin/chromium node scripts/recette-joueur-v182.cjs
VD_PRIVATE_LINKS=online VD_COPY=/tmp/volt-online.json CHROMIUM=/chemin/chromium node scripts/recette-joueur-v182.cjs
```

Le tracé Atlas est indicatif et montre les deux ouvrages, pas le parcours cadastral d’un câble. Le prix, la longueur et le débit viennent du Worker ; aucun calcul de métier dans la carte.

## Résultat de validation
- Build `fb6e2cf5`. Suite d’acceptation : **35/35** au vert (trois relances isolées après contention dans l’exécution parallèle). Campagnes de test et intégrité SQLite : OK.
- Inventaire élargi : **174/235** au vert. Les **61 échecs** échouent également sur le parent `b76d5f2` ; ils ne sont pas présentés comme des tests réussis. Le harnais demandant une copie de la campagne réelle n’a pas été lancé ; la mission demande une campagne synthétique. Le journal liste les codes de sortie et les comparaisons.
- Les captures repèrent le devis, les débits de Conduite, la fiche Atlas et le suivi Chia dans des fenêtres Chromium de 1440 × 900.
