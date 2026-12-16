# Volt Dominion · plan de reprise et objectif AA Steam PC/Mac

**Décision produit : le jeu n’est pas validé comme jouable de bout en bout. Priorité à la réparation des Lots 5, 6 et 7 avant l’ajout de nouvelles filières.** La réussite d’un test isolé, une maquette, une fusion GitHub ou une bascule ne prouvent pas qu’un joueur peut suivre une campagne complète.

**Photographie du 16 décembre 2026 :** site privé **V199**, build servi **`a1b41525a25657d2`**. La refonte et le Marché du groupe sont dans ce paquet. La CI du correctif Agenda et des parcours ciblés ont réussi ; ils ne couvrent pas les problèmes signalés par le joueur. Rien ci-dessous ne promet une sortie Steam, une stabilité universelle ou une date.

| ID stable | Périmètre | Statut | Ce que cela veut dire |
|---|---|---|---|
| lot5 | Lot 5 | Publié · à fiabiliser | Concurrence IA, choc 2022, alertes, Agenda, banques et aides. Rejouer chaque parcours de bout en bout. |
| lot6 | Lot 6 | Publié · à fiabiliser | CCGT, HVDC, stockage, PPA et effacement, dette et patrimoine. Vérifier réseau, caisse et échéances ensemble. |
| lot7 | Lot 7 | Publié · à fiabiliser | Diagnostic, couvertures, H₂, nucléaire, calcul et mix avancé. Réparer les parcours bloquants et vérifier leurs effets en jeu. |
| lot8 | Lot 8 | Partiel · non qualifié | Refonte et Marché du groupe présents sur V199 ; la recette de certains lots ne qualifie pas tout le jeu. Atlas 3D, console et lanceur restent des chantiers distincts. |
| objectif | Objectif AA Steam · PC et Mac | Cible · non atteinte | D’abord une campagne web lisible et jouable de bout en bout, puis un lanceur Windows et macOS connecté au service par QR officiel. Aucun portage Godot. |

**Vocabulaire de preuve :** signalé → reproduit sur SHA exact → corrigé sur branche → recetté sur copie → publié et version vérifiée. Le statut de **jouable** est attribué au parcours complet, pas au lot entier sur la base de quelques tests. **Maquette validée**, **intégré** et **publié** ne sont jamais interchangeables. Les signalements ci-dessous restent des signalements tant que leur cause n’est pas reproduite.

## 1. Ordre de travail

| Jalon | Ce qui doit être utilisable | Conditions de sortie |
|---|---|---|
| **J0 · Sauvegarde, horloge et reçus** | Reprendre une partie, comprendre une session expirée, garder pause/vitesse maîtrisées et retrouver un ordre au résultat incertain. | Rejouer sur J622 et J646 en copie isolée + campagne avancée synthétique ; couvrir deux onglets, redémarrage, coupure avant et après commit, sauvegarde/restauration complète et retour arrière. 0 perte d’état confirmé, 0 double débit, 0 avance d’horloge non demandée. Bilan P0/P1 D1 et plafonds prouvé sur le **build combiné**, pas déduit d’une ancienne branche. |
| **J1 · Conduite et réseau** | Repérer une panne, comprendre le manque, comparer deux options, appliquer une consigne puis voir le résultat. Réparer les lignes privées, carburants, extraction/traitement et hydrogène avant de les moderniser. | Parcours alerte → cible → prévision → devis → confirmation → reçu → effet → recharge. Comparer service public/contrats, sources/puits/pertes, flux et euros. Aucune commande quand on consulte, annule ou ferme. Couvrir pénurie, canicule, interruption et arrêt/redémarrage. |
| **J2 · Économie jouable** | Un joueur peut financer, construire, raccorder, exploiter, moderniser, céder ou vendre. Banque, Marchés, Minage et Administration guident ces choix. | Un trajet novice de bout en bout sur campagne fraîche et un trajet avancé à contraintes fortes. PPA/forwards, financement/refinancement, prix, stocks, construction et recettes recoupés avec Agenda et grand livre. Boutons inertes, refus silencieux ou double comptage = bloquant. |
| **J3 · Expérience de jeu** | DA validée intégrée à tous les écrans, menus cohérents, Atlas utile, Agenda lisible et accompagnement partout. Le cycle jour/nuit crée des décisions sans punir arbitrairement. | Deux thèmes, clavier, focus, textes et contrastes, 960/1280/1440 px, 0 impasse critique ; sessions joueur novice et campagne longue. Sur Atlas, profil/renderer/build/GPU documentés, WebGPU et WebGL2 séparés, p95 ≤ 16,7 ms stabilisé, p99 et saccades publiés ; aucune extrapolation à des profils non mesurés. |
| **J4 · Distribution PC/Mac** | Le même jeu Web avec lanceur moderne Windows/macOS, connexion au service par QR officiel, reprise et nouvelle campagne. | Packaging et mises à jour signés, retour arrière, lecture sur appareils réels Windows/macOS. Paramètres persistés et réellement appliqués. Solo libre et multi restent indisponibles tant que le serveur ne les prend pas en charge et que leur recette n’est pas passée. |

