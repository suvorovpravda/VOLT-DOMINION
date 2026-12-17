# Navigation, Installations et Recherche · décision de conception

**Annexe de la PR #44, non implémentée.** Améliorer la lisibilité sans réduire la profondeur ni réécrire le Worker JavaScript, le bilan physique et le grand livre SQLite. Cassius pilote le raccordement, choisit les extensions et documente leurs preuves. Le principal de la PR reste le cabinet transversal ; cette annexe décrit son ancrage dans les bons écrans. Aucun changement au jeu ou aux sauvegardes.

## 1. Navigation par intention
Garder ce qui fonctionne dans Conduite (« Production & stockage », « Secteurs & liaisons », « Carburants », « Hydrogène ») : en un coup d’œil, un joueur sait où cliquer. Préserver routes, raccourcis et identifiants stables ; seuls l’intitulé affiché et l’organisation sont discutés. Les anciennes adresses et liens profonds doivent rester utilisables. Les icônes ne remplacent jamais le texte. Les commandes restent dans leur poste de référence et sont atteignables par lien depuis les autres applications.

| Application | Entrées proposées |
|---|---|
| Accueil | Reprendre ma campagne · Situation du groupe · Quoi faire maintenant ? |
| Conduite du réseau | État du réseau (Synoptique) · Production & stockage · Secteurs & liaisons · Carburants · Hydrogène · Contrats de fourniture · Recettes & coûts du réseau |
| Installations | Mon parc · Construire · Comparer les ouvrages · Entretenir & moderniser · Vendre, céder ou démanteler |
| Atlas | Explorer les secteurs · Concessions · Comparer des sites · Liaisons sur la carte · Sites en mer |
| Projets & autorisations | Mes dossiers · Terrains & permis · Chantiers en cours · Aides & appels d’offres · Ressources humaines |
| Banque | Caisse & relevé · Prêts & échéances · Comparer les banques · Garanties crypto · Redressement ; Fiscalité & transferts quand prêts |
| Marchés | Prix de l’énergie · Acheter du combustible · Contrats & couvertures · Quotas carbone · Bourse des sociétés · Holding & acquisitions · Crypto |
| Minage & calcul | Mes ateliers · Monter un lot · Matériel & hébergement · Contrats IA/calcul · Gains & dépenses · Réserve crypto |
| Agenda | Aujourd’hui · Semaine · Échéances · Chantiers & interventions · Décisions |
| Recherche & innovation | Programmes · Arbre technologique · Démonstrateurs · Résultats & transfert · Compétences |
| Options et aide | Paramètres · Guide du joueur · Sauvegardes & archives · Journal · Feuille de route |

**Conduite n’est pas un catalogue ni un écran de prix.** Dans le poste, « Secteurs & liaisons » indique combien peut passer ; Marchés indique combien cela coûte. Dans Carburants, « Extraction de pétrole et de gaz » remplace un « Amont » opaque. Les contrats physiques à piloter ne sont pas l’écran des couvertures financières. Le bouton « Acheter de la capacité » n’ajoute aucun MW physique.

## 2. Installations et Recherche : deux applications, un seul moteur
- **Installations → Construire → filières avancées** : ouvrages industrialisés, éligibilité par site et chiffrage, comparaison rendement/coût/raccordement, dossiers et chantiers. Les ouvrages en service apparaissent dans **Mon parc**, leur production et leurs stocks dans **Conduite**. Aucun ouvrage en construction n’injecte de MWh.
- **Recherche & innovation** : études, technologies à débloquer, démonstrateurs, résultats et décisions d’industrialisation. Un pilote possède un identifiant de dossier, un budget, un site admissible et sa propre autorisation. S’il injecte pendant l’essai, les MW viennent du bilan commun, restent bornés par l’essai et sont étiquetés « expérimental ». Une étude ne crée ni actif, ni production, ni revenu. Fusion et solaire orbital restent des études tant qu’aucune recette et aucun débouché n’ont validé un stade suivant.
- **Transfert vers l’industrie** : une preuve positive et la validation du dossier débloquent une *option* dans le catalogue Installations. L’ouvrage commercial exige ensuite son propre permis, financement, chantier et raccordement. Pas de duplication du pilote ; les mesures et dépenses sont liées au dossier d’origine. L’Avocat intervient sur autorisation de site, clauses de cofinancement et responsabilité d’essai, pas sur le calcul physique.
- Les filières matures (p. ex. biométhane ou géothermie) ne doivent pas être rendues à nouveau expérimentales pour créer de la progression. Les études et droits déjà acquis restent intacts.

