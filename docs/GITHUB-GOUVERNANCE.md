# État GitHub et circuit de livraison

Audit du 17 décembre 2026 sur le dépôt privé. Un champ ou un réglage activé ne démontre ni l’existence d’un flux, ni son efficacité.

| Surface | Observation | Décision |
| --- | --- | --- |
| About | Description, site et topics non renseignés lors du contrôle API | Proposer : « Volt Dominion : jeu de stratégie et de gestion d’un réseau énergétique européen, Web privé et cible Steam PC/Mac. » Site : URL privée uniquement si l’audience reste autorisée. Topics proposés : simulation-game, energy-management, web-game, typescript-migration. |
| PR et Actions | Workflows présents, CI distincte du test joueur et de la mise en ligne | Tracer commit, build, recette pertinente et paquet réellement servi. Une CI verte ne remplace pas un parcours absent. |
| Releases, tags et Packages | Aucune release retournée par l’API ; tags et Packages non confirmés dans cet audit | Pas de tag V201 sur main : la source publique de référence et le paquet servi doivent être rapprochés d’abord. Brouillon de notes quand la provenance est confirmée. |
| Discussions | Activées d’après l’API ; liste privée et canal Cassius distinct non confirmés | Utiliser le [fil de travail vérifié #32](https://github.com/suvorovpravda/VOLT-DOMINION/issues/32) ; pas de conversation fictive. |
| Projects | Fonction activée ; tableau et automatisations non vérifiés | Une file commune à partir des tickets, avec statut, pilote, prochaine preuve et blocage. Ne pas créer de projet parallèle sans besoin établi. |
| Agentic / Security & Quality | Certains comptes rendus de revue existent ; configuration et couverture non établies | N’approuver ni modèle ni sécurité par simple présence d’un onglet. Contrôles de sauvegarde et revue indépendante obligatoires sur changements sensibles. |
| Insights | Les données de trafic n’étaient pas accessibles par le connecteur | Aucun chiffre d’audience ou d’utilisation annoncé. |
| Settings | Dépôt privé ; API de règles bloquée par le forfait et protection de main non lisible via l’intégration | Ne pas ouvrir le dépôt ni modifier les protections pour lever ce blocage. Valider séparément un éventuel changement de paramètres. |

## Publication et reprise

Une branche expérimentale ne touche pas la vraie campagne. À chaque résultat : ticket, pilote, commit, test exact, preuve et prochaine action. Cassius dirige et fournit le candidat ; Aurelius le contre-vérifie et contrôle le paquet servi dans son périmètre. Une version en jeu ne reçoit « en ligne » qu’après vérification du build réellement chargé. Ni ce document ni son commit ne déploient le jeu.
