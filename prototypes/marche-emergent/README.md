# Prototype « marché émergent » — prix XCH par agents

> **Prototype jetable, zéro risque.** Tout est en mémoire et déterministe (graine fixe).
> Aucune campagne, aucune sauvegarde, aucun module moteur n'est touché.

## La question

Le prix XCH actuel (`engine/xch-market.js`) est une **formule exogène** (onde triangulaire
lente + rapide) : il ignore tout ce qui se passe dans la partie. Un choc d'offre — vague de
hashrate, surproduction — ne se reflète jamais dans le prix.

Ce prototype compare deux façons de faire bouger le prix sur 10 jours de jeu (2880 ticks) :

- **A. Formules (actuel)** — copie fidèle de `xchReferencePriceCents()`.
- **B. Émergents (prototype)** — 16 agents (mineurs, acheteurs, spéculateurs) avec
  valorisations dérivantes ; le prix bouge du déséquilibre offre/demande, mise à jour
  progressive. Inspiration : *Emergent Economies for Role Playing Games* (Doran & Parberry),
  BazaarBot.

## Lancer

```powershell
node prototypes/marche-emergent/proto-prix-emergents.mjs
```

Sortie : métriques console + `courbes-prix.svg` (même dossier).

## Résultats (graine 20261216)

Choc « hashrate » au jour 5 : surproduction des mineurs (vente ×3, valorisation effective
−3 %) pendant un jour entier.

| | Formules (actuel) | Émergents (prototype) |
|---|---|---|
| Réaction au choc | **+1,5 %** — aucune réaction | **−2,2 %**, creux 3419 c, récupération en 134 ticks |
| Volatilité par tick | 0,8 | 0,3 (pas d'oscillation parasite) |
| Écart-type | 73 | 26 |
| Corrélation des deux courbes | 0,14 ≈ 0 | le prix émergent ne suit pas la formule |

Le marché à agents **encaisse le choc, creuse, puis récupère** — avant même la fin du choc.
La formule, elle, reste sourde à l'événement.

## Verdict

Le concept tient. Ce qu'on pourrait prendre dans VD :

- la formule actuelle devient la **fondamentale lente** ; les agents ajoutent par-dessus la
  volatilité et la **réaction aux événements** (chocs d'offre/demande lisibles pour le joueur) ;
- les chocs de hashrate deviennent des **événements de jeu** avec un prix qui répond.

Ce qu'on ne prend pas :

- l'agent-based complet façon BazaarBot (trop lourd pour un poste de décision) ;
- toute source de prix non déterministe — la graine de campagne doit rester la source unique
  (recette CI et reproductibilité préservées).

## Suites possibles

1. **Intégrer sur une copie** : couche émergente par-dessus la formule, testée en aperçu,
   zéro risque prod. (Recommandé.)
2. **Laisser en réserve** : la formule actuelle reste valide pour la CI et la recette ;
   ce prototype rejoint la feuille de route comme candidate.