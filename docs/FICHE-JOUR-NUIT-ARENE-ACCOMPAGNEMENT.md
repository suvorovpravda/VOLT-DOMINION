# Fiche d'implémentation · Cycle jour/nuit, Arène et aide partout

## Aide partout, jamais imposée

Sur chaque écran, répondre à quatre questions : **ce que je vois, pourquoi ça change, ce que je peux faire, ce qui arrivera si je le fais**. Vue essentielle en clair, détails techniques sur demande. Expliquer MW (puissance maintenant), MWh (énergie sur une durée) et €/MWh (prix unitaire) là où ils servent ; doubler la couleur par texte et icône. Aide contextuelle clavier/souris, tutoriel rejouable, rappels désactivables. Contrastes lisibles en clair/sombre et navigation clavier.

- **Conduite :** « À 20 h il te manquera environ 8 MW », puis causes, prévision et comparaison stockage/import/effacement.
- **Atlas/Administration :** faisabilité expliquée ; « pourquoi ici ? », prérequis, coût et prochaine action sans renvoi aveugle.
- **Banque/Marchés :** distinguer coût, cash immobilisé, résultat et risques ; scénario défavorable avant signature.
- **Minage/H₂/carburant/extraction :** suivre entrée → transformation → stock → client ; expliquer la contrainte bloquante et comment la lever.
- **Agenda :** aujourd'hui/semaine, échéance, impact et lien direct vers l'action. Après reprise, résumé des changements et actions restantes.

Recette débutant : faire jouer des personnes qui ne connaissent pas l'énergie. Vérifier qu'elles peuvent expliquer l'alerte, comparer deux options et prendre une décision sans assistance externe. Compter impasses et incompréhensions, pas seulement captures écran.

## Cycle jour/nuit : vrai effet, pas de punition gratuite

Worker déterministe, au pas existant de cinq minutes. Conserver une chronologie de campagne commune ; l'éclairage solaire se calcule selon lieu/saison, la demande suit un profil horaire régional, la météo reste le facteur existant. Solaire sans production nocturne ; éolien, hydro et thermique ne reçoivent pas de malus nocturne arbitraire. Le prix découle de la demande, de l'offre et des contraintes de réseau au même pas : **pas de supplément de prix « nuit » par-dessus une tension déjà payée**. La nuit peut être bon marché, pas systématiquement : montrer la cause dominante et une prévision 24 h.

Exemple : midi, surplus solaire → batterie ou vente ; soir, demande en hausse → décharger ou importer. Le joueur voit en kWh/MWh et en euros les options avant de les lancer. En initiation, recommandations et réserve visibles, amplitude de demande plus douce si la difficulté la prévoit ; mode expert plus volatile, même logique physique. Préserver la lecture des anciennes campagnes et tester sur copie l'activation d'un nouveau profil ; ne pas changer discrètement une campagne existante.

Recette : simulation reproductible même graine/ordres ; nuit et jour sur deux saisons et deux secteurs, offre excédentaire et pointe, aucune double application du profil ; bilan énergie/caisse, pause/reprise et économie comparée au témoin. Pour calibrer, mesurer fréquence des déficits et marge des débutants avant de fixer les seuils ; objectifs chiffrés à figer avant recette, pas de résultats inventés.

## Arène : jouer une situation et comprendre le résultat

Premier défi conseillé : « Passe la pointe du soir sans couper un client prioritaire ni épuiser ta réserve ». Brief de trois lignes, durée annoncée, budget et options prévisualisées. Première tentative guidée et sans risque pour la campagne ; le joueur peut rejouer. Barème visible avant départ : desserte prioritaire d'abord, coût de l'énergie ensuite, réserve et émissions comme critères de départage. Bilan final avec graphique, origine de la perte, alternative crédible et lien vers Conduite. Défis suivants : choc gaz, panne de liaison, appel d'offres industriel, surplus et stockage.

Même moteur, même contraintes ; repartir sur un instantané jetable pour les défis d'entraînement. Une compétition liée à la campagne doit afficher ses coûts, engagements et conséquences avant confirmation. Récompenses limitées, sans argent magique ni obligation de participer ; aucun classement entre scénarios, versions ou difficultés non comparables. L'IA utilise des règles lisibles et pas d'avantage caché. Priorité au duel clair contre un rival simulé ; classements réseau ou multijoueur ensuite.

**Preuve demandée :** parcours Playwright débutant (brief → prévision → décision → résultat → rejouer), réconciliation par le Worker, score reproduit avec la même graine, aucun ordre émis par l'aide ou les consultations. Tester l'absence de doublon après reconnexion pour les défis qui accordent une récompense.
