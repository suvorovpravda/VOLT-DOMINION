# VOLT DOMINION
## Dossier produit et projet

**Simulateur de stratégie économique et énergétique · version jouable navigateur · cible PC/Mac**  
**État du projet : 11 décembre 2026 · V169 web privée · dossier de travail, pas d’annonce commerciale**

**Périmètre du dossier :** description produit, décisions de conception et critères de recette. Aucun prix du jeu, engagement de dépense, publication sur boutique ou ouverture du PvP n’est autorisé par ce document.

### Le jeu en une phrase

Développer un groupe énergétique européen, choisir où investir, transformer la météo et les marchés en décisions concrètes, puis faire tenir cette stratégie sur une campagne longue face à des concurrents IA.

### Le lien entre l’idée et le jeu

Le joueur ne choisit pas simplement une centrale ou une cryptomonnaie : il arbitre entre emplacement, coût du raccordement, financement, prix de vente, risques et calendrier. Un site favorable à l’éolien peut coûter cher à desservir ; une production rentable sur le papier peut souffrir d’un réseau saturé ou d’un permis tardif ; un atelier de minage n’a de sens que si son électricité est assez compétitive. La carte doit aider à expliquer ces écarts avant que le joueur s’engage.

**Priorité : faire de l’Atlas un poste de décision.** Un marqueur doit mener à une comparaison ou à une action : examiner un secteur, comparer des villes, installer un siège à la création d’une partie, ou décider d’un investissement dans une zone déjà exploitable. Consulter une autre région ne signifie pas pouvoir y construire : la portée réelle du bouton doit rester claire.

### Lecture rapide · état réel au 11 décembre