## 3. Arbre technologique et compétences : deux progressions séparées
1. **Technologies** : branches par problème à résoudre (flux et flexibilité ; chaleur, H₂ et combustibles ; production et stockage ; calcul et récupération de chaleur ; explorations de long terme). Nœuds reliés par prérequis lisibles : un site, une ressource, un essai ou un débouché. États : **à étudier → étude en cours → essai autorisé → en test → qualifié / à reprendre → déployable au catalogue si admissible**. Un échec donne une mesure exploitable, un motif et deux options ; pas de reroll caché. Un nœud dit « ce que ça débloque », coût, durée, données manquantes et prochaine action. L’arbre a une vue liste utilisable au clavier.
2. **Compétences des équipes** : l’expérience débloque des capacités de travail, pas des MW gratuits. Exemples : instrumenter un essai et détecter plus tôt un défaut, mener deux lots de mesures si une deuxième équipe est disponible, améliorer un diagnostic de maintenance, réduire le temps d’étude avec du personnel formé et payé. Les effets ont une source, un coût, des limites et une preuve. Pas de +20 % universel ni de « point de talent » qui remplace un permis.
3. **Styles de progression** : un joueur optimise le stockage et le réseau, un autre vend de la chaleur ou développe l’H₂, un autre investit dans le calcul et la R&D longue. Aucun chemin obligatoire unique pour réussir une partie. Prototype d’abord sur deux parcours séparés (étude seule et pilote raccordé) ; pas de réinitialisation des anciennes campagnes.

## 4. Audit de l’écran vide et première recette
Au SHA `fc291bea`, `web/ui/lot7-mix7.js` juxtapose études et exploitation dans **Mix avancé et recherche**. Le rendu Administration est appelé depuis **Projets / Dossiers** (`web/atlas/project-dossier.js`) ; **Production & stockage** monte la vue d’exploitation (`web/client.js`). La projection existante `ui.mix7` est fournie par `worker/service.js` pour les postes existants ; une vraie nouvelle route Recherche devra être explicitement raccordée au même contrat et aux devis/reçus serveur, pas juste renommée.
- Reproduction isolée sur le code : si les spécifications sont absentes, la grille peut être vide sans message d’erreur ; le rendu non administratif de la sous-section catalogue peut aussi se réduire au titre quand on l’appelle directement. Cela confirme un défaut d’états vides, **pas la cause exacte de l’écran remonté en production**. Le test Chromium existant ouvre le devis biomasse et capture le titre Fusion, mais ce fragment ne prouve pas tout le cycle d’un démonstrateur.
- Avant de corriger : comparer quatre états **chargement / données indisponibles / données valides sans dossier / filière non admissible**, sur le même état synthétique via Projets, Production et future Recherche ; vérifier la réponse serveur, la clé du programme et le filtre. Le catalogue autorisé doit rester visible même sans projet, ou expliquer précisément pourquoi il ne l’est pas.
- Après : **étude uniquement** sans compteur de MWh ; **essai limité** avec limite et arrêt ; **ouvrage commercial** via Installations, avec un dossier et un reçu uniques. Tester reçu après perte de réponse, ouverture et annulation sans mutation, retour par liens profonds, focus, thèmes clair/sombre et noms aux trois largeurs. Aucun écran vide, lien décoratif, ni double comptage. Employer une nouvelle PR de code par tranche, sans mélanger la migration de navigation et l’extension des règles de progression.

## 5. Ordre de livraison
Identifier et corriger le défaut de rendu d’abord ; séparer les pages dès que les projections et liens sont prouvés ; introduire ensuite l’arbre technologique en lecture et sur deux parcours ; enfin tester les compétences et l’industrialisation. La refonte n’active ni nouvelle technologie, ni changement des droits acquis par anticipation.