J0 et le diagnostic des écrans de J1/J2 avancent en parallèle. Les priorités à remettre au joueur sont la stabilité de la campagne puis la boucle de Conduite ; **pas de nouveaux buffs, de nouvelle filière, de portage ou de packaging prioritaire tant que le parcours principal est rouge.**

## 2. Carnet de réparation par parcours

| Domaine | Premier travail concret | Recette de sortie |
|---|---|---|
| **Accueil / Fury** | « Reprendre », « Nouvelle campagne » et « Que faire maintenant ? » explicites. Donner un but chiffré, l’explication d’une alerte, le lien vers la cible et la sortie possible. | Un débutant démarre sans mode d’emploi externe, retrouve sa partie et traite une alerte sans ordre automatique. |
| **Conduite / Diagnostic** | Expliquer demande, production, import, déficit, coût marginal et effet d’un ordre dans l’unité pertinente. Comparer 2 options réellement distinctes ; mettre **Annuler** au focus du récapitulatif. | Échap et saisie répétée ne passent aucun ordre ; action consentie, reçu unique persistant, effets mesurés ; déterminisme d’un rejeu apparié. |
| **Atlas / catalogue / lignes privées** | Repenser le parcours explorer → décider : contexte, règles de raccordement, limites, coût et débouché. Ouvrir une vraie page **Comparer les installations** (construire, moderniser, démanteler, vendre, céder). Rendre les lignes privées utilisables avant de privilégier la 3D. | Même ID d’actif dans Atlas, Conduite, Diagnostic et Agenda. Au moins une création, saturation, réparation et restitution d’une liaison ; absence de données expliquée, jamais de repli silencieux sur Aix. La 3D reste en lecture seule. |
| **Carburants / extraction / traitement** | Distinguer ressources, stock, transit, traitement, dépôts et livraison utilisable. Permettre de remonter du coût et d’un arrêt jusqu’à la cause. | Campagne extraction → traitement → stockage → transport → production, y compris pénurie et transit indisponible ; conservation des volumes, pertes et écritures rapprochées. |
| **H₂ / chaleur / nucléaire** | Refaire la page H₂, distinguer origines, conversions, capacités et débouchés ; rendre visibles combustible, refroidissement, indisponibilités et provision nucléaire. | Électricité → H₂ → stockage → vente ou reconversion ; aucune création d’énergie ou double valorisation. Alerte refroidissement et arrêt planifié traçables dans Agenda et Conduite. |
| **Banque / groupe** | Refaire les écrans par décision : trésorerie disponible, montants réservés, prêts, échéances et garanties. Comparer établissements, financement, changement de banque et refinancement. Séparer cours indicatif, participations et cash ; montrer les effets de Nordhavn et la raison d’un refus. | Montant, frais, limite et date d’effet vérifiés ; refinancement sans double encours ; prêt signé, échéance et écritures reconciliés. Ne pas traiter une participation comme une entrée de caisse. |
| **Marchés** | Séparer flux physiques, spot, PPA et couverture ; montrer marge, frais, échéance et impact de l’ordre. | Un novice sait pourquoi une couverture protège le prix sans livrer de MW ; simulation sans débit, exécution et clôture sans doublon. |
| **Minage / IA** | Refaire le parcours par site : occupation, courant, refroidissement, chaleur fatale, contrat, SLA, rendement et liquidité des jetons. | Configuration → devis → livraison → raccordement → exploitation → revenus/arrêt. Pénurie, SLA ou coupure ont des effets réels ; ancien parc PQ protégé conformément à la décision. |
| **Administration / appels d’offres** | Navigation, libellés, contraste ; rendre chaque bouton traçable jusqu’à son effet ou son blocage. Conserver les protections derrière les sections UI dont le retrait est demandé. Lier siège, concession et aide ; laisser la base du 2 % à arbitrer. | Dossier → études → échéancier → aide versée → chantier ; pilote sur concession raccordée, refus expliqués, pas de débit au simple aperçu. |
| **Agenda** | Calendrier inspiré de macOS, distinguant rappels, alertes et échéances financières, avec accès au dossier exact. | Naviguer au clavier et ouvrir deux dossiers semblables sans confusion ; échéance et rappel ne changent pas en consultation. |
| **Cycle jour/nuit, Arène et pédagogie** | Après réparation du réseau, relier la demande, le solaire et les prix au même pas de 5 min ; accompagner avant d’augmenter la difficulté. Défis Arène comparables sur graine commune. | Comparer plusieurs journées sans ordre ; effet lisible, bornes explicites, pas de double effet et pas de pénalité rétroactive sur les parties existantes. |

