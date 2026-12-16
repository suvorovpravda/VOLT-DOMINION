# Volt Dominion · plan produit complet, application par application

**Statut : annexe de conception.** Ne remplace pas la feuille de route canonique, et ne signifie ni testé ni publié. Voir la [PR #41](https://github.com/suvorovpravda/VOLT-DOMINION/pull/41) pour la tranche d’interface isolée et la [spécification Bourse et Holding](PLAN-BOURSE-HOLDING-ACQUISITIONS.md) pour ses suites.

**Je commencerais par rendre une campagne entière jouable, pas par agrandir le catalogue.** Le premier parcours à livrer doit tenir en une phrase : **je vois un déficit, je comprends pourquoi, je compare des solutions, j’agis, puis je vois l’effet sur le réseau, mes contrats et ma caisse.** Ensuite, on étend cette boucle au carburant, à l’hydrogène, aux projets et aux acquisitions.

Au point de référence `4da2edc`, `ui/modules/` comporte **65 modules**. Je les regroupe dans les neuf familles ci-dessous. C’est un plan d’ajouts et de réparations, pas un constat que tous les parcours cités fonctionnent déjà.

## 1. Accueil · Le bureau du dirigeant
- **Réparer d’abord :** une reprise claire de la campagne, avec vitesse, pause, secteur et incident en cours. Expliquer « depuis ta dernière session » sans faire avancer l’horloge à ton insu.
- **Ajouter :** un tableau de bord avec quatre réponses : **le réseau tient-il, combien de jours de caisse, quelle échéance arrive, quelle décision peut changer la situation ?** Maximum trois priorités, chacune liée à son écran. Une Fury explique *pourquoi maintenant* et propose deux options, jamais d’ordre automatique.
- **Recette :** un débutant reprend une partie, distingue déficit et congestion, trouve la cause et rejoint la bonne commande sans aide externe.

## 2. Conduite · Le cœur du jeu
- **Réparer d’abord :** lignes privées, carburants, extraction/traitement et H₂. Ne pas moderniser seulement leurs écrans. Pour chaque flux : source, destination, stock utilisable, limite, pertes, coût et cause du blocage. Une action sans effet indique pourquoi.
- **Ajouter :** un diagnostic « maintenant / dans 24 h » ; un simulateur à deux ou trois options (importer, déstocker, effacer, réparer) avec effets en MW, MWh et euros ; une file des décisions annulables avant confirmation. Séparer production nominale, disponible, injectée et réellement livrée. Afficher le mérite économique des centrales et la priorité de la desserte publique.
- **Installations :** reprendre automatiquement après un contrôle ordinaire quand le retour en service est éligible ; jamais après un arrêt volontaire ou une sanction. **Moderniser** avec devis de disponibilité ou de puissance, coût de l’arrêt et plafond de raccordement. Le module nucléaire de Berlin est le [cas signalé à rejouer (#35)](https://github.com/suvorovpravda/VOLT-DOMINION/issues/35).
- **Recette :** pénurie réelle → deux options comparables → annulation sans ordre → confirmation unique → production et caisse vérifiables → relance sans double débit.

## 3. Atlas · Un outil pour choisir où construire
- **Réparer d’abord :** choix d’un secteur, recherche et retour au bon actif ; accès identique depuis Diagnostic, Agenda et carte. Garder la carte 2D utilisable sans WebGPU.
- **Ajouter :** couches activables **production, demande, transport, congestion, concessions, chantiers et risques**. Un clic répond à « qu’est-ce qui existe ici, qu’est-ce qui manque, puis-je m’y raccorder ? ». Comparer deux sites avec distance, coût, disponibilité et débouchés, puis ouvrir le dossier ou la liaison correspondante. Les lacunes de données sont visibles ; aucun repli fictif sur Aix.
- **3D :** afficher les mêmes installations et les mêmes états que la carte, jamais un second système de jeu. Aix–Berre reste un banc, pas une limite européenne. Les profils alpin et côtier restent non qualifiés tant que leurs données et leurs tests matériels ne passent pas.
- **Recette :** un joueur peut voir un secteur, en comparer deux, retrouver l’actif exact et comprendre une limite de réseau. Consulter ou basculer 2D/3D n’écrit rien dans la partie.

## 4. Administration · Construire, transformer et céder
- **Réparer d’abord :** formulaires, boutons, contrastes et dossiers sans prochaine étape. Les sections inutiles peuvent quitter la navigation ; leurs protections restent côté moteur si elles sont nécessaires.
- **Ajouter une page dédiée « Comparer les installations » :** construire, moderniser, démanteler, vendre ou céder. Comparer le coût complet, la date de mise en service, les MW raccordables, la marge prévisionnelle, les contraintes locales et le coût d’un arrêt. Donner aussi une alternative « ne rien faire / réparer l’existant ». Garder les vues foncier, recrutement, permis, chantiers industriels et miniers reliées au même dossier.
- **Appels d’offres :** pour le programme de continuité, intégrer le financement annoncé de 69 %, siège et concession raccordée, dossier à 250 k€ et études de 3 à 30 jours simulés, aides par jalons. Avant d’implémenter les 2 % à terme, choisir la base et l’échéance : montant aidé, budget total ou autre. Le joueur le voit avant de signer.
- **Recette :** terrain → permis → financement → chantier → raccordement → exploitation. Un refus indique la condition manquante ; un devis ne débite rien ; un chantier livré n’est pas présenté comme déjà productif.

## 5. Banque · Piloter les échéances et le risque
- **Réparer d’abord :** séparer caisse disponible, réserves, trésorerie en transit, dettes, échéances et patrimoine. Chaque montant important ouvre son écriture. Une demande de prêt refusée indique le point à corriger et ce qui ne suffirait pas à la débloquer.
- **Ajouter :** prévision à 7/30/90 jours, comparaison d’établissements à montant et durée identiques, et stress-test de taux, de recettes et de retard de chantier. Permettre le refinancement total avec changement de banque selon la règle proposée : dette rachetée augmentée de 1,9 % comme nouveau plafond, sans revenu fictif ni double dette. Fixer explicitement le sens de la limite « une fois » avant activation.
- **Fiscalité et holding :** provision, date et paiement distincts ; profils France, Allemagne et Espagne avant extension. Ouvrir des comptes internationaux avec frais, délai et devise ; une place à fiscalité réduite n’efface pas l’impôt de l’exploitation. Le relevé distingue dividende, financement affecté et prime Nordhavn.
- **Recette :** refinancer, retrouver l’ancienne dette soldée et la nouvelle échéance, puis payer une provision sans double charge, même après une coupure de réponse.

## 6. Marchés · De vraies décisions, pas des tableaux à regarder
- **Réparer d’abord :** séparer **électricité/gaz physiques**, **PPA**, **couvertures financières**, **carbone**, **combustibles et matériaux**, **actions**, **crypto/XCH** et **observatoire**. Un contrat qui protège un prix ne livre pas un MW. Distinguer prix affiché, prix net et profondeur réellement disponible.
- **Bourse :** portefeuille avec minoritaires, filiales et activités absorbées ; revenus versés, plus-values, valeur de sortie et motif d’un dividende nul. Premier carnet sur trois valeurs fictives crédibles : prix limite, exécution partielle et frais visibles. Rachat à 51 % sans décotation automatique ; en cas de fusion, privilégier un successeur coté avec historique. À 100 % sans flottant, pas de transactions artificielles.
- **Avocat et acquisitions :** rachat direct, sous-holding ou société dédiée ; coût, garanties et impact à 90 jours. Bonus/malus causés par un événement, datés et chiffrés. Une prime boursière n’est pas une entrée de caisse. Ajouter **acheter ou construire ?**, contre-offres concurrentes, pilotage J+7/J+30/J+90 et cession de parts ou de contrôle.
- **Autres marchés :** carbone avec stock, exposition et échéance ; contrats avec marge, appel de marge et risque de livraison ; crypto avec frais, risque et liquidité, sans enlever le rôle énergétique du jeu.
- **Recette :** achat → règlement → dividende éventuel → sortie réelle ; OPA avec annulation ou contre-offre, puis clôture ; rapprochement de chaque opération en Banque et Agenda.

## 7. Minage, IA et calcul · Comprendre ce qui rend un site rentable
- **Réparer d’abord :** rendre compréhensibles atelier, matériel, flotte, sites, portefeuille et historique. Regrouper les causes d’arrêt : énergie, refroidissement, réseau, contrat, matériel ou autorisation.
- **Ajouter :** trois offres lisibles (lot minier, contrat calcul IA/HPC, atelier ou stockage), chacune avec **kW requis, revenu estimé, refroidissement, chaleur valorisable, frais et risque**. Comparer acheter, louer ou héberger ; montrer le seuil de rentabilité et la durée de récupération. Distinction claire entre revenu garanti par un contrat et rendement de marché volatil.
- **Interconnexion :** le calcul concourt pour le même courant, peut s’effacer et ne vend de la chaleur que si un débouché existe. Post-quantique : préserver les droits acquis, chiffrer une conversion volontaire. Pas de jetons gratuits ni de valeur fictive inscrite en caisse.
- **Recette :** devis → équipement livré → raccordement → travail exécuté → revenu ou pénalité visible ; tester une canicule, une panne et un choc de prix.

## 8. Agenda · Le calendrier qui mène à l’action
- **Réparer d’abord :** chaque entrée ouvre **le bon dossier**, même si deux échéances ont le même libellé ou montant. La consultation ne paie rien et n’avance pas l’horloge.
- **Ajouter :** vues jour/semaine/mois inspirées de macOS, mini-calendrier, recherche, raccourcis et filtres. Séparer **rendez-vous**, **échéance à payer**, **incident**, **chantier** et **rappel personnel**. Montrer les dépendances : « raccordement retardé → livraison repoussée → PPA en risque ». Le rappel peut se reporter, pas l’obligation elle-même.
- **Recette :** au clavier, retrouver une dette et une inspection distinctes, ouvrir leur origine et revenir à la même date, sans mutation.

## 9. Système, Archives, Guide et Lanceur
- **Réparer d’abord :** sauvegarde et reprise après session expirée ou redémarrage. Version et périmètre testé visibles. Récupérer les reçus au statut incertain sans rejouer l’ordre avec une nouvelle référence. Relier archives, journal et sources aux événements et aux décisions.
- **Ajouter :** guide contextuel accessible de partout, glossaire au survol et tutoriels rejouables sur bac à sable. Garder les anciennes vues système utiles en lecture seule ; retirer les doublons de navigation après avoir retrouvé chaque action. Paramètres actifs, persistés et expliqués, dont pays de départ, difficulté, météo et style de Fury.
- **Plateformes :** même campagne Web et lanceur PC/Mac via QR officiel, sans réécriture Godot. Installateurs et mises à jour signés après recette sur vrais appareils. Prioriser **solo guidé et solo contre IA** ; solo libre et multi seulement quand le serveur et les tests les couvrent. Aucun bouton de mode qui ne change rien.
- **Recette :** sauvegarder, interrompre, reprendre, relire une échéance et retrouver exactement le dernier ordre confirmé. Contrôler aussi deux onglets, export/restauration de la campagne **et des reçus**, et retour arrière sur banc isolé.

## Les chantiers transverses et l’ordre de livraison

**J0 — Faire confiance à la partie.** Sauvegarde, horloge, reçus, retour arrière, preuves sur copies et version exacte. Le banc SQLite local ne clôt pas à lui seul la restauration complète D1.

**J1 — Rendre le réseau jouable.** Conduite, lignes privées, carburant, extraction, H₂ et reprise des installations. Ajouter le cycle jour/nuit seulement après : effet mesurable sur demande, solaire et prix, avec bornes et prévision, sans punition rétroactive.

**J2 — Rendre l’économie pilotable.** Relevé des participations, Banque, devis/contrats, achats et cessions. Puis appels d’offres, fiscalité, holding et acquisitions. La première tranche Bourse vise la lisibilité des positions et des revenus, pas l’ajout immédiat d’un carnet complet.

**J3 — Donner au jeu sa finition.** Direction artistique validée dans tous les écrans, thèmes clair/sombre, contraste, clavier, 960/1280/1440 px. Tests réels avec des débutants, parties longues, mesures de rendu identifiées par build, machine et secteur. Les 60 FPS sont un objectif mesuré, pas un verdict universel.

**J4 — Distribuer.** Lanceur signé, mises à jour et retour arrière, Windows/macOS. Aucune promesse Steam ni prix annoncé tant qu’une campagne complète n’est pas démontrée.

**Règle commune :** un seul grand livre, mêmes identifiants, un seul moteur physique et économique. La feuille de route GitHub et celle du jeu doivent distinguer **signalé → reproduit → corrigé → testé → en ligne**. Une feature est recettée quand un joueur peut comprendre la décision, la prendre, observer son effet puis reprendre sa partie, pas parce que le bouton existe.

**Ce que je repousserais :** carnet à dix places dès le départ, multijoueur avant stabilisation de la reprise, 3D exhaustive avant carte utile, fiscalité de dizaines de pays et buffs sans résultat d’exploitation. Pour un jeu AA, une campagne dense qui ne bloque pas vaut mieux que dix menus de plus.
