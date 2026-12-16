# Volt Dominion — dossier de reprise partageable

Synthèse du 16 décembre 2026. La version publique de cette fiche ne reproduit ni l’adresse privée de jeu, ni les informations de campagne, ni l’historique d’accès.

| Sujet | État vérifié ou limite |
| --- | --- |
| Dépôt canonique | `suvorovpravda/VOLT-DOMINION`. La CI d’agrégation des échecs est fusionnée ([#23](https://github.com/suvorovpravda/VOLT-DOMINION/pull/23)). L’historique GitHub et la source de publication privée ne sont pas interchangeables. |
| Version jouable privée | V198. V188 est un jalon historique ; les branches de refonte et les prototypes Lot 8 ne constituent pas une publication. Le correctif comptable [#26](https://github.com/suvorovpravda/VOLT-DOMINION/pull/26) est porté en V198 bien que la PR soit ouverte. |
| Refonte | Une maquette approuvée ne vaut pas une application complète. `refonte-ui` contient des tranches visuelles Marchés, Minage, Atlas et Agenda. Conduite et Opérateur : 72 → 0 occurrences axe sur 12 visites avant/après, contre-rejeu Linux et Windows. |
| Banque et Administration | Rapports versionnés sur [`a52e218`](https://github.com/suvorovpravda/VOLT-DOMINION/commit/a52e218626d9ed2bfdd4e05c65492a409409c299018196a5b4210415b14e33e7) : 30 visites, 5 423 contrastes sans échec déclaré. Revue manuelle et recette métier distinctes. |
| Production et Atlas | Lots 5–7 : conduite, dette, marchés, hydrogène, nucléaire civil et calcul GPU. Atlas Lot 8 : cadence longue sur RTX 3090 à 6,40 ms p95/p99 pour Aix–Berre et Berlin–Havelland en WebGPU/TSL et WebGL2 forcé, sur `b89f08689335011c` seulement. Innsbruck et Maasvlakte restent hors qualification, données à valider. |
| Choix d’architecture | Worker JS et D1/SQLite conservés. Godot abandonné. Le lanceur Web/PC vise la connexion QR officielle au même service ; installation native et multijoueur non livrés. |

## Chantiers et priorités

1. **Conduite :** écart → cause → comparaison → devis → confirmation → reçu, avec impact visible. Cas jetable où les candidats diffèrent, et absence d’ordre avant confirmation.
2. **Parcours métier à rendre jouables :** comparaison des installations, lignes privées, carburants, H₂, extraction et traitement, Banque, Minage, Marchés, Accueil et Agenda. Tester le résultat réel, pas seulement la présence d’un bouton.
3. **Accompagnement accessible :** navigation et contraste dans les deux thèmes, gestion du clavier, cycle jour/nuit connecté à la production, demande et prix, Arène compréhensible sans connaissance du secteur.
4. **Livraison :** preuves reliées à leur SHA ; tests et retours arrière sur banc jetable ; pas de déploiement déclenché par cette PR. Voir les [huit fiches](https://github.com/suvorovpravda/VOLT-DOMINION/blob/785a729311ef06ff801cbab481705a23a5e353bab413cb4aa9b912b761ac4e39/docs/cassius/INDEX.md) et le [fil de travail #27](https://github.com/suvorovpravda/VOLT-DOMINION/pull/27).
