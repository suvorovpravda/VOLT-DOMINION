# Recette des filières : version V177

Les recettes ci-dessous utilisent exclusivement des parties synthétiques et les fichiers du build. Une réussite ne garantit pas toutes les situations possibles. Les correctifs associés sont des candidats, pas une mise en ligne.

| Filière | Ce que les essais prouvent | Défaut ou chantier |
|---|---|---|
| Électricité | Conservation de l’énergie, stockage individuel / automatique, réserve protégée, rapprochement des coûts, raccordement HT livré sans double débit. Reprise du réseau : l’unité relançable ferme un déficit de 8,5 MW sur scénario témoin. | Le chiffre de Conduite n’était pas répété au moment du blocage de minage. Le candidat affiche le même « Déficit après arbitrage », son heure et le lien vers Conduite, sans modifier les priorités. |
| Crypto | Fermes Chia effacées en déficit, reprise du plot, solde libre et jetons en attente séparés ; ventes ORV/XCH sur le Worker, confirmation concurrente créditée une fois. | Ne pas confondre un lot alimenté chez un hébergeur avec une ferme effacée sur le réseau du joueur. |
| Pétrole et fioul | Commande de 350 barils, arrivée à l’échéance, chaîne réelle vers une unité fournissant 28 MW, vente différée de 120 barils. Réception, stocks et encaissement réconciliés. | Reçu dans Dépôts affichait « prévu » une fois l’opération terminée. Le candidat distingue attente, réception, encaissement et preuve indisponible. Pas de filière d’extraction du brut. |
| Matériaux | Acier et cuivre font varier le prix des équipements dans les nouveaux devis. Le budget déjà engagé n’est pas recalculé. | Le cuivre ne modifie pas le tarif des câbles. Lithium et vanadium descriptifs, sans stock ni chaîne d’achat. Aucune filière minerais jouable (extraction, traitement, transport, commercialisation). |

## Tests

Sur la V177, 139 résultats verts sur 204 dans la suite des scripts smoke. Sur le candidat avant le correctif de reçu, 142 sur 207 ; aucun basculement dans les scripts communs. Les 65 échecs sont préexistants ; 56 proviennent d’un ancien assemblage de test omettant un module requis. La cause des neuf autres doit encore être distinguée entre banc, intégration et produit. Les tests d’unicité d’acompte ci-dessus ne couvrent que le rejeu à référence constante.

Rejouer les vérifications du lot après compilation :

    python3 scripts/build.py
    node --test scripts/smoke-chia-grid-visible.cjs scripts/smoke-chia-grid.cjs scripts/smoke-crypto-liquidation-worker.mjs scripts/smoke-fuel-receipt-status.mjs scripts/smoke-mining-power-worker.mjs scripts/smoke-construction-materials.cjs scripts/smoke-server.mjs
