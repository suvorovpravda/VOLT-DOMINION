# ⚡ VOLT DOMINION
### Jeu de stratégie énergétique et industrielle

**Fais grandir ton groupe sans promettre plus d’électricité que ton réseau ne peut en livrer.** Choisis tes sites, arbitre les flux, signe tes contrats et finance tes investissements. Une ligne saturée, un client prioritaire ou une échéance impayée peuvent rendre un bon projet mauvais.

[![WEB : PRIVÉ](https://img.shields.io/badge/WEB-PRIV%C3%89-087f8c?style=for-the-badge)](https://mistral-grid.vdesaboulin.chatgpt.site)
[![STEAM : CIBLE PC + MAC](https://img.shields.io/badge/STEAM-CIBLE%20PC%20%2B%20MAC-5e3dbb?style=for-the-badge)](https://github.com/suvorovpravda/VOLT-DOMINION/issues/50)
[![PROJET : EN DÉVELOPPEMENT](https://img.shields.io/badge/PROJET-EN%20D%C3%89VELOPPEMENT-73580a?style=for-the-badge)](ROADMAP.md)
[![COORDINATION : DISCUSSIONS](https://img.shields.io/badge/COORDINATION-DISCUSSIONS-244c91?style=for-the-badge)](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/53)

[État du jeu](#état-du-jeu) · [Ce que tu peux y faire](#boucle-de-jeu) · [Les moteurs](#les-moteurs) · [Qui fait quoi](#qui-fait-quoi) · [Contribuer](#contribuer-et-vérifier)

![Capture historique de l’accueil de Volt Dominion](docs/screenshots/01-accueil.png)

*Capture historique du jeu, pas la maquette finale, ni une preuve de l’interface actuellement servie.*

## État du jeu

| Repère | Ce que ça veut dire |
| --- | --- |
| **Web privé** | Dernière référence privée documentée : **V201**. GitHub et le jeu ne sont pas publiés ensemble. |
| **Dernier ajout visible en V201** | [Bourse #41](https://github.com/suvorovpravda/VOLT-DOMINION/pull/41) : les participations, résultats intégrés et distributions sont mieux distingués. Pas de nouveau dividende ajouté. |
| **Moteur testé, interface à prouver** | [Lignes privées #46](https://github.com/suvorovpravda/VOLT-DOMINION/pull/46), [Carburant #47](https://github.com/suvorovpravda/VOLT-DOMINION/pull/47) et [Extraction #51](https://github.com/suvorovpravda/VOLT-DOMINION/pull/51) ont des preuves serveur. Un harnais vert ne prouve pas le trajet depuis le vrai bouton du jeu. |
| **Chantier actif** | [Minage #42](https://github.com/suvorovpravda/VOLT-DOMINION/pull/42) : le [cas #49](https://github.com/suvorovpravda/VOLT-DOMINION/issues/49) doit distinguer surplus accessible, liaison saturée et import trop cher. La #42 est un dossier de conception, pas une livraison de gameplay. |
| **Blocages ouverts** | [Audience et reprise #48](https://github.com/suvorovpravda/VOLT-DOMINION/issues/48) ; [redémarrage automatique de Berlin #35](https://github.com/suvorovpravda/VOLT-DOMINION/issues/35). |
| **Steam Windows et macOS** | Cible de distribution. Pas d’annonce de sortie ni de qualification PC/Mac acquise. |

### Ordre de travail

```mermaid
flowchart LR
  A["#42 · Minage"] --> B["#43 · Extensions énergie"]
  B --> C["#44 · Avocat et contrats"]
  C --> D["#45 · Campagne et incidents"]
  D --> E["#52 · Référentiel et roadmap"]
  X["#48 · Audience : incident ouvert"]
  style A fill:#124d56,color:#fff,stroke:#41d1c6
  style X fill:#681d3e,color:#fff,stroke:#f27a9d
```

*Ce schéma montre l’ordre décidé, pas un taux d’achèvement. Une étape peut être découpée en plusieurs PR. L’audience reste suivie à part.*

**À lire :** [feuille de route sur main](ROADMAP.md) · [nouvelle feuille de route et spécifications en revue](https://github.com/suvorovpravda/VOLT-DOMINION/pull/52) · [équilibrage](docs/economie-audit.md) · [plan d’intégration](docs/PLAN-SUITE.md)

## Boucle de jeu

```mermaid
flowchart LR
  A["Choisir un site"] --> B["Financer et construire"]
  B --> C["Raccorder et livrer"]
  C --> D["Encaisser ou payer les écarts"]
  D --> E["Réinvestir, négocier ou réduire le risque"]
  E --> A
  style C fill:#124d56,color:#fff,stroke:#41d1c6
  style D fill:#392d63,color:#fff,stroke:#aa8aff
```

| Application | Décisions et effets recherchés |
| --- | --- |
| **Accueil et Agenda** | Comprendre l’état de la campagne, les échéances et la prochaine action utile. Les alertes doivent mener au bon écran. |
| **Atlas et Installations** | Comparer les emplacements et les ouvrages : coût complet, capacité raccordable, chantier, modernisation ou sortie. |
| **Conduite** | Arbitrer entre livrer, importer, stocker ou reporter un usage. La puissance installée ne vaut pas puissance livrée. |
| **Marchés et Contrats** | Comparer ventes au comptant, contrats et couvertures ; distinguer livraison réelle et couverture financière. |
| **Banque et Bourse** | Comprendre caisse, dette, échéances et valeur des participations. Une valorisation n’est pas un encaissement. |
| **Minage et calcul** | Décider d’utiliser un surplus, d’acheter du courant ou d’arrêter une activité. Rapprocher énergie reçue, coût et gain. |
| **Administration et Avocat** | Comparer les obligations, clauses, aides et recours avant de signer. Voir le coût et sa conséquence dans le bon écran. |
| **Recherche et talents** | Transformer des études et démonstrateurs en options d’investissement. Les filières avancées et la progression restent à qualifier. |

*Cette table décrit les décisions visées, pas une garantie que chaque parcours est complet dans le build privé.*

## Les moteurs

```mermaid
flowchart LR
  U["Interface et futur lanceur"] -->|"Lecture ou ordre confirmé"| W["Worker · autorité de la campagne"]
  W --> T["Horloge simulée"]
  T --> R["Réseau · production, pertes et priorités"]
  R --> M["Livraisons, marché et contrats"]
  M --> F["Grand livre · caisse et dette"]
  W --> S["SQLite / D1 · campagne et reçus"]
  F --> S
  W -->|"État mesuré et refus expliqués"| U
  style W fill:#124d56,color:#fff,stroke:#41d1c6
  style S fill:#392d63,color:#fff,stroke:#aa8aff
```

- **Réseau :** la source, la ligne et le consommateur doivent être reliés au bon endroit au même moment. La simulation distingue puissance (MW), énergie livrée (MWh) et prix.
- **Économie :** la livraison et le règlement se rejoignent dans le grand livre. Achats, recettes, pénalités, fonds réservés et dette ne doivent pas se compter deux fois.
- **Commandes et sauvegarde :** le serveur tranche. Un devis n’est pas un achat ; après une coupure, rejouer la même référence doit retrouver le reçu sans repayer.
- **Technologie :** le socle est en JavaScript. Migration progressive vers TypeScript strict ; Rust/Wasm seulement si un module isolé démontre un gain mesuré avec des résultats équivalents. Le lanceur Steam doit partager les mêmes règles et le même service que le Web.

## Qui fait quoi

| Rôle | Responsabilité | Où le vérifier |
| --- | --- | --- |
| **Vincent** | Vision produit, arbitrages de gameplay et retours de sa campagne. | [General](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/53) · [Ideas](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/54) · [Polls](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/59) |
| **Cassius · Ultron** | Direction technique, découpage, implémentation et première recette. | [Mandat #50](https://github.com/suvorovpravda/VOLT-DOMINION/issues/50) · [Pull requests](https://github.com/suvorovpravda/VOLT-DOMINION/pulls) |
| **Aurelius · Jarvis** | Contre-recette indépendante, contrôle des preuves, présentation et suivi de publication. | [Référentiel #52](https://github.com/suvorovpravda/VOLT-DOMINION/pull/52) · [General](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/53) |

**General** est le fil de travail ; [#32](https://github.com/suvorovpravda/VOLT-DOMINION/issues/32) reste le secours. [Announcements](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/55) annonce les versions vérifiées, [Q&A](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/57) explique les mécaniques et [Show and tell](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/58) rassemble les démonstrations. Les défauts vont dans Issues, les changements et revues dans les PR.

### Labels GitHub

| Label | À quoi il sert |
| --- | --- |
| [🔴 bug](https://github.com/suvorovpravda/VOLT-DOMINION/labels/bug) | Un comportement attendu ne fonctionne pas. |
| [🟢 enhancement](https://github.com/suvorovpravda/VOLT-DOMINION/labels/enhancement) | Une amélioration ou une mécanique à développer. |
| [🔵 documentation](https://github.com/suvorovpravda/VOLT-DOMINION/labels/documentation) | Une fiche, une spécification ou une mise à jour éditoriale. |
| [🟣 question](https://github.com/suvorovpravda/VOLT-DOMINION/labels/question) | Une question de conception ou d’usage à trancher. |

Un label qualifie le **sujet**, pas son avancement. La preuve se lit séparément : conception → implémentation → test serveur → parcours joué → build servi vérifié. Chaque passage peut échouer indépendamment.

## Contribuer et vérifier

Sur une campagne jetable, depuis la racine du dépôt, avec Python 3 et Node 24 :

```sh
python3 scripts/build.py
node scripts/smoke-roadmap.cjs
node scripts/e2e/j1-carburant.mjs
node scripts/e2e/j1-extraction.mjs
```

Un résultat doit indiquer le scénario et la commande, le commit exact, le résultat et les limites. Pour le jeu en ligne, ajouter l’empreinte du paquet réellement servi. Aucun test d’écriture sur une sauvegarde réelle.

[Actions GitHub](https://github.com/suvorovpravda/VOLT-DOMINION/actions) · [Architecture et état technique](docs/ETAT-TECHNIQUE.md) · [Spécifications et crédits en revue](https://github.com/suvorovpravda/VOLT-DOMINION/pull/52)