| Statut | Version et périmètre | Preuve / limite |
|---|---|---|
| **LIVRÉ** | [V169 web privée](https://mistral-grid.vdesaboulin.chatgpt.site), mise en ligne à 16 h 35 (Paris). Reçus et liens Banque/Agenda, retouches de l’Atlas et du Dock, Fury, mécanismes de minage ciblés. | Hébergeur : publication confirmée, propriétaire seul. Partie témoin V168 → V169 → V168 : neuf postes lus, aucun changement des octets sauvegardés, de la caisse, du tick ou de la révision. Ce test n’est pas une recette de la campagne réelle. |
| **EN COURS** | Parcours achevé sur copie uniquement : reçu Banque → chantier puis retour page Dépenses (`e40353f694529066`), et premier devis Calcul GPU visible + lien direct Farming Chia (`f060a7e5d0e2f9d8`). | Chrome sur copies jetables : deux liaisons de 2 777 000 € ouvrent des dossiers distincts ; un devis GPU de 10 760 € crée une baie témoin, avec délai de 12 h. **Non publiés**. |
| **EN COURS** | Client Godot 4 natif PC/Mac : prototype d’Aix, pont avec la simulation JavaScript, lanceur et packs signés testés localement. | Pas de distribution native ni de relevé Forward+ confirmé sur un vrai poste Windows et sur Mac. Ne pas confondre le pilote natif et la V169 web. |
| **À FAIRE** | Reprendre les défauts remontés en jeu, recetter les mises à jour sur des scénarios représentatifs et retester les suites Python Fury/Échap. | Les parcours Chrome ciblés ne sont pas une exécution des deux suites Python. Chromium manque sur le poste de test automatisé ; premier téléchargement refusé. |
| **FUTUR** | PvP, pilote externe, Steam, Android et extensions géographiques. | Aucun engagement ni feu vert commercial. |

### Retour réel du joueur sur V169 · priorité de reprise

Le 11 décembre vers 16 h 59 (Paris), Vincent a signalé que la V169 ne répondait pas à ses attentes. Les points suivants sont ouverts, même si d’autres scénarios du même écran sont passés sur une copie :

1. **Minage et calcul GPU** : Implantations, Portefeuille, Pools & calcul, Marché du matériel et Calcul GPU manquent d’actions comprises ou adaptées à sa partie. Clarifier ce qui limite les sites et les installations, et concevoir plusieurs implantations lorsque la filière s’y prête. En copie V169, le catalogue GPU était sous trois sections et aucun contrat n'était accessible sans baie en service. Le changement de ce premier parcours est validé sur copie, pas sur sa partie. Le nouveau lien Chia ne transforme pas le stockage en système multi-installations. Reproduit sur le moteur V169 : sans centrale, raccordement ni marché électrique, le kit 1 To a produit un plot et comptabilisé 0,413 kWh après 80 ticks ; ajouter un second kit de même taille est refusé (seules les extensions 4 To et 16 To sont proposées). Fonds, réseau et capacité du site doivent gouverner le farming ; ouvrir ou fermer l’écran doit rester sans effet.
2. **Atlas, prospection et 3D d’Aix** : prospection signalée non fonctionnelle ; le message « Partie · suivi actif » explique la simulation mais ne donne pas une action claire. Comparer les routes Europe et Aix, les fonds, les sélections et les interactions dans une campagne représentative. Le banc 3D d’Aix et ses modèles n’ont pas été remplacés dans la V169 ; les retouches de l’Atlas ne valent pas une refonte du rendu.
3. **Conduite quotidienne** : simplifier Raccordements et améliorer Dépôts ; l’Agenda n’a pas encore le niveau d’un calendrier macOS ; fonctions bancaires, offres propres à chaque établissement et parcours investisseur restent peu lisibles selon Vincent. Le comportement des comptes offshore est signalé absent ou défaillant ; à reproduire uniquement comme mécanique fictive.
4. **Vie du jeu** : rendre les Fury utiles à la décision, identifier la fonction que Vincent dit avoir perdue (libellé non confirmé) et mesurer la réaction des concurrents. « IA présente » ne suffit pas : une campagne témoin doit montrer les initiatives, les conséquences pour le joueur et le niveau de défi.

**Ordre de reprise :** déclencheurs Minage/GPU et installations multi-sites ; prospection et actions Atlas ; puis Raccordements/Dépôts, vrai calendrier, Banque et concurrence. Travailler en copies, enregistrer l’action exacte et son résultat, et ne déclarer jouable qu’un parcours effectivement vérifié. Aucun déploiement supplémentaire à ce stade.

## 1. État du projet

*Les lots du 9 décembre ci-dessous sont des jalons historiques, pas une affirmation de recette de la version actuelle.*

| Statut | Périmètre | Niveau de validation |
|---|---|---|
| **LIVRÉ** | Site privé ; sauvegarde serveur ; campagne solo contre IA ; difficulté et choix du financement ; huit villes de départ et cinq formules immobilières pour le siège, dont l’achat du bâtiment sur terrain loué. | Déploiement de la version stable confirmé. |
| **LIVRÉ** | Production électrique, dont solaire et éolien, stockage et raccordement ; choix régionaux ; exposition aux conditions météo historiques ; bourses énergie, actions, crypto et CO₂ ; banque et dossiers financiers. | Suites moteur, API et rendu exécutées pour la version stable ; équilibre de long terme à approfondir. |
| **LIVRÉ** | Dossiers avec la mairie ; chantiers et mise en service distincts ; hangars et minage simulé ; incidents d’intégrité et sanctions pouvant aller jusqu’au tribunal ou à une amende. | Mécaniques en production privée ; les suites ne valent pas recette de toutes les combinaisons. |
| **LIVRÉ** | Tutoriel par étapes, relisible sans modifier la partie ; wiki ; veille plafonnée et pause de sécurité sur certaines alertes critiques. | Campagne toujours confrontée aux IA, avec ou sans tutoriel. |
| **LIVRÉ** | Atlas nord en haut en Mercator, relief et tracés Natural Earth, Plan IGN en France, zoom molette/pincement, déplacement et recentrage, huit sièges, calques vent/solaire/demande/prix/concurrence, comparatif à trois sites, accès direct aux décisions locales. | Diffusion privée confirmée. Cinq suites automatisées validées ; zoom, sélection, comparatif et bascule IGN vérifiés dans Chrome sur une copie de recette. |
| **LIVRÉ** | Nouvel écran d’accès ; Atlas au premier plan ; trois portails bancaires, registre CO₂ institutionnel, Arène électrique (France, Belgique, Allemagne–Luxembourg, Espagne), libellés plus immersifs. Audits par décision : honoraires annoncés et débités, plus coûteux si répétés. | Contrôles de rendu et d’API. Portail Méridienne, Arène et ouverture de la Radio observés dans Chrome. Les cotations extérieures ne donnent pas de droits de négociation dans une zone non raccordée. |
| **LIVRÉ** | Radio Spotify facultative : ouvrir le lecteur web officiel ou charger, à la demande, un lien public pris en charge. | Ouverture volontaire vérifiée sur la copie de recette. Ni test sur un compte Spotify personnel ni promesse de lecture intégrale ou automatique. |
| **LIVRÉ** | Dossiers consultables par étape, créneau prioritaire persistant, devis de minage (quantité, profil, refroidissement et énergie), appels d’offres à rotation, achats/cessions d’actions et courbes, trois opérateurs crypto. | Essais API/moteur et vérification du dossier pendant une actualisation Chrome ; la rentabilité proposée n’est pas garantie. |
| **LIVRÉ** | Accueil, menu Échap et point de reprise, tutoriel/wiki, conseillers par institution, veille 6/12/24/48 h et observatoire de données réelles séparé de la campagne. | Menu Échap et observations datées contrôlés dans Chrome sur copie. Les boutons de sauvegarde et de chargement utilisent le même état serveur, pas des emplacements multiples. |
| **VERSION WEB · LOT DU 9 DÉCEMBRE** | Accueil entreprise et commandes clavier F1 à F12 avec alternatives lettre, navigation retour, assistantes distinctes et portraits agrandis au survol, relief local et comparatif automatique. Suivi des travaux et du raccordement manuel. | Accueil, dialogue au survol, IGN, comparatif et retour navigateur vérifiés sur une campagne de recette. |
| **VERSION WEB · LOT DU 9 DÉCEMBRE** | Financement des dossiers, délais et reçus, suspension encadrée du crédit, hébergement Finlande et profils de minage, portails de marché distincts, quatre familles de chocs politiques ou militaires fictifs. | Moteur et API vérifiés. Pas de retour joueur sur l’équilibrage de campagne longue à ce stade. |
| **VERSION WEB · SALLE DES BAIES** | Plan de hangar, choix d’emplacement, devis sans achat automatique, plans réutilisables, démarrage et pause groupés. Seuil de rentabilité électrique comparé au prix du secteur. | Tests moteur et API ; actions groupées, enregistrement du plan et emplacement vérifiés sur campagne de recette. Raccordement toujours manuel. |
| **VERSION WEB · PROJETS ET FINANCE** | Chaque lot ASIC dispose de son poste, y compris chez un hébergeur ; l’hydraulique reste un dossier distinct. Crédit sur ligne accordée sans justificatifs ; places de marché et contrats lisibles. | Recette Chrome sur copie : trois lots sans hangar ; tirage de 500 k€ ; signature de contrats, couverture et cession d’un bloc VoltAzur sans prix de revient historique. |
| **VERSION WEB · CONDUITE ET RACCORDEMENTS** | Diagnostics de production, incidents simulés, stockage distinguant MW et MWh, raccordements manuels ou clé en main facultatif. Tracé siège–secteur avec postes, 100 km standard / 200 km haute tension. | Refus d’un tronçon trop long contrôlé côté serveur ; tracé accepté en haute tension, devis et poste affiché sur l’Atlas vérifiés sur copie. |
| **EN COURS** | Validation après retours joueur : cohérence des tarifs, densité des écrans et confort sur PC et au toucher. | Vérification ciblée effectuée ; élargir aux parties longues et aux conditions de réseau dégradées. |
| **À FAIRE** | Recette indépendante ; équilibrage ; accessibilité ; récupération et exploitation sécurisées ; revue des licences et préparation d’un paquet publiable. | Critères de passage en section 6. |
| **FUTUR** | PvP réellement synchrone et persistant, plusieurs joueurs et comptes, sans pauses ; extensions géographiques éventuelles et candidature éventuelle à Steam. Le prototype natif PC/Mac est en cours de validation, séparément. Android n’est pas le chantier prioritaire. | Rien de cela n’est présenté comme disponible. Les plateformes et l’extension du jeu exigent une décision séparée. |

## 2. Expérience visée

**Pilotage :** le projet privé VOLT DOMINION regroupe le suivi. Aurelius coordonne les lots, les tests et les publications privées. Le dépôt du site versionne le code ; aucun second dépôt GitHub n’est nécessaire à ce stade.

### Références PC et choix de conception

- **Energy Manager (Trophy Games, référence Android de Vincent) / Transport Fever 3 :** étendre son réseau et prévisualiser le tracé, sa capacité et son coût. Les avis orientent deux décisions : la distance doit avoir un coût lisible et l’attente ne doit pas être le cœur de la progression.
- **Power Network Tycoon / Power to the People :** liaisons, contraintes du réseau et climat. Ne pas rendre le raccordement automatique.
- **Offworld Trading Company / Victoria 3 :** économie concurrentielle et écarts entre régions. Reprendre les effets des décisions sur les marchés, pas le cadre martien ou historique.
- **The Capitalist / Crypto Miner Tycoon Simulator :** audit préalable, montage financier et choix du matériel. Pour le minage, garder les choix de matériel et de refroidissement, mais supprimer les réglages répétés grâce aux plans et actions groupées. Le rendement se compare au coût du courant, à la revente et au stockage.
- **Crusader Kings III / FailyOS :** garder la campagne longue et le jeu de portails, sans réutiliser leurs interfaces ou leurs assets.

**Test de design prioritaire :** montrer pourquoi un coup de froid peut faire grimper le prix pendant que les revenus baissent sur une ligne saturée. Faire comparer trois solutions chiffrées : passer le minage à l’arrêt, acheter au réseau ou investir dans une liaison.

### Chocs mondiaux

Le recul des livraisons de gaz à l’Europe en 2022 après l’invasion russe de l’Ukraine, la hausse de prix qui s’est propagée à l’électricité et les congestions documentées servent d’étalon économique, pas de scénario militaire. Sources : AIE (crise énergétique de 2022) et ACER (congestion sur les marchés du gaz en 2022).

**Campagne :** embargo fictif, crise armée perturbant les livraisons, blocage politique des échanges ou accord qui détend le gaz. Le choc suit une durée simulée, s’atténue et touche chaque zone différemment. Le bulletin distingue le prix de campagne du repère historique. Les dates et les chiffres historiques ne sont pas remplacés par les événements du jeu.

**À faire :** reconstitution jouable spécifique de 2022 ; recalibrage des amplitudes, de la fréquence et des effets cumulés ; scénarios sur les contrats existants, les quotas et le minage. Pas de données géopolitiques injectées automatiquement à ce stade.


### Cinq principes de conception

1. **Les conséquences sont lisibles.** Un prix, un coût d’accès ou un quota doit pouvoir être relié à une décision. Avant l’action : ce qu’elle engage. Après : un résultat intelligible et une trace au journal.
2. **Le territoire change la stratégie.** Météo, demande, accessibilité et réseau varient. Comparer des possibilités, pas empiler des indicateurs impossibles à interpréter.
3. **Le réel donne l’échelle ; la fiction donne la liberté.** Des repères géographiques et historiques crédibles ; des entreprises, monnaies, juridictions de jeu et scénarios économiques traités comme une simulation. Pas de transaction ou de paiement réel dans les marchés du jeu.
4. **L’apprentissage reste disponible.** Une partie peut se lancer sans tutoriel ; chaque étape peut se relire plus tard. Le wiki explique les règles sans remplacer l’observation du poste de contrôle.
5. **Une campagne se construit dans la durée.** Le joueur doit pouvoir revenir, comprendre ce qui a changé et reprendre la main. Une mauvaise décision doit être risquée, mais pas systématiquement irrécupérable.

### Boucle principale

**Observer → comparer → financer → autoriser → construire → raccorder → exploiter → réinvestir.**

- **Observer :** carte de l’Europe et du secteur, prix, météo, demande, concurrents, limites d’import et d’export.
- **Comparer :** trier les zones ou techniques par conditions de production, logistique, budget et délai ; lire l’effet sur les marges et sur la sécurité d’alimentation.
- **Préparer :** déposer un dossier, engager le financement, répondre à la mairie si nécessaire et organiser le chantier. Voir ce qui est bloquant, ce qui dépend d’un délai et ce qui nécessite une décision.
- **Mettre en service :** lancer et suivre le chantier ; raccorder puis démarrer les installations qui l’exigent. La présence physique d’une ferme ou d’une centrale ne vaut pas production.
- **Exploiter :** surveiller les coûts, piloter stockage et transferts, couvrir ses engagements ; signer ou renoncer à une opération de banque, de marché ou de minage.
- **Réinvestir :** utiliser les résultats pour consolider le réseau, diversifier la production ou développer le groupe, notamment via l’investissement en actions et les opérations d’entreprise permises par la campagne.

### Règles de raccordement en vigueur

Deux objets sont distincts : la liaison entre le siège et un secteur, puis le câble de chaque ouvrage. Le planificateur chiffre les tronçons, les postes et les travaux avant engagement. L’Atlas dessine ensuite le tracé et les postes. Les limites de 100 km standard et 200 km en haute tension sont des conventions de jeu, pas des normes techniques. La capacité des nouvelles liaisons est utilisée par les mécanismes existants d’allocation de stockage et de minage ; il ne s’agit pas d’un calcul de flux complet générateur à générateur. La haute tension augmente coûts et capacité. Les liaisons directes entre ouvrages et les réseaux interrégionaux à plusieurs sources restent à développer.

Le forfait clé en main (trois fois le coût manuel restant plus 350 k€) enchaîne les travaux déjà possibles sans supprimer délais ni essais, et ne démarre rien après livraison à la place du joueur.

Changer de fenêtre ne déclenche plus une veille. La campagne maintient sa vitesse tant que le navigateur transmet sa présence ; une suspension de l’onglet de plus de 95 secondes peut déclencher une pause après rattrapage. Les alertes de sécurité et la veille volontaire restent distinctes.

### Boucles secondaires

| Système | Décision à rendre intéressante | Retour attendu |
|---|---|---|
| **Atlas** | Quel lieu mérite l’étude ou l’investissement ? | Repères clairs, comparaison, justification de l’avantage, accès au bon écran. |
| **Électricité et stockage** | Produire, acheter, exporter, stocker ou décharger ? | Puissance disponible et demandée, état de la charge, capacité de liaison mobilisée. |
| **Banque et financement** | Choisir un partenaire, une dette et un engagement acceptables. | Coût, échéances, capacité de crédit, risques et réponse intelligible à un dossier. |
| **CO₂** | Arbitrer entre source d’énergie, quotas et exposition aux coûts. | Impact sur le registre carbone et les résultats, dans les conventions du scénario. |
| **Minage** | Choisir un local ou un hébergeur, du matériel, une alimentation et un débouché ; conserver ou vendre la production. | Rendement et coût prévisibles, risques explicités, décision argumentable. Les actifs restent virtuels. |
| **Collectivités et conformité** | Répondre à une demande, accélérer ou attendre ; traiter un litige sans mettre le groupe en péril. | Décision motivée, documents attendus, sanction éventuelle et possibilité de reprendre la campagne. |

## 3. Guide rapide du joueur

1. **Commencer par les conditions de départ.** Mettre côte à côte ville, difficulté, banque, financement et type de siège. Le bail, l’achat immobilier ou la domiciliation n’immobilisent pas le même capital. Ne pas confondre ville du siège et terrain disponible pour construire.
2. **Ouvrir l’Atlas.** Repérer les zones que l’on peut développer, observer la concurrence et comparer les conditions aux différentes échelles. Vent et soleil sont deux potentiels distincts, et une bonne ressource ne supprime pas le coût d’accès.
3. **Financer un premier projet adapté à la trésorerie.** Estimer travaux, transport, raccordement et délai avant de payer. Suivre le dossier jusqu’aux autorisations et à la mise en service.
4. **Tenir la première période d’exploitation.** Vérifier besoins du réseau, achats et ventes. Le stockage décale l’énergie : il n’en crée pas. Préserver des réserves pour une variation de demande, de prix ou de production.
5. **Se diversifier avec intention.** Le minage engage de l’électricité et des immobilisations ; les actions et les quotas répondent à d’autres risques. En terrain inconnu, revenir à la leçon ou au wiki plutôt que tester avec toute la trésorerie.
6. **Suspendre ou reprendre proprement.** Avant de laisser la veille active, vérifier les échéances et les postes à risque. La veille avance lentement pendant 6, 12, 24 ou 48 heures réelles. Elle n’évite ni les charges ni les échéances ; une alerte critique peut mettre la campagne en pause.

## 4. Interface, architecture et données

### Interface

- **Accès et lancement :** écran d’authentification distinct du menu de campagne. Résumer le contrat initial avant validation. Une campagne en cours reprend sans repasser par les choix de départ.
- **Atlas :** vues Europe, France et secteur ; même géographie, décisions de portée différente. Actions et informations dans une fiche latérale. Ne pas dépendre du fond IGN pour afficher les repères ou accepter un clic.
- **Interfaces spécialisées :** banque, carbone, marchés et exploitation ont leur vocabulaire et leurs hiérarchies visuelles. La cohérence vient des mêmes conventions d’état et d’action, pas d’un habillage identique partout. Au début du poste, la conseillère présente la situation et répond à des questions courantes. Le joueur peut replier le dialogue pour libérer l’écran.
- **Audio facultatif :** le jeu ne conserve ni identifiant Spotify ni lien. Une action explicite ouvre Spotify dans un autre onglet, ou permet de charger un lien compatible dans le lecteur intégré. Spotify peut reconnaître sa propre session ; le jeu n’impose pas une nouvelle authentification. La lecture peut se limiter à un extrait selon Spotify et le navigateur. [Documentation Spotify pour les lecteurs intégrés](https://developer.spotify.com/documentation/embeds/tutorials/troubleshooting).

### Architecture actuelle

**Jeu web privé → interface responsive → API et moteur de simulation côté serveur → état de campagne sauvegardé.** L’interface envoie des commandes et lit des états ; le serveur reste l’autorité pour les actions, soldes, échéances et sauvegardes. L’accès inclut l’authentification à deux facteurs. Les paiements, comptes et monnaies internes n’envoient aucune transaction réelle. Spotify reste un service extérieur, facultatif et chargé seulement sur demande.

Ce socle convient à la campagne privée solo, mais ne constitue pas un backend multijoueur. Le PvP nécessiterait une gestion de plusieurs comptes, une horloge partagée, des ordres concurrents, un journal autoritaire et un mécanisme de reprise après déconnexion sans avantage exploitable.

### Traçabilité des données

| Famille | Nature | Ce que le joueur doit comprendre |
|---|---|---|
| Cartographie | Fond géographique, contours, relief et repères ; Natural Earth pour le nouveau fond, IGN en option dans la couverture française. | Une limite ou une route représentée ne garantit ni un droit d’implantation ni un coût réel. [Conditions Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) · [Géoservices IGN](https://geoservices.ign.fr/). |
| Météo, vent, soleil | Observations ou réanalyses historiques et indicateurs dérivés ; le rejeu utilise 2025 lorsqu’il est indiqué. | La campagne rejoue des archives. L’observatoire, distinct, affiche des conditions météo modélisées et datées, l’altitude, le prix publié et la charge nationale lorsqu’ils sont accessibles. Il ne modifie pas la simulation. L’hydraulique n’est pas la mesure d’un barrage. |
| Prix et séries de référence | Rejeu ou repères historiques, transformés selon les règles économiques du jeu. | Les ordres, soldes et actifs de jeu sont simulés. Les marchés d’actions ont des cours et des gains/pertes calculés ; les trois opérateurs actifs numériques ont leurs propres frais et plafonds. |
| Règles de jeu | Coûts de chantier, comportements IA, conditions de financement, réputation, procédures fictives et rythme de campagne. | Ces valeurs sont des hypothèses de conception à tester, pas des devis ni des reproductions du droit. |

**Avant toute diffusion commerciale :** dresser l’inventaire source par source (droits intégrés ou tiers, licence, attribution, redistribution, usage commercial, versions et modalités de remplacement). La [licence du dépôt de données Coin Metrics](https://raw.githubusercontent.com/coinmetrics/data/master/LICENSE) est **CC BY-NC 4.0**. Faire vérifier le périmètre des données réellement utilisées ; obtenir les droits nécessaires ou remplacer les séries avant une vente. Ne pas supposer qu’un prix nul sur une boutique commerciale règle la question. Vérifier séparément IGN, données énergétiques et météo, musique tierce, dépendances et visuels.

## 5. Versions et niveaux de preuve

| Jalon | État | Preuve et limite |
|---|---|---|
| Prototype et premiers parcours | Historique | Base du simulateur ; ne pas attribuer une date de publication précise sans relevé. |
| Campagne privée stable, 9 décembre 2026 | **Publié et vérifié** | Déploiement privé confirmé, suites automatisées d’API, moteur et rendu ; contrôle navigateur du parcours mairie et de la carte effectué sur une version précédente. |
| Atlas Europe, 9 décembre 2026 à 08 h 16 (Paris) | **Publié et vérifié** | Déploiement privé confirmé ; cinq suites automatisées repassées. Zoom, comparatif, sélection, bascule IGN, Arène, banque et activation volontaire de la Radio contrôlés dans Chrome sur une copie. |
| Atelier & Conduite, 9 décembre 2026 | **Publié et vérifié** | Rejeu du bug « Réduire le délai » en Chrome : le panneau tient pendant un rafraîchissement et l’ordre est accepté. Vérifiés aussi : arrivée des observations météo/prix/charge et ouverture du menu Échap. Suites API, moteur, rendu et tests ciblés marchés/minage/missions/accueil repassés. |
| Atlas & Maintenance, 9 décembre 2026 à 08 h 55 (Paris) | **Publié et vérifié** | Déploiement privé confirmé. Sur copie Chrome : carte agrandie, repères d’actifs, fiche d’implantation, options des dossiers et lecture d’usure. Suites serveur et moteur : vitesses, financement, sorties d’actifs, devis de maintenance, contrôles et conséquences différées. |
| Assistantes de poste, 9 décembre 2026 | **Publié et vérifié** | Douze personnages illustrés et collections fictives. Sur copie : question écrite à la cartographe, tenue en pied, changement de poste et réponse bancaire liée à la partie. Réponses scénarisées en local ; aucun fournisseur de chat ni envoi des questions. |
| Plein écran & Intermédiaires, 9 décembre 2026 | **Publié et vérifié** | Sur copie : bascule du plein écran natif, personnage en pied, passage entre marques et bilan avant dépôt d’un projet. Tests ciblés : refus, compliment, démission, recrutement et confiance sauvegardée. |
| Profils & Collections rebelles, 9 décembre 2026 | **Publié et vérifié** | Douze tenues rebelles distinctes ; comparaison Glamour/Rebelle en galerie. Recrutement Novice, Confirmée et Experte avec l’aisance et les coûts liés. La copie de recette a recruté une novice au minage et vérifié son niveau initial ; la vraie sauvegarde n’a pas été modifiée. |
| Atelier lingerie, 9 décembre 2026 | **Publié et vérifié** | Refonte des deux garde-robes et zoom de la galerie. Références de coupe et de matières documentées ; illustrations et marques du jeu originales. Aucun changement de l’économie ni des profils. |
| V169 Web privée, 11 décembre 2026 à 16 h 35 (Paris) | **Publié, accès propriétaire** | Moteur `e378887d251e519e` ; retour sur V168 testé sur une sauvegarde témoin inchangée. Réserves joueur ci-dessus, pas d’acceptation globale. |
| Parcours Banque et GPU post-V169, 11 décembre | **Vérifiés sur copies, non publiés** | Deux dossiers au même prix et retour au même relevé ; premier devis GPU, commande témoin, délai de livraison et route Chia. |
| Pilote externe et distribution éventuelle | **Non engagé** | Nécessite une validation de diffusion, de propriété intellectuelle, de sécurité, de qualité et de coûts. |

## 6. Feuille de route et critères de passage

### Retours du 9 décembre · suivi de recette

- **Livré : Atlas.** Relief européen plus contrasté, Plan IGN par défaut dans les secteurs français couverts, carte agrandie, coordonnées, relevés ponctuels, altitude et pluie, coûts de transport et de raccordement. Les repères d’ouvrages reflètent la sauvegarde (chantier, raccordement, exploitation, contrôle ou maintenance). La sortie du parc enlève le repère et conserve l’historique. Les lignes sont celles du réseau de secteur, pas des câbles privés entre installations.
- **Livré : rythme et parc.** À ×1, une heure simulée par minute réelle. ×4 et ×16 disponibles ; veille inchangée. Indication d’usure en charge et perte de capacité ; devis atelier local, mainteneur agréé ou constructeur. Contrôles périodiques et sûreté nucléaire fictive : arrêt, frais, redémarrage manuel. Faveur clandestine abstraite avec risque, sanction et suspension différées.
- **Livré : dossiers, minage, banque et marché.** Créneaux Bitcon et mandataire acceptés aussi pour les anciens chantiers ; avis et frais visibles. Configurateur de lots détaillant débit, puissance et refroidissement. Tranche de crédit réellement disponible ; affectation, pièces internes, couverture de dette et décision en mode réaliste. Repères externes datés : électricité, crypto, capitalisation agrégée américaine ; le carbone renvoie aux enchères primaires EEX. Les ordres de campagne n'utilisent aucun flux externe en direct. Grandes illustrations des conseillères et réactions aux résultats.
- **Livré : assistantes de poste.** Portraits grand format et tenues en pied, collections de marques fictives distinctes. Chaque écran de campagne dispose d’un rôle métier, d’un état des lieux, de questions suggérées et d’une zone de texte : la réponse est scénarisée, liée à ce que le joueur peut déjà voir, et peut proposer un raccourci sans passer d’ordre. Les échanges restent dans la mémoire de l’onglet et disparaissent à la fermeture ou à l’actualisation.
- **Livré : plein écran et rendu PC.** Bouton natif dans la barre et dans le menu Échap, sans confondre avec l’agrandissement de l’Atlas. Relief, éclairage, boutons et courbes redessinés avec des techniques web : aucune intégration DLSS. Chaque assistante apparaît en pied par défaut et la galerie regroupe les douze ensembles de marques fictives.
- **Livré : copilotage et relation.** Chaque poste propose une priorité et un raccourci, et les engagements majeurs passent par un bilan de l’assistante avant confirmation. Dans les Installations, le Minage et la Banque, une opération clandestine active le mode rebelle. Un réel échec peut déclencher une bouderie et le refus d’une nouvelle combine. Un compliment rétablit l’humeur, pas l’argent ni la réputation. Les échecs et sanctions peuvent conduire à une démission, avec reprise en manuel jusqu’au recrutement payé. Le risque de tempérament rebelle dépend du recrutement : novice 45 %, confirmée 30 %, experte 15 %. Les frais, le niveau de départ, la tolérance et la profondeur des conseils varient par profil. Les bons résultats réguliers font progresser le niveau et la confiance. En mode rebelle, chaque assistante change réellement d’ensemble ; douze palettes et marques fictives distinctes, comparables avec la gamme Glamour en galerie. Les états sont sauvegardés côté serveur ; le dialogue libre reste local. Correctif vérifié : Ariane répond à une demande combinant humeur et prochaine action et ouvre directement Mes secteurs ; une recette reproduit la phrase réelle du joueur.
- **Livré : réalisme des parures.** Refonte des illustrations avec des pièces distinctes et plausibles : corbeilles ou plongeants à armatures, satin et dentelle, élastiques réglables et jarretelles reliées aux bas. Zoom sur la parure dans la galerie. Références de finition : [dentelle florale de la collection Danse des Sens d’Aubade](https://aubade.com/collections/danse-des-sens), [broderie, guipure et satin jacquard de la collection Wish de Simone Pérèle](https://fr.simone-perele.com/products/porte-jarretelles-noir-wish), [élastiques satinés réglables du porte-jarretelles Signature de Bordelle](https://www.bordelle.co.uk/products/signature-strap-suspender-black). Aucun logo, visuel marchand ni modèle exact intégré au jeu.
- **Correctif des échéances.** Les projets et installations en chantier affichent le jour et l’heure prévus, avec les minutes restant à jouer. Les nouvelles accélérations conservent le gain et les deux échéances ; un intermédiaire sans résultat affiche « délai inchangé ». Les anciens reçus ne sont pas reconstitués. Délais de la sauvegarde et tarifs inchangés.
- **En cours de validation :** prise en main sur le PC de Vincent, lisibilité des ouvrages superposés, durée réelle d'une session et fréquence des entretiens, refus et contrôles. Les tests sur copie ne remplacent pas une partie longue.
- **À faire :** préparer des concessions offshore jouables avec profondeur, distance au réseau et accès portuaire ; séparer l'extraction gaz/pétrole de l'achat de combustibles. Concevoir des liaisons dédiées entre ouvrages et stockage sans les confondre avec le réseau de secteur. Étudier les données et leurs droits avant toute nouvelle source.
- **Futur :** améliorer les vues de quartier hors de la couverture IGN, élargir les implantations et vérifier les droits avant tout usage commercial ou publication. Ni PvP, ni Steam, ni Android ne sont engagés.



### A. Stabiliser l’expérience privée

- Vérifier le déroulé complet : ouverture → choix du siège → fonds → première construction → permis → raccordement → exploitation → sauvegarde → reprise.
- Recetter Atlas au clavier, à la molette et au toucher ; vérifier la conservation du point visé au zoom, l’alignement couche/repères, le comportement hors couverture IGN, la sélection au-delà du marqueur et l’accessibilité d’une liste équivalente.
- Tester les écrans en fenêtre étroite, le focus, les contrastes, les états d’erreur et les opérations qui ne doivent pas être dupliquées si la connexion coupe. Vérifier que l’audio reste muet par défaut, que le joueur peut le fermer et que rien ne contacte Spotify sans action.
- Mesurer les campagnes faciles, intermédiaires et réalistes sur des trajectoires longues : rôle de la dette, marges selon les technologies et les régions, rotation de la concurrence, fréquence des incidents, durée de veille, possibilité de rebond après sanction. Tester aussi les cas extrêmes (trésorerie faible, soldes nuls, attente de permis et alertes qui se cumulent).
- Préparer un traitement documenté de la récupération d’accès et de l’administration : responsabilités, contrôle d’identité, sauvegarde et restauration, unicité des commandes, vérification des accès anonymes et des mutations sensibles. Pas de contournement de la vérification existante ni de secret dans les journaux.

### B. Décider de la distribution, sans présumer d’une publication

1. **Décision préalable :** rester privé, ouvrir un pilote fermé ou préparer une commercialisation. Examiner budget, charge de support, périmètre et droits des données.
2. **Steam, si validé :** préparer un exécutable Windows installable et testable, un parcours d’accès compatible avec la distribution retenue, une fiche boutique, les ressources graphiques, la documentation et le support. [Steam Direct](https://partner.steamgames.com/doc/gettingstarted/onboarding) indique des frais d’inscription par produit de **100 USD ou équivalent**, un délai minimal de **30 jours** après paiement pour les premières sorties et une page publique « à venir » pendant **au moins deux semaines**. Prévoir aussi la [revue Valve de la page et du build](https://partner.steamgames.com/doc/store/releasing), sans présumer de son résultat. Montants et délais à revérifier à la décision.
3. **Android, si validé :** traiter comme un produit distinct sur les petits écrans ; valider cartes, accès, sauvegarde, confort de jeu et coûts. Aucun calendrier ni développement Android n’est annoncé.
4. **PvP, si validé :** définir d’abord la durée d’un monde, les règles de victoire et la gestion de l’absence. Faire fonctionner et observer un petit serveur partagé avant tout engagement public. La campagne solo doit rester autonome. L’expansion au-delà des implantations actuelles se décide séparément.

## 7. Dossier de présentation à constituer

- **Présentation courte :** une page de vision, une vidéo non trompeuse du parcours Atlas → projet → raccordement et des captures de la carte, de la banque et du registre carbone.
- **Démo ou pilote :** une campagne stable, tutoriel complet, paliers de difficulté vérifiés, aide contextualisée et une première boucle compréhensible sans lire le dossier. Recueillir les retours sur 20, 60 et plusieurs centaines de jours simulés avant de promettre une campagne longue équilibrée.
- **Pièces de publication :** dossier de droits, données et attribution, architecture et sécurité, vidéo et visuels de boutique, prix et langues à décider, support, compatibilité et reprise de sauvegarde. L’audio Spotify et le PvP ne sont pas des prérequis du cœur du jeu.
- **Critère pour présenter une démo :** aucune promesse sur les modes non testés, pas de confusion entre cours historiques et prix en direct, consentement explicite pour tout service tiers ; expliquer ce que le joueur peut réellement décider depuis l’Atlas.
- **Critère pour passer du pilote à la vente :** droits commerciaux démontrés, installation et sauvegarde testées avec des joueurs externes, coûts de support évalués, décision explicite du porteur de projet.

## 8. Checklist de suivi opérationnel

- [ ] Noter date, périmètre et statut de chaque version : en cours, testée, publiée ou retirée.
- [ ] Avant publication : tests moteur, API et rendu ; test navigateur sur copie de recette ; sauvegarde vérifiée ; marche arrière testée ; contrôler la version publique ou privée réellement accessible.
- [ ] Après publication : vérifier connexion, sauvegarde, navigation, atlas, achat normal, incident critique et stabilité d’une partie reprise.
- [ ] Consigner les retours : où le joueur hésite, ce qu’il croyait avoir validé, coût ou résultat jugé incohérent, gravité, étape de reproduction et décision.
- [ ] Réévaluer périodiquement les licences et la dépendance aux services tiers. En cas d’indisponibilité d’IGN ou Spotify, le jeu principal doit rester utilisable.
- [ ] Tenir deux listes distinctes : prochaines corrections confirmées et idées futures. Un développement terminé ne devient « livré » qu’après contrôle de la version déployée.

**Cadence proposée :** mise à jour après une version confirmée, revue hebdomadaire et aucune notification si rien de significatif n’a changé. Le PDF est une photographie datée ; la version texte est le dossier maître.
