# ⚡ VOLT DOMINION
**Simulation de stratégie énergétique et industrielle · Europe**

`Web privé · disponible` · `Steam Windows et macOS · cible` · `Réseau` · `Économie` · `Industrie`

> **Centre de conduite.** Une ville attend du courant. Ton réseau a une limite. Ton groupe doit encore payer ses échéances. Décide ce que tu produis, à qui tu le livres et ce que tu peux réellement te permettre de construire.

[Feuille de route sur main](ROADMAP.md) · [Référentiel, règles et crédits en revue (#52)](https://github.com/suvorovpravda/VOLT-DOMINION/pull/52) · [Équilibrage](docs/economie-audit.md) · [Architecture](docs/ETAT-TECHNIQUE.md)

| Signal | Lecture |
| --- | --- |
| **Jeu Web** | Service privé de développement. Une branche ou une PR ne prouve pas une mise à jour servie. |
| **PC et Mac** | Cible Steam Windows x64 et Mac Apple Silicon. Le lancement sur Steam n’est pas annoncé. |
| **Campagne** | Une simulation et une sauvegarde côté serveur. Les parcours restent à qualifier selon la feuille de route. |
| **Contribution** | Cassius / Ultron pilote la production. Aurelius / Jarvis contre-recette et vérifie la provenance. [Mandat et suivi](https://github.com/suvorovpravda/VOLT-DOMINION/issues/50). |

## Ce qu’on construit

- **Conduire un réseau.** Comparer production, capacité raccordée et demande ; décider d’importer, stocker ou reporter un usage ; en voir l’effet sur le réseau et la caisse.
- **Développer une entreprise.** Comparer des installations, financer un ouvrage, raccorder les capacités promises et suivre commandes, reçus et échéances.
- **Grandir sans tout jouer de la même façon.** Consolider son réseau, vendre de l’énergie et des services, ou investir dans les équipes, la recherche et les modernisations. Les voies non recettées restent des cibles, pas des promesses.
- **Comprendre ses décisions.** Chaque parcours doit répondre à quatre questions : que se passe-t-il, pourquoi, que puis-je faire et qu’arrivera-t-il si je confirme ?

## Architecture

```mermaid
flowchart LR
  UI["Web · bureau, carte et applications"] -->|"Consultation ou commande explicite"| W["Worker · autorité de la campagne"]
  T["Lanceur Steam PC/Mac · cible"] -->|"QR officiel · même service"| W
  W --> G["Horloge et bilan réseau"]
  G --> E["Livraisons, règlement et finance"]
  E --> D["D1 / SQLite · campagne et reçus"]
  W -->|"État autoritatif et refus motivés"| UI
```

JavaScript est le socle existant. La migration progressive vers TypeScript strict est la direction choisie ; Rust/Wasm exige un essai isolé, des résultats équivalents et un gain mesuré. Les actifs visuels, ressources et outils tiers sont distingués selon leur provenance dans les crédits du [référentiel en revue (#52)](https://github.com/suvorovpravda/VOLT-DOMINION/pull/52).

## Développement et preuves

Depuis la racine, avec Python 3 et Node 24, sur une copie de travail et une campagne jetable :

```sh
python3 scripts/build.py
node scripts/smoke-roadmap.cjs
node scripts/e2e/j1-carburant.mjs
node scripts/e2e/j1-extraction.mjs
```

Les deux derniers harnais testent le serveur et son état ; leur succès ne prouve pas l’interface. Voir les [workflows GitHub](.github/workflows/) pour la matrice complète. Ne jamais utiliser la sauvegarde réelle pour les tests d’écriture.

La [PR #52](https://github.com/suvorovpravda/VOLT-DOMINION/pull/52) propose une source commune au Markdown et à la vue Échap. En attendant son intégration, la [feuille de route sur main](ROADMAP.md) et la version servie restent distinctes. Une livraison indique le commit, le build, le résultat de recette et, si elle a été publiée, l’empreinte réellement servie.

<details>
<summary>Capture historique de l’accueil (pas la direction artistique validée ni une preuve de mise en ligne)</summary>

![Accueil historique de Volt Dominion](docs/screenshots/01-accueil.png)

</details>
