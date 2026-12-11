# VOLT DOMINION — Audit fonctionnel interne
**9 décembre 2026 · Construction de référence : `4d3d970` · Accès privé**

## Résultat et périmètre

- **22/22 postes** : la lecture d’état renvoie le bon poste et sa fonction de rendu produit un écran.
- **45/45 états de menus** rendus sur le déploiement de référence ; **46/46** sur la version de travail, qui scinde l’atelier de minage en cinq postes. Aucun lien interne vers un poste inconnu et aucun `NaN` ou `undefined` visible relevé dans ces rendus.
- **20/20 parcours serveur courts** réussis sur la référence et sur la version de travail.
- **2 écarts reproduits** sur la référence, puis corrigés et contre-testés sur la version de travail.
- Données de recette autonomes, base SQLite temporaire en mémoire, heure contrôlée. **Ni connexion à la campagne de Vincent, ni dépense, ni changement de sa sauvegarde.**

Ce rapport vérifie la cohérence entre l’état produit par le vrai Worker et les fonctions de rendu du Javascript distribué. Les rendus sont exécutés dans Node, **pas dans un navigateur graphique** : le test valide la composition des écrans et les parcours API explicitement exercés ; il ne prétend pas que tout bouton a été cliqué, ni que toute intégration externe a répondu.

## Résultat par poste

| Poste | Vérifié avec le code effectivement servi | Limite de la recette |
|---|---|---|
| Accueil | Accueil avant/après siège, indicateurs et état en pause ; sauvegarde manuelle horodatée. | Une sauvegarde manuelle ne crée pas un point de restauration : « Charger » relit l’état courant sauvegardé. |
| Atlas | Europe, IGN local et relais vectoriel ; guichet de veille et changement d’état serveur. | Tuiles, zoom, glisser-déposer et placement de points non testés visuellement ici. |
| Conduite | Équilibre, priorités et interconnexion ; incident déclenché en exercice, effacement activé. | Pas de reprise réelle suite à chaque type d’incident. |
| Installations | Parc, catalogue et télémétrie rendus ; une consigne de charge est reçue. | La fixture générale n’a pas de batterie construite ; voir les essais de stockage dédiés pour le flux. |
| Raccordements | État des secteurs et planificateur ; devis gratuit puis commande réglée exactement au montant du devis, chantier non livré immédiatement. | Pas de relevé complet de tous les tracés longs ici. |
| Projets | Dossiers, étapes et collectivités ; dépôt solaire avec demandes mairie/État. | Dépôt validé, mais l’issue des aides et le chantier complet nécessitent une simulation dédiée. |
| Minage | Quatre anciens sous-menus, puis cinq nouveaux (Exploitation, Nouveau lot, Implantations, Portefeuille, Journal) ; calcul sans débit d’un lot hébergé. | L’atelier de référence affiche encore les salles ; la refonte est contrôlée séparément. |
| Missions | Marchés publics proposés et écran de suivi rendu. | Livraison contractuelle à la main et pénalités longues non exercées dans cette matrice. |
| Arène | Zones France, Belgique, Allemagne–Luxembourg, Espagne rendues. | Les prix de l’Arène sont des prix de campagne ; aucune confrontation réseau externe. |
| Énergie | Grilles électricité, combustibles et hydrogène. | Achats de gaz/pétrole et cycle complet de l’électrolyseur non exercés ici. |
| Contrats | Panneau contrats, prise d’un engagement de continuité et signature de couverture achats. | Échéance et primes sur 24–72 h simulées non exercées dans cette matrice. |
| Actions | Liste des cotations et fiche de position. | Pas de rachat/fusion/OPA dans cette fixture. |
| Crypto | Marchés et garde rendus ; achat de 10 k€ de Bitcon accepté. | Pas de transfert réel de crypto ; activités de simulation exclusivement. |
| CO₂ | Compte, ordres et déclarations ; achat de 500 quotas, désactivation des achats automatiques. | La conformité de jeu ne vaut pas contrôle réglementaire réel ; pas de cycle de clôture complet ici. |
| Repères réels | Écran initial, sources et distinction entre séries réelles et campagne. | Pas de validation des données amont en direct. |
| Banque | Vue d’ensemble, crédit, propriété, courrier, conformité, prestataires ; tirage validé de 100 k€. | Pas de refus de crédit, suspension du risque ou changement de banque dans cette fixture. |
| Conseil | Avis disponible et honoraires correctement débités ; rapport rendu. | Tous les types de rapport n’ont pas été commandés. |
| Archives | Séries historiques ; nouvelle date météo/prix chargée sans repartir de zéro. | Contrôle d’exhaustivité des archives non inclus. |
| Journaux | Tous, Projets, Finance, Énergie, Incidents, Accès/sauvegarde ; page après opérations. | Les recherches de texte et les raccourcis n’ont pas été essayés graphiquement. |
| Tutoriel | Écrans avant/après siège et relecture d’une étape sans recréer la campagne. | Parcours complet de chaque leçon non joué. |
| Wiki | Écran avant/après siège et depuis la campagne. | Index, recherche et fiches non parcourus un par un au clavier. |
| Crédits/sources | Passage accueil avant/après siège et écran en jeu. | Liens externes non suivis. |

