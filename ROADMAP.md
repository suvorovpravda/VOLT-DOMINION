# Feuille de route · Volt Dominion

**Chantier actif : migration complète vers Godot 4.8 Standard et GDScript.**

[Présentation du jeu](README.md) · [Crédits et licences](README.md#crédits-et-licences) · [Coordination](https://github.com/suvorovpravda/VOLT-DOMINION/discussions/53)

## Tableau de bord

| Jalon | État | Preuve attendue |
| --- | --- | --- |
| Version Web de référence | **V203 · Web privé** | Feuille de route et crédits effectivement servis. Le moteur en ligne n’a pas migré. |
| Atlas Godot | **Prototype isolé** | Aix–Berre rendu dans Chromium ; ni partie complète ni limite géographique du projet. |
| Cœur du moteur | **En cours · résultats locaux annoncés** | Initialisation, fonctions de base et météo synthétique à rejouer sur un commit accessible. |
| Boucle jouable et sauvegarde | **À qualifier** | Choisir un départ, raccorder un ouvrage, voir le flux et son reçu, fermer puis reprendre la partie sans perte. |
| Europe | **À qualifier** | Préserver les sièges existants ; tester des départs hors catalogue et expliquer les indisponibilités, sans repli silencieux sur Aix. |
| Web + Steam Windows et macOS | **Cibles non qualifiées** | Parcours vérifié sur les trois exports, sauvegarde compatible et retour arrière. |
| Mise en service Godot | **En pause** | Aucune bascule avant recette et validation. Les publications documentaires du Web ne sont pas des versions Godot. |

## Critères de recette

1. Scénario jetable, même graine, même état initial et même horloge. Comparer les résultats par unité, dont la comptabilité au centime.
2. Vérifier production, demande, réseau et marché sur un même scénario. Tester la météo historique séparément de la météo synthétique.
3. Jouer le parcours jusqu’au reçu, puis fermer et rouvrir sans perte ni double débit.
4. Tester Web, Windows et macOS ; consigner la commande, le SHA et l’empreinte réellement servie.

## Inventaire historique du Web

Les états ci-dessous sont conservés pour les références et les scénarios de parité. Ils ne décrivent ni l’avancement Godot ni un ordre d’exécution actuel.

<details>
<summary>Ouvrir les anciens lots Web</summary>

## Vue des livraisons
| Livraison | Priorité | Résultat que le joueur doit voir | Statut |
|---|---:|---|---|
| **A · Partie stable et lisible** | P0 | Reprendre une sauvegarde sans régression et comprendre où va l’argent ; voir les échéances et revenir au bon dossier. | Socle et correctifs de parcours en ligne, recette élargie à faire |
| **B · Énergie réellement interconnectée** | P0 | Un déficit provoque un arbitrage visible entre client, stockage, industrie et minage ; aucun équipement ne consomme ou ne rapporte sans courant. | Réseau et Chia/GPU en ligne, bilan transversal à valider |
| **C · Europe jouable par la carte** | P1 | De la prospection au chantier, chaque clic utile donne un choix, un délai, un coût ou un refus expliqué. | Partiel en ligne, filières et territoires à étendre |
| **D · Entreprise en mouvement** | P1 | Concurrents actifs, banques différentes, offres récurrentes, progression et crises lisibles sur une longue campagne. | Systèmes présents, équilibrage et recettes longues à faire |
| **E · Interface et 3D de qualité PC/Mac** | P1 | Un bureau cohérent, des ouvrages reconnaissables en 3D, et une carte fluide qui reste utile après des dizaines d’heures. | Prototype Godot, refonte visuelle à faire |
| **F · Distribution et modes définitifs** | P2 | Installation unique, mises à jour et reprise de partie ; solo hors ligne, entraînement et multijoueur ont des règles différentes. | À faire, prototypes non distribués |

## A · Partie stable et lisible
**En ligne :** sauvegarde serveur, pause, redressement et reprise de la gestion courante. La reprise n’est pas la majorité du capital et ne supprime pas le veto stratégique. Parc, raccordements et démarrage sont distincts.  
**Intégrés au build `d9ab2296` :** [#1 Reçu de raccordement → chantier](https://github.com/suvorovpravda/VOLT-DOMINION/pull/1), [#2 Agenda → contrôle exact](https://github.com/suvorovpravda/VOLT-DOMINION/pull/2), [#4 Moderniser les tests du serveur](https://github.com/suvorovpravda/VOLT-DOMINION/pull/4) reste côté dépôt. Dans le jeu publié, le rappel hydraulique a ouvert la centrale nº 7 de la vraie campagne ; le reçu bancaire a été testé sur copie.

- **Garder :** validation serveur, reçu immuable, séparation devis/ordre, horloge autoritative.
- **Clarifier :** trésorerie disponible, fonds réservés, résultat d’exploitation, service de la dette, coût des échéances et droits de décision. Décomposer les opérations du redressement : apport, dette effacée, parts, veto, rachat des parts.
- **Refaire :** l’Agenda en calendrier utilisable, avec jours, échéances, dossiers cliquables et filtres. Le filtre et le focus doivent survivre au retour.
- **Sortie de livraison :** une campagne témoin récupérée avant et après mise à jour ; deux commandes de même montant, deux reçus distincts ; coupure réseau au moment du paiement sans double débit ; deux contrôles qui ouvrent chacun le bon ouvrage sans avancer le temps.

## B · Réseau, stockage et activités industrielles
**En ligne :** raccordements, achats/imports, stockage, dépôts et centrales existent, mais tous les usages ne suivent pas encore les mêmes règles. [#3 Chia interconnecté et devis GPU lisible](https://github.com/suvorovpravda/VOLT-DOMINION/pull/3) est **en ligne** dans `d9ab2296` ; les essais de coupure, de reçu et de deux sites ont été faits sur copie.

- **Optimiser le moteur sans changer ses règles :** mesurer le temps de simulation et la mémoire sur une campagne longue ; profiler les calculs quotidiens, éviter de recalculer à chaque clic ce qui n’a pas changé, comparer les résultats à graine identique.
- **Raccorder toutes les activités :** solaire, éolien, hydraulique, nucléaire, gaz, pétrole, hydrogène, batteries, ASIC, calcul GPU et farming. Un dépôt est livré puis raccordé ; un chantier ne fournit pas de puissance avant réception.
- **Arbitrages visibles :** priorité aux clients et services critiques, puis aux usages réglés par le joueur ; stockage avec une vraie réserve ; prix et frais décomposés ; impacts sur contrats, empreinte CO₂ et rentabilité. Un écran ouvert ou fermé ne modifie jamais la production.
- **Sortie de livraison :** scénario de réseau saturé avec deux sites, une batterie et une activité numérique ; une coupure arrête le bon site, le débit ne dépasse pas la liaison et la reprise ne fait double payer ni l’achat ni le courant.

### Chantier Chia : assembler une ferme
**En ligne :** CPU, RAM, refroidissement et choix disques vierges ou préparés, ainsi que missions de plotting facturées à la livraison. **À faire :** pool/solo, simulation économique comparative, élargissement de la demande client. Les contrats de puissance ne remplacent pas un raccordement ou une production suffisante. Consulter le [dossier de l’écosystème Chia](docs/ECOSYSTEME-CHIA.md).

## C · Carte, territoires, dossiers et concurrence locale
**Partiel :** relief et carte web existent. La pré-étude autrichienne est une fiche locale, pas un dossier de campagne ; la négociation chaleur suédoise enregistre l’étude payée, dont la livraison n’a pas encore été jouée.

- Un point sur la carte doit offrir des actions contextualisées : étude, implantation, financement, partenaires ou concurrents pertinents. Pas de faux devis ni de terrain prétendument réservé en dehors du périmètre modélisé.
- Construire le parcours complet **étude → financement → permis → chantier → livraison → raccordement → exploitation**. Les administrations, conditions et délais diffèrent par territoire. Les réseaux, dépôts et lignes figurent sur la carte et sur le dossier.
- Déploiement géographique graduel : France détaillée et liaisons régionales, Europe avec droits différenciés, puis extension mondiale si les échanges transfrontaliers fonctionnent déjà.
- **Sortie de livraison :** tester un point libre autrichien, un dossier chaleur suédois et un secteur français ; chaque résultat est retrouvable après fermeture, retour, sauvegarde et rechargement. Un éventuel refus doit proposer l’action suivante réellement possible.

## D · Longue campagne, banques, IA et progression
**À recetter :** la présence de concurrents, de banques et de marchés ne prouve pas l’existence d’un défi durable.

- Donner des profils distincts aux banques et investisseurs, et rendre lisibles garanties, coûts, délais, capital et refus. Distinguer refinancement, apport, tutelle, cession et rachat.
- Concurrents visibles : offrir des contrats, construire, répondre à un manque d’offre, tenter une acquisition ; montrer leur décision et l’impact sur la carte, les prix et la demande. Les Fury doivent expliquer et proposer une action concrète, pas seulement afficher un portrait.
- Lier R&D, matériel, fournisseurs, RH, énergie et refroidissement. Les évolutions de matériel changent les coûts et la stratégie ; fusion et antimatière restent de la R&D fictionnelle ou spéculative, pas des promesses commerciales réalistes.
- Progression : petit solaire → contrats locaux → portefeuille régional → appels d’offres publics → interconnexions européennes. Les ressources, devises et marchés sont conçus pour servir ce parcours.
- **Sortie de livraison :** rejouer à graine fixe deux stratégies sur une campagne de référence ; relever une réaction concurrente, un contrat gagné ou perdu et une différence économique justifiée. Vérifier qu’une crise est rattrapable sans cadeaux fictifs.

## E · Bureau du jeu, 3D et performance
- **Moderniser l’interface**, pas les règles métier : dock nommé sans menu doublon, styles distincts pour Banque/Énergie/CO₂/Crypto, contrastes et navigation clavier. Garder le web jouable.
- **Refaire les visuels** : carte lisible, dossiers navigables, ouvrages 3D identifiables, matériaux, éclairage, ombres et retour sonore. Priorité aux sites, liaisons et bâtiments vus chaque jour, avant les finitions secondaires.
- **Godot 4 prioritaire** pour le vrai client PC/Mac : la scène Aix et son pont de télémétrie sont un prototype distinct ; la simulation doit rester cohérente avec le web.
- **Sortie de livraison :** même scénario entre web et client, contrôle caméra et chargement sur vrai Windows puis macOS ; mesures CPU/GPU, mémoire, temps image et lisibilité en 1080p/1440p, sans promettre des chiffres non mesurés.

## F · Installation, tutoriel et multijoueur
- Une installation Windows, puis Mac, et des mises à jour signées. Vérifier reprise si une mise à jour échoue, récupération de partie et retour à la version précédente sans perte. Pas de ZIP à réinstaller à chaque étape.
- Tutoriel rejouable, wiki de référence, solo/IA avec pause, hors ligne sans anti-triche imposé. Multijoueur séparé : serveur autoritatif, temps continu, aucun accès aux données cachées des autres joueurs, tests de synchronisation et de reconnexion.
- **Sortie de livraison :** installer sur deux machines propres, mettre à jour, redémarrer après interruption et retrouver la progression. Multijoueur et publication commerciale restent fermés tant que les tests ne passent pas.

</details>

---
**Ardoise3967**, Roy des **Ardoise & Associés**
