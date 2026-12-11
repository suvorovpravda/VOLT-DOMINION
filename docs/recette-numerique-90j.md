# Volt Dominion · reprise du planning, décembre 2026

## Vérifié en V95
Archives et appels à projets, arrivages minage avec usure, réglages ASIC par groupe, parc GPU et contrats clients. La dernière campagne de recette emploie le moteur complet, sans accéder à une sauvegarde joueur. Les temps J30/J60/J90 sont des jours simulés, pas des dates de livraison.

## Six scénarios à Aix (solo, facile)
Même calendrier et même graine. Une baie Lumen Studio 24 de 16 GPU, une tentative par jour quand le contrat et le bail le permettent, ou un jour sur trois. Par comparaison appariée, le témoin GPU à import renforcé ne change que la capacité d’échange à 100 MW, sans refacturer l’investissement réseau. Côté ASIC, 50 Foudre F234 Pro en hébergement DataHall Premium, vente automatique ; achat ou loyer prépayé 45 jours renouvelé. Rapprochement du relevé et de la caisse moteur à chaque jalon. Achat, loyer et pénalités sont comptés intégralement ; fiscalité, dette additionnelle, frais fixes du groupe et investissement réseau ne le sont pas. La revente éventuelle n’est pas encaissée dans ces résultats.

| Cas | J30, k€ | J60, k€ | J90, k€ | Livraisons GPU à J90 |
|---|---:|---:|---:|---|
| GPU loué, quotidien, réseau initial | −12,295 | −25,015 | −37,342 | 2 réglées, 42 en retard |
| GPU loué, un jour sur trois, réseau initial | −12,237 | −24,285 | −35,740 | 1 réglée, 27 en retard |
| GPU acheté, quotidien, réseau initial | −95,371 | −97,483 | −99,218 | 2 réglées, 43 en retard |
| GPU loué, quotidien, capacité à 100 MW | +1,742 | +2,966 | +4,156 | 85 réglées, 0 en retard, 1 en cours |
| ASIC acheté | −275,422 | −266,822 | −260,975 | — |
| ASIC loué | −94,141 | −189,408 | −183,253 | — |

**Diagnostic GPU.** La difficulté d’exécution vient principalement de l’électricité disponible dans ce cas. Au réseau initial : 1 862 relevés horaires sur 2 160 avec demande prioritaire non couverte et 110 autres avec puissance insuffisante. Élargir la capacité dans le témoin élimine le déficit de fourniture, mais ne prouve pas que l’investissement pour l’élargir serait rentable. Le contrat se signe aujourd’hui sans ce signal de continuité : cette vérification doit précéder les changements de prix du marché.

**Diagnostic ASIC.** Les deux lots sont bénéficiaires en exploitation directe sur la fenêtre (achat : +24,025 k€, location : +24,747 k€), mais ne couvrent pas leur mise. À J90, la cote de revente théorique de l’achat est de 101 k€, isolée du réalisé. Ne pas annoncer toute la dépense d’achat comme une charge perdue.

## Ordre du prochain travail
1. **GPU :** afficher au moment de signer la puissance requise, la capacité disponible, les coupures récentes, le délai et la pénalité. Comparer un réseau saturé à un réseau disponible ; ne pas promettre qu’une photo instantanée garantit la livraison.
2. **ASIC :** confronter le simulateur de devis au compte réellement observé, dont rendement après loyer/achat et revente hors caisse. Comparer les horizons et coûts d’hébergement avant de changer le barème.
3. **Recette web :** rejouer ces deux parcours côté navigateur, vérifier la reprise après coupure avec horloge active et compléter la recette des petits écrans. PvP et Steam restent après la stabilité du solo.

Reproduction : `node scripts/audit-numerique-90j.cjs <scénario>`. Valeurs : `gpu-daily-lease`, `gpu-third-lease`, `gpu-daily-buy`, `gpu-daily-lease-headroom`, `asic-buy`, `asic-lease`.

Le scénario de comparaison accepte délibérément le risque électrique quand il se présente, pour mesurer l’exécution et non la prudence du joueur. La validation de la nouvelle protection côté serveur est couverte par `scripts/smoke-gpu-continuity.cjs`.
