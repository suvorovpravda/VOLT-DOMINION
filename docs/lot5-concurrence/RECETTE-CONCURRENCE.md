# Volt Dominion · Lot 5 · Chantier 1 — Concurrence IA
Branche locale dédiée, issue de la version officielle du Lot 4. Toutes les mesures utilisent des campagnes synthétiques et des bases SQLite jetables. Aucun push, aucune publication et aucun accès à la sauvegarde originale.

## Ce qui change
- **Marchés → Actions** : journal des mouvements, secteurs et prix, offres de partenariat et de rachat. **Atlas** : accès « Voir le journal concurrentiel » et position du concurrent sur la fiche de concession maritime.
- Les concurrents comparent la ressource, la profondeur, la distance du raccordement et leur trésorerie. Ils peuvent réserver une option, mobiliser un pilote maritime temporaire ou rendre le droit si le marché ne justifie plus le projet. Un rival ne prend pas la place d’un chantier déjà engagé par le joueur. Une option active bloque seulement le nouveau dossier concerné ; elle peut être rachetée.
- Une capacité concurrente influence l’écart de prix du **marché du siège**, réellement appliqué au comptant. Les autres secteurs affichent des **indices locaux**, pas des marchés indépendants. La puissance des concurrents ne rentre jamais dans le bilan physique du joueur.
- Les appels d’offres existants départagent désormais les candidats selon leur spécialité et le prix de marché, en gardant l’éligibilité, la caution et les mandats prioritaires. Les signatures et livraisons sont inscrites dans le journal.
- Les offres n’engagent rien à l’ouverture. La confirmation du Worker donne un reçu idempotent. Le partenariat place le règlement sous séquestre ; le rachat porte sur **le droit d’instruction pendant cinq jours**, pas sur un parc opérationnel. Les sites maritimes demeurent ceux du scénario Aix ; ailleurs, les appels d’offres terrestres restent actifs.

## Mesures vérifiées

| Cas | Résultat |
|---|---|
| Campagne longue, 28 jours | **8 064 ticks** réels : 85 événements, dont 59 liés aux marchés publics, 7 options de secteur, 7 mouvements offshore et 12 propositions. Aucun transfert au joueur sans ordre signé. |
| Appel d’offres | Le Syndicat des territoires : offre nº 200002 signée au tick 216, retirée des offres joueur, **571 000 € mobilisés** par l’IA ; **938 000 € réglés** au tick 480, caution comprise. |
| Réaction offshore | Une première option est rendue lorsque les prix baissent. Puis Flandre Flex réserve le Golfe de Fos pour **205 000 €** et dépense **1 635 000 €** pour mobiliser un pilote temporaire de **13 MW nominaux**. |
| Pression sur le prix | Sur la photographie Worker, le prix du siège passe de **131,1 à 130,6 €/MWh** ; indice à Étang de Berre **−1,55 €/MWh** pour **3,522 MW** disponibles au relevé ; même bilan physique pour le joueur. Sur la campagne longue, effet au siège jusqu’à **−3,9 €/MWh** observé. |
| Offre de partenariat | **420 000 €** débités une fois, **453 600 €** versés à échéance lorsque le pilote reste exploité. Conservation du triplet joueur / concurrent / séquestre. Réutiliser la référence pour un autre ordre est refusé. |
| Offre de rachat | **246 000 €** ; libère le droit de déposer le dossier, sans créer de parc. Rejeu sans deuxième débit. |
| Chromium | Même projection dans Atlas et Marchés ; le clic « Examiner » ne passe aucun ordre ; confirmation et reçu de partenariat vérifiés. |

Le calendrier est accéléré jusque juste avant les jalons dans le test API, qui exécute le vrai tick d’attribution ou de règlement. En parallèle, le banc de 8 064 ticks n’avance jamais l’horloge artificiellement.

## Rejouer
```bash
python3 scripts/build.py
node scripts/smoke-competition-journal.cjs
node scripts/smoke-competition-campaign.cjs
VD_COMPETITION_FIXTURE=/tmp/voltc5.json node scripts/e2e/competition-worker.mjs
VD_COPY=/tmp/voltc5.json VD_COMPETITION_UI=1 CHROMIUM=/chemin/chromium \
  node scripts/recette-joueur-v182.cjs
```

## Résultat de la suite

- Build testé : `6aa7846e9f1bdd59`.
- Acceptation : **39 scripts sur 39**. Le harnais historique de cadence concurrente a été adapté à la forme actuelle de l’export, sans changement de ses assertions ; le script corrigé a été rejoué avec succès.
- Chromium : **zéro erreur console** sur le parcours du journal, de la revue et du reçu de partenariat.