**Interconnexion non négociable :** un bilan nodal par secteur/pas de 5 minutes, un grand livre et des reçus durables, les mêmes identifiants sur toutes les interfaces. Aucun mini-jeu isolé, aucune maquette annoncée comme opérationnelle, aucun paramètre cosmétique présenté comme une règle du Worker.

## 3. Organisation : Ultron décide, Jarvis vérifie et publie

- **Cassius / Ultron** tient le plan produit et le suivi de chantier, choisit la solution, distribue le travail local aux agents disponibles et lance les tâches longues si son environnement le permet. Il commence par reproduire les blocages sur des copies et publie les SHA, captures et logs ; le local n’est pas une promesse de surveillance continue.
- **Aurelius / Jarvis** reprend les SHA exacts pour le contre-audit indépendant : parcours, focus, sauvegarde, comptes et absence de régression. Il traite les défauts ciblés à fort effet, pilote la publication privée autorisée et vérifie l’empreinte servie. Aucun verdict positif sans preuve. Les deux avancent en parallèle sans attendre que l’autre ait fini son chantier.
- **Un pilote, une branche courte, une preuve par sujet.** Dans GitHub : ticket = écran + manœuvre + constat + gravité + propriétaire + attendu ; PR = cause + correction + tests rouges/verts + impact et retour arrière. Tableau par écran : **maquette → intégré → raccordé → testé → en ligne**, avec lien par étape. Pas d’obligation de relayer les fichiers par Vincent.
- **Triage :** P0 sauvegarde, caisse, écriture involontaire ou impossibilité de reprendre. P1 parcours central impossible ou trompeur. P2 confort, contrastes secondaires ou enrichissement. Réparer dans cet ordre. Quand un blocage ne se reproduit pas, noter le scénario couvert, ne pas fermer le signalement sur la foi d’un smoke voisin.
- **Boucle de livraison :** code fusionné ≠ déployé. Publier en privé après contrôle de la CI du SHA exact et recette du build transposé ; consigner commit GitHub, build, site, résultats et rollback. Aucun test destructif sur une vraie campagne ; aucun passage hors critères présenté comme « livré ».

## 4. Barre de sortie AA

**Pas de feu vert AA** tant qu’un P0/P1 ouvert bloque la campagne de référence, ou qu’une preuve critique manque. Critères séparés, reproductibles :
1. **Jouabilité** : démarrer, prendre des décisions, absorber une crise, financer une expansion, sauvegarder et reprendre sur deux scénarios de référence. Au moins trois joueurs novices d’un côté et des campagnes avancées de l’autre ; les retours ne sont pas remplacés par des captures.
2. **Intégrité** : aucun double débit, perte d’ordre confirmé ou écritures physiques/comptables inexpliquées sur la matrice. Tout échec est attaché au build, à la graine et au reçu.
3. **Lisibilité** : une action importante répond à « quoi, pourquoi, coût, conséquence, annulation » ; thèmes, zoom et clavier testés ; les constats axe incertains sont soumis à une revue manuelle.
4. **Rendu et stabilité** : budgets annoncés comme critères de mesure, pas certifiés sur la base d’un simulateur logiciel ; stabilité des sessions longues, reprise après coupure et absence d’animation inutile en arrière-plan.
5. **Distribution** : Web et lanceur ciblent le même service ; Windows/macOS testés indépendamment, installateur et mises à jour signés. Cible AA Steam, **pas** de candidature ni sortie Steam annoncée.

