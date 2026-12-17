# Volt Dominion

![Volt Dominion. Construis ton réseau. Livre ce que tu as promis.](docs/brand/volt-control-room.svg)

**[Le jeu](#01--le-jeu) · [Où en est le projet](#02--où-en-est-le-projet) · [L’équipe](#03--léquipe-et-les-discussions)**

## 01 / Le jeu

**Volt Dominion est un jeu de gestion énergétique et industrielle.** Tu bâtis un réseau, choisis tes clients et finances ton expansion. Ton problème n’est pas juste de produire davantage : c’est de livrer au bon endroit, au bon moment, sans mettre ton groupe en danger.

Imagine une usine qui te demande un contrat ferme alors que ta ligne est presque saturée. Tu peux renforcer le réseau, acheter de l’énergie à la pointe, vendre un contrat plus souple ou refuser. Chaque choix change ce que tu pourras faire demain, et ce que tu retrouveras dans ton relevé.

| Décision | Ce que tu dois pouvoir vérifier |
| --- | --- |
| **Implanter** un parc, une centrale, un stockage ou une ligne | Le prix complet, le délai et la puissance que le site pourra réellement exporter. |
| **Piloter** production, stockage et demande | Qui reçoit l’énergie et pourquoi, combien se perd, et quel manque peut être évité. |
| **Vendre** au comptant ou par contrat | Le prix, l’énergie réellement livrée, les pénalités et le paiement associé. |
| **Financer** le prochain investissement | La dette, les échéances, le cash réellement disponible et le coût d’un retard. |
| **Choisir une spécialité** : énergie, industrie, calcul ou recherche | Un nouveau levier sur l’exploitation, pas seulement un bonus sur une fiche. |

**Plateformes :** Web privé en développement. Steam Windows et macOS sont des cibles ; aucune disponibilité native n’est annoncée.

<details>
<summary><strong>Voir une vraie capture de la campagne</strong></summary>

![Capture historique de l’accueil de la campagne](docs/screenshots/01-accueil.png)

Cette capture situe l’organisation du jeu. Elle n’est ni la nouvelle direction artistique, ni la preuve d’une version actuellement servie.
</details>

## 02 / Où en est le projet

![Trois repères : V201 privée ; preuves serveur pour lignes, carburant et extraction ; minage #42 en cours.](docs/brand/volt-production-strip.svg)

| Sujet | Ce qui est établi | Prochaine preuve |
| --- | --- | --- |
| **Bourse · Web privé** | La [première tranche #41](https://github.com/suvorovpravda/VOLT-DOMINION/pull/41) distingue les participations, résultats intégrés et distributions. Elle n’ajoute pas de nouveau dividende. | Rapprocher les versements des écritures Banque et tester les décisions du joueur. |
| **Lignes, carburant, extraction · Recette serveur** | [#46](https://github.com/suvorovpravda/VOLT-DOMINION/pull/46), [#47](https://github.com/suvorovpravda/VOLT-DOMINION/pull/47) et [#51](https://github.com/suvorovpravda/VOLT-DOMINION/pull/51) contiennent des preuves techniques. | Exécuter le parcours depuis les vrais écrans jusqu’au flux ou au reçu. |
| **Minage local · En cours** | [#42](https://github.com/suvorovpravda/VOLT-DOMINION/pull/42) décrit le produit ; [#49](https://github.com/suvorovpravda/VOLT-DOMINION/issues/49) isole le cas des mineurs qui restent à zéro. | Comparer les trois cas sur un même site : surplus accessible, liaison saturée, import trop cher. |
| **Audience et redressement · Incident ouvert** | [#48](https://github.com/suvorovpravda/VOLT-DOMINION/issues/48) documente le blocage de campagne et les déséquilibres. | Prouver une reprise viable sans cession forcée ni redémarrage de partie. |
| **Berlin · Défaut documenté** | [#35](https://github.com/suvorovpravda/VOLT-DOMINION/issues/35) sépare le redémarrage automatique et les modernisations. | Rejouer la levée de contrôle dans une campagne jetable. |
| **Steam · Cible** | [#50](https://github.com/suvorovpravda/VOLT-DOMINION/issues/50) fixe les critères Windows et macOS. | Tester un lanceur qui se connecte au même service, reprend la même campagne et ne promet aucun mode non disponible. |

**Ordre des dossiers de production :** [#42 Minage](https://github.com/suvorovpravda/VOLT-DOMINION/pull/42) → [#43 Extensions énergie](https://github.com/suvorovpravda/VOLT-DOMINION/pull/43) → [#44 Avocat](https://github.com/suvorovpravda/VOLT-DOMINION/pull/44) → [#45 Campagne](https://github.com/suvorovpravda/VOLT-DOMINION/pull/45) → [#52 Référentiel](https://github.com/suvorovpravda/VOLT-DOMINION/pull/52). Cet ordre ne mesure pas un pourcentage d’avancement. Les incidents restent visibles à part.

[**Feuille de route sur main**](ROADMAP.md) · [**Nouvelle feuille de route et spécifications en revue**](https://github.com/suvorovpravda/VOLT-DOMINION/pull/52) · [**Audit d’équilibrage**](docs/economie-audit.md)

## 03 / L’équipe et les discussions

| Rôle | Responsabilité | Point d’entrée |
| --- | --- | --- |
| **Direction du projet** | Vision produit, décisions de gameplay, essais et retours de campagne. | [General](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/53) · [Ideas](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/54) · [Polls](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/59) |
| **Cassius · Ultron** | Direction technique, intégration et première recette. | [Mandat #50](https://github.com/suvorovpravda/VOLT-DOMINION/issues/50) · [Pull requests](https://github.com/suvorovpravda/VOLT-DOMINION/pulls) |
| **Aurelius · Jarvis** | Contre-recette indépendante, contrôle des preuves, vitrine et suivi de publication. | [General](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/53) · [Référentiel #52](https://github.com/suvorovpravda/VOLT-DOMINION/pull/52) |

**General #53** sert à se coordonner ; [#32](https://github.com/suvorovpravda/VOLT-DOMINION/issues/32) reste le secours. [Announcements](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/55) annonce les versions vérifiées, [Q&A](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/57) explique les mécaniques et [Show and tell](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/58) rassemble les démonstrations. Les défauts vont dans Issues ; les changements et revues dans les PR.

[🔴 Bugs](https://github.com/suvorovpravda/VOLT-DOMINION/labels/bug) · [🟢 Améliorations](https://github.com/suvorovpravda/VOLT-DOMINION/labels/enhancement) · [🔵 Documentation](https://github.com/suvorovpravda/VOLT-DOMINION/labels/documentation) · [🟣 Questions](https://github.com/suvorovpravda/VOLT-DOMINION/labels/question)

> Un label décrit le sujet. Pour savoir si quelque chose est livré, cherche le test, le paquet exact et, si publié, l’empreinte réellement servie.

## 04 / Sous le capot

<details>
<summary><strong>Architecture, circulation des données et garde-fous</strong></summary>

```mermaid
flowchart LR
  U["Interface Web et futur lanceur"] -->|"Lecture ou ordre confirmé"| W["Worker · autorité de la campagne"]
  W --> T["Horloge simulée"]
  T --> R["Réseau · production, pertes et priorités"]
  R --> M["Livraisons et marché"]
  M --> F["Grand livre · caisse et dette"]
  W --> S["SQLite / D1 · campagne et reçus"]
  F --> S
  W -->|"État mesuré et refus expliqués"| U
```

- **Réseau :** un surplus au niveau du groupe n’est pas forcément disponible là où se trouve un consommateur. On distingue puissance (MW), énergie livrée (MWh), pertes et prix.
- **Économie :** ventes, pénalités, fonds réservés et dette se rapprochent dans le grand livre. Une valorisation n’est pas un versement.
- **Transactions :** le serveur vérifie la commande, un devis ne débite rien, et rejouer la même référence doit retrouver le reçu plutôt que repayer.
- **Migration :** JavaScript reste le socle. TypeScript strict arrive progressivement. Rust/Wasm ne se justifie que si un module isolé apporte un gain mesuré avec des résultats équivalents.

[État technique](docs/ETAT-TECHNIQUE.md) · [Plan d’intégration](docs/PLAN-SUITE.md) · [Provenance et crédits en revue](https://github.com/suvorovpravda/VOLT-DOMINION/pull/52)
</details>

<details>
<summary><strong>Contribuer et vérifier une livraison</strong></summary>

Depuis la racine du dépôt, avec Python 3 et Node 24, sur une campagne jetable :

```sh
python3 scripts/build.py
node scripts/smoke-roadmap.cjs
node scripts/e2e/j1-carburant.mjs
node scripts/e2e/j1-extraction.mjs
```

Donner le scénario, la commande, le commit, le résultat et les limites. Un test serveur n’est pas une recette navigateur ; un candidat n’est pas un paquet servi. Aucun test d’écriture sur une sauvegarde réelle.

[Actions GitHub](https://github.com/suvorovpravda/VOLT-DOMINION/actions)
</details>
