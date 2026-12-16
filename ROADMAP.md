<p align="center">
  <img src="https://img.shields.io/badge/statut-build_priv%C3%A9_V177-22d3ee?style=flat-square" alt="Statut : build privé V177"/>
  <img src="https://img.shields.io/badge/bilan-16_d%C3%A9cembre_2026-8b5cf6?style=flat-square" alt="Bilan : 16 décembre 2026"/>
  <img src="https://img.shields.io/badge/livraisons-rien_de_promis-22d3ee?style=flat-square" alt="Aucune date promise"/>
</p>

<h1 align="center">🗺️ Feuille de route — Volt Dominion</h1>

**Bilan : 16 décembre 2026 · Pas de dates de livraison promises — seulement des preuves.**

Volt Dominion est un jeu de gestion d'entreprise énergétique. Le joueur commence avec un producteur local, apprend à survivre aux contraintes du réseau, se développe jusqu'aux contrats publics, puis affronte des entreprises à l'échelle européenne. Produire, stocker, raccorder, financer et vendre doivent former une seule économie, et non des mini-jeux indépendants.

## Lire les statuts
| Statut | Signification |
|---|---|
| **En ligne** | Le paquet est servi par le site privé et la version a été vérifiée dans le jeu. Cela ne signifie pas que tous les parcours sont bons. |
| **Candidat** | Un correctif distinct existe et a au moins une preuve de recette. Une PR ouverte n’est pas une fusion ni une mise en ligne. |
| **Prototype** | Démonstration isolée ; pas encore de parcours complet disponible. |
| **À faire** | Pas de résultat de recette suffisant pour le déclarer jouable. |
| **Bloqué** | Prérequis absent, test rouge ou décision nécessaire. |

**Référence publiée :** build web privé `55f6338d` (V177). Mise en ligne manuelle depuis le dépôt de publication privé ; le présent dépôt synchronise les sources. Paquet vérifié sur une sauvegarde témoin et devis constaté dans le navigateur. [Détail des moteurs et décisions de reprise](docs/ETAT-TECHNIQUE.md) · [Dossier produit daté](docs/dossier-produit-2026-12-11.md).

## Tableau de bord · prochains jalons vérifiables

| Carte | Statut | Le joueur doit pouvoir… | Preuve de sortie |
|---|---|---|---|
| **A1 · Acompte sans doublon (P0)** | Protection présente ; recette Chrome à compléter | Reprendre une confirmation interrompue et retrouver le même dossier sans repayer | Ancien onglet refusé ; réponse perdue avec dossier créé ; deux onglets et fraîcheur du devis ; reçu ancien. Comparer l'identifiant du dossier, les écritures et la caisse. |
| **A2 · Carnet d'engagements (P1)** | Calcul et carnet existants ; lisibilité à valider dans le jeu | Distinguer le solde, les sorties déjà engagées, les réservations possibles et le crédit non tiré | Campagne témoin avec prêt non tiré, échéance, versement prévu et aide en instruction ; écran Banque et export concordants, hypothèses lisibles. |
| **A3 · Horloge et reprise (P0)** | Sauvegarde en ligne ; tests hébergés distincts à faire | Retrouver le dernier instant confirmé après une perte réseau ou un redémarrage | Rapporter séparément panne du relais, arrêt du processus et reprise longue. Indiquer la couche réellement interrompue et les écarts d'horloge constatés. |
| **B1 · Partage de puissance (P0)** | Chia multi-sites et premier devis GPU et contrats de puissance minage en ligne ; contrôle transversal à faire | Comprendre quel usage perd la puissance et pourquoi | Réseau saturé, deux sites, une batterie, client prioritaire et reprise sans double facturation. |
| **C1 · Atlas → dossier (P1)** | Deux parcours observés sur copie, incomplets | Retrouver une pré-étude après rechargement et recevoir le rapport payé | Point libre en Autriche, étude chaleur en Suède ; indiquer où les données persistent, tester la livraison et confirmer qu'aucun chantier n'est créé par une simple étude. |
| **D1 · Concurrence (P1)** | Systèmes présents ; comportement long à mesurer | Voir quel rival agit, sur quel marché et à quel coût pour mon entreprise | Deux stratégies sur la même graine ; décisions visibles, livraisons, trésorerie et réaction concurrente comparées. |
| **E1 · Aix sur Godot (P1)** | Prototype séparé | Retrouver les mêmes ouvrages et états entre le jeu web et le client natif | Même campagne témoin, puis mesures CPU/GPU et temps image sur Windows et macOS. Pas de déclaration de client final. |
| **F1 · Installer une fois (P2)** | Pas livré | Mettre à jour et retrouver la partie sans ZIP ni réinstallation | Deux machines propres, une mise à jour interrompue et un retour de version réussi sans perte. |

**Dépendances :** A1/A3 → mise en ligne fiable ; B1 + C1 → boucle jouable du terrain au réseau ; cette boucle sert de référence à E1 ; E1 précède F1. L'ordre exprime la priorité, pas une date annoncée.

### Ce que le dernier audit change
[Audit technique V171 : résultats, six scripts en échec et limites de recette](docs/AUDIT-V171-2026-12-11.md).