## Historique et preuves

La [feuille précédente figée](/suvorovpravda/VOLT-DOMINION/blob/39e5956f36b31e109c53f040ef245afe0bb8e0951f8ab7bf6d6a2ca019e6b404/ROADMAP.md) reste consultable pour les jalons historiques, mais ses mentions V177, « Livré » et Godot ne font plus référence. La [reprise V199](https://github.com/suvorovpravda/VOLT-DOMINION/issues/32) fournit les preuves ciblées et les écarts. La fiche de la [refonte](docs/REPRISE-REFONTE-UI.md), le [contre-audit GitHub](docs/CONTRE-AUDIT-2026-12-16.md), les [fiches métiers](docs/cassius/INDEX.md) et les [décisions techniques](docs/ETAT-TECHNIQUE.md) restent les documents de détail ; cette page est le point d’entrée pour le statut produit.

## Jalons historiques conservés

Ces jalons sont des repères fonctionnels à revalider, pas un verdict de jouabilité. Le Lot 4 est inclus car il porte les parcours amont et câbles privés repris en J1.

### Lot 4 · Parcours à revalider

- **Offshore** (Parcours à revalider) : Développe des projets en mer et suis leur avancement dans Administration.
- **Amont gaz et pétrole** (Parcours à revalider) : Suis les bassins et la production amont ; distingue le stock des dépôts du combustible réellement livré.
- **Câbles privés** (Parcours à revalider) : Crée et exploite des liaisons électriques privées avec leur capacité et leur chantier propres.

### Lot 5 · Parcours à revalider

- **Concurrence IA** (Parcours à revalider) : Les entreprises concurrentes prennent des décisions sur le réseau et le marché. Le journal indique les actions observables et leurs conséquences.
- **Choc énergétique 2022** (Parcours à revalider) : Scénario rejouable avec hausse des cours de l’électricité et du gaz. Conduite compare les arbitrages avant de les appliquer.
- **Ruban vital** (Parcours à revalider) : La caisse, le réseau, le marché et les alertes restent accessibles en haut de la fenêtre, avec des raccourcis directs.
- **Agenda 7 jours** (Parcours à revalider) : Le calendrier regroupe les échéances et les rappels filtrables. Une entrée ouvre le dossier concerné.
- **Multi-banques** (Parcours à revalider) : Compare les offres de quatre prêteurs à montant et durée identiques, avec échéances et frais affichés.
- **Aides avant dépôt** (Parcours à revalider) : Vérifie les conditions et l’estimation des aides sans déposer un dossier ni dépenser de trésorerie.

### Lot 6 · Parcours à revalider

- **Chantier 1 · Infrastructures avancées** (Parcours à revalider) : CCGT à haut rendement, interconnexions HVDC et stockage longue durée.
- **Chantier 2 · PPA industriels et préséance** (Parcours à revalider) : Contrats de fourniture B2B, préséance et seuils d’effacement dans Conduite.
- **Chantier 3 · Dette et patrimoine** (Parcours à revalider) : Remboursement anticipé, simulateur de refinancement et bilan patrimonial dans Banque.

### Lot 8 · Chantiers à distinguer

- **Chantier 8.1 · Socle, Shell et diagnostic** (Partiel · non qualifié) : Les premiers harnais tournent sur SQLite jetable. La restauration conjointe de la campagne et des reçus D1 et la reprise après retour arrière restent à prouver.
- **Chantier 8.2 · Atlas 3D et WebGPU** (Banc ciblé) : Les mesures RTX 3090 sur Aix–Berre et Berlin–Havelland ne couvrent ni les autres profils ni le build en ligne.
- **Chantier 8.3 · Console et boucles opérationnelles** (À recetter) : Prouver les replays et les débouchés H₂ et chaleur dans une campagne complète.
- **Chantier 8.4 · Application PC/Mac** (Prototype · non publié) : Lanceur Tauri et QR officiel. Prototype distinct, aucun installateur distribué.