En dehors des 22 postes : montage de campagne et ses menus rendus ; séance de test inclut activation TOTP fictive, exclusion d’une lecture anonyme, siège Aix en difficulté facile, pause, sauvegarde, veille avec durée réelle de 48 h, arrêt de la veille et lecture du menu d’aide. Les interfaces de réinitialisation, rotation de clé, mot de passe et sessions ont une autre suite (`smoke-server.mjs`). Le plein écran, le rendu sur mobile et le lecteur Spotify via un compte ne sont pas couverts ici.

## Anomalies reproduites, puis corrigées en source

**N1 · Veille : trois durées invisibles.** Dans Atlas → Quart de conduite, seul « Activer la veille · 12 h » était affiché, alors même que le serveur supportait 6/12/24/48 h et acceptait un démarrage de 48 h. Il y a maintenant quatre durées suivies d’une confirmation qui transmet la durée choisie ; l’échéance affiche la date et l’heure de Paris.

**N2 · Journaux : horodatage décalé.** En début de partie, le même tick était rendu « J1 · 00 h 00 » dans le journal et « J1 · 08:00 » dans l’horloge. Un événement au tick 192 (passage à J2 dans l’horloge) avait aussi le mauvais jour. Le journal utilise désormais la même convention que les dossiers. Les journaux d’accès restent datés en temps réel.

## Points à reprendre

1. Recette graphique des parcours longs (financement → chantier → câble → production, charge/décharge de plusieurs batteries, nouveau lot de minage), puis mobile/clavier sur plusieurs navigateurs. L’audit en mémoire ne garantit ni la stabilité du focus pendant un rafraîchissement ni la lisibilité à chaque largeur.
2. Vérifier les fournisseurs externes en conditions réelles et leur état sans réseau, sans utiliser de compte ni d’actifs du joueur.
3. Réconcilier les libellés de sauvegarde : « Actualiser l’état enregistré » correspond mieux au fonctionnement actuel de « Charger la dernière sauvegarde ».
4. Lire l’audit économique séparé pour les bilans simulés, le réalisme du prix de vente et le dimensionnement de l’interconnexion. Un bouton fonctionnel ne prouve pas que son résultat est économiquement crédible.

## Reproduire

```sh
python scripts/build.py
node scripts/audit-navigation.mjs
node scripts/smoke-shift-journal.cjs
# Pour auditer une archive de release extraite plutôt que la construction locale :
VOLT_WORKER=/chemin/vers/dist/server/index.js AUDIT_JSON=1 node scripts/audit-navigation.mjs
```
