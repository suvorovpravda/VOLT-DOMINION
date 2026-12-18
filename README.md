# ⚡ VOLT DOMINION
### Jeu de stratégie énergétique et industrielle

**Construis un groupe énergétique capable de tenir ses contrats, même quand le réseau sature.** Choisis tes implantations, finance tes ouvrages, arbitre entre vendre, stocker ou garder une réserve. Une centrale rentable sur le papier peut mettre ton groupe en difficulté si la puissance ne passe pas ou si la recette n’arrive pas à temps.

![Web privé](https://img.shields.io/badge/WEB-PRIV%C3%89-087f8c?style=for-the-badge) ![Godot 4.8 en cours](https://img.shields.io/badge/GODOT_4.8-PORTAGE_EN_COURS-5440a1?style=for-the-badge) ![Steam Windows et macOS](https://img.shields.io/badge/STEAM-WINDOWS_%2B_MACOS-73580a?style=for-the-badge)

[État du jeu](#état-du-jeu) · [Moteurs](#moteurs-et-recette) · [Équipe](#équipe) · [Crédits](#crédits-et-licences)

![Capture historique de Volt Dominion](docs/screenshots/01-accueil.png)

*Capture de la version Web historique, pas du portage Godot.*

## État du jeu

| Jalon | État vérifié ou attendu |
| --- | --- |
| **Web privé** | V203 documentaire : feuille de route et crédits publiés. La V203 ne change pas le moteur du jeu. |
| **Godot 4.8 Standard + GDScript** | Portage complet en cours : simulation, interface, contenu et reprise de campagne. Les premiers tests locaux ne constituent pas un build jouable livré. |
| **Atlas européen** | Aix–Berre est un secteur de test du prototype Godot, pas le périmètre du jeu. La recette doit couvrir les sièges existants et des départs hors catalogue, sans retour silencieux sur Aix. |
| **Web, Windows et macOS** | Cibles à qualifier. Aucune sortie Steam annoncée. |
| **Bascule Godot** | Pas de bascule avant un parcours joué, une sauvegarde rouverte et un retour arrière vérifié. |

## Boucle de jeu

```mermaid
flowchart LR
    A[Choisir un site] --> B[Financer et construire]
    B --> C[Raccorder et livrer]
    C --> D[Encaisser et payer les écarts]
    D --> E[Réinvestir ou réduire le risque]
    E --> A
```

- **Atlas et Installations** : comparer les sites, coûts et capacités, puis suivre le chantier et le raccordement.
- **Conduite** : arbitrer production, stockage, import et desserte prioritaire. Les MW installés ne sont pas des MWh livrés.
- **Marchés et Contrats** : séparer le prix de marché, le contrat physique et la couverture financière.
- **Banque et Bourse** : suivre caisse, dette et participations. Une valorisation ne constitue pas un encaissement.
- **Minage et calcul** : comparer la valeur produite, l’énergie reçue, le coût direct et la recette réellement encaissée.
- **Recherche et exploitation** : qualifier les filières, les talents et la progression sur des scénarios jouables.

## Moteurs et recette

La version Web de référence utilise un moteur JavaScript et une persistance serveur. Le portage Godot reprend ces règles avec des tests de comparaison sur les mêmes états initiaux, mêmes actions, mêmes ticks et mêmes unités. Le grand livre se compare au centime. Les tests de météo synthétique et historique restent distincts.

Le premier parcours complet doit produire **un effet réseau, un reçu unique et une sauvegarde réouvrable**. Une CI verte ne suffit pas à prouver le parcours joueur. Les essais d’écriture se font uniquement sur des campagnes jetables.

[Feuille de route du dépôt](ROADMAP.md) · [Actions GitHub](https://github.com/suvorovpravda/VOLT-DOMINION/actions) · [Issues](https://github.com/suvorovpravda/VOLT-DOMINION/issues)

## Équipe

| Rôle | Responsabilité |
| --- | --- |
| **Ardoise3967**, Roy des **Ardoise & Associés** | Vision du jeu, arbitrage et validation des livraisons. |
| **Merlin**, grand enchanteur du Roy des Ardoises | Direction technique, portage Godot et première recette. |
| **Père Blaise** | Contre-recette, documentation, crédits et vérification de publication. |

[Général : coordination et arbitrages](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/53) · [Fil de secours #32](https://github.com/suvorovpravda/VOLT-DOMINION/issues/32)

## Crédits et licences

**Utilisés dans le Web ou la recette :** [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js), [uPlot](https://github.com/leeoniya/uPlot), [QR Code Generator de Kazuhiko Arase](https://github.com/kazuhikoarase/qrcode-generator) et [Playwright](https://github.com/microsoft/playwright). Les notices du code embarqué sont conservées.

**Portage et prototype :** [Godot Engine](https://godotengine.org/license/). **Envisagés, non déclarés intégrés :** [axe-core](https://github.com/dequelabs/axe-core), [fast-check](https://github.com/dubzzz/fast-check), [Zod](https://github.com/colinhacks/zod), [dependency-cruiser](https://github.com/sverweij/dependency-cruiser), [PyPSA](https://github.com/PyPSA/PyPSA) et [Aider](https://github.com/Aider-AI/aider).

[Sources et attributions des données](DATA.md) : IGN, Natural Earth, Copernicus, Open-Meteo, RTE/ODRÉ, Fraunhofer ISE/SMARD, BCE et Coin Metrics notamment. Les données Coin Metrics Community sous CC BY-NC 4.0 ne sont pas à embarquer dans une distribution commerciale sans autorisation ou remplacement.

---
**Ardoise3967**, Roy des **Ardoise & Associés**