- **Référence d'acompte : détectée dans le code.** Le [client](web/client.js#L1172-L1186) réutilise une référence par intention locale ; le [serveur](worker/service.js#L498-L508) la valide ; le [moteur](engine/grid.js#L3997-L4020) recherche le dossier portant cette référence avant tout nouveau prélèvement. Le [smoke serveur SQLite](scripts/smoke-server.mjs#L243-L257) contrôle le refus HTTP 400 sans référence, le devis périmé et deux requêtes simultanées portant la même référence pour un seul débit. Deux références différentes restent deux intentions distinctes. Ce test ne remplace pas la recette Chrome ni ne couvre toutes les commandes.
- **Persistance : mécanisme à vérifier par parcours, pas table à imposer.** L'acompte garde sa référence dans le dossier persisté avec l'état de campagne par [écriture à révision contrôlée](worker/service.js#L1129-L1138). Les confirmations d'autres familles ont leurs propres [lectures de statut](worker/service.js#L1321-L1327) ; la conservation après purge, l'archivage et la reprise sur D1 hébergé ne sont pas déclarés validés par cette lecture.
- **Engagements : moteur présent.** La [projection à 7 et 30 jours](engine/grid.js#L2760-L2799) distingue échéances, encaissements et projets conditionnels. Le [serveur](worker/service.js#L360-L366) l'expose à Banque. Le [carnet Banque](web/atlas/bank-portal.js#L409-L455) affiche le crédit non tiré hors caisse ; les tests d’engagements réussissent sur banc. Reste la lecture en situation de jeu et le rapprochement d’un cycle complet.

### Journal de publication
| Build web | Livraison | Preuve et limite |
|---|---|---|
| `55f6338d` (V177) | Chia et lots miniers réseau : plafond d’import par site, contrat Commune ou Région, mode manuel ou Auto, relevé mensuel et lien vers Raccordements | Devis vérifié en jeu privé sans signature. Reprise de plot, priorité clients et confirmation concurrente débitées une seule fois vérifiées sur copie. |
| `93f63369` (V176) | Chia : progression du plot, livraison, pause, manque de courant et saturation de ligne distingués | Affichage vérifié dans le jeu privé, sans commande. |
| `ea5bf38a` (V175) | Chia : CPU, mémoire, refroidissement, disques vierges ou préparés, et missions de plotting pour des clients | Devis 16 To configuré et offre client sélectionnée dans le jeu privé, sans achat ni engagement. Recette de livraison et débit sur copie. |
| `b9d897b8` (V174) | Nouveau lot : Chia configuré dans le formulaire existant, avec choix du kit, du site et du traitement des XCH | Devis 4 To à 396 € observé dans le jeu privé sans achat ; les deux modes ont été testés sur copie. |
| `3913d3f6` (V172) | Marché du matériel et portefeuille Chia | Rubrique matériel et ligne XCH constatées dans le jeu privé ; aucun changement de sauvegarde. |
| `d9ab2296` (V171) | Publication manuelle : Banque, Agenda, Chia et devis GPU | Version et contrôle exact de la centrale hydraulique nº 7 constatés dans le jeu privé. Banque et minage recettés sur copie ; recette hébergée des coupures et de tous les paiements non établie. [Contrôles GitHub du code fusionné](https://github.com/suvorovpravda/VOLT-DOMINION/actions/runs/48836459290). |
| `8fe06489` (V170) | Première feuille de route accessible depuis Échap | Historique, remplacé par V171. |

La CI GitHub vérifie le code. Le dépôt privé ne protège pas encore `main` : la fusion automatique n'est pas active et les merges ne mettent pas automatiquement le site à jour. Aucun tag ne doit annoncer un build ou une recette qui n'a pas été vérifié.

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

## Ordre d’exécution et garde-fous
1. Garder la CI verte sans réduire les assertions ; corriger les écarts Chrome et reproduire les essais D1 hébergés sur une campagne synthétique.
2. Élargir la recette des correctifs Agenda, Banque et Chia/GPU déjà intégrés ; mesurer le résultat avant d’ajouter des fonctions.
3. Livrer une boucle complète locale sur le réseau puis une boucle de prospection européenne, avant d’étendre la carte ou de réécrire le moteur.
4. Engager la refonte visuelle et le client Godot sur ces boucles fermées. Remplacer un module seulement si un défaut est reproduit et si la migration et le retour arrière sont testés.
5. Automatiser la mise en ligne de la version exacte seulement après contrôles réussis ; maintenir la feuille de route dans le même paquet. Une PR ouverte, un banc vert ou un prototype ne sont pas une livraison. Ni secrets, ni campagne réelle dans GitHub. L’URL de jeu reste privée ; une future démo externe serait une instance distincte.

**Vérification pour tout assistant ou développeur :** cloner le dépôt privé avec un compte autorisé, lire cette feuille et `docs/ETAT-TECHNIQUE.md`, puis vérifier les tests indiqués sur une partie reproductible. Le modèle n’a pas à recevoir de mot de passe et ne nécessite pas l’accès à la campagne réelle.
