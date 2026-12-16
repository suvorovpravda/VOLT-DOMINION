# Fiche de reprise Cassius — Volt Dominion, 16 décembre 2026

Cassius pilote le produit. Cette branche réintègre les correctifs portés directement sur la publication privée sans écraser les travaux présents sur main. Point de départ GitHub : c9b110820abd8c8311a23e7c08c015793506033c8fce43c7257202f01227446c. Production vérifiée lors de la passation : V194, build fe35b52484199d75. Cette empreinte concerne le build privé, pas la compilation de cette branche.

| Version privée | Périmètre réintégré ou déjà sur main |
| --- | --- |
| V189 | P5 : favicon et métadonnées (même correctif que la PR #22). Ne pas réappliquer les deux diffs. |
| V190 | Thème cyan/violet et moteur expérimental XCH désactivé par défaut : déjà sur main, non dupliqués. |
| V191 | Patch UI Lot 7 : navigation, restauration du focus, Agenda, repères Atlas, contrastes et sémantique. |
| V192 | Négociation : trésorerie disponible, coût de clôture et besoin de financement distingués ; signature bloquée visible. |
| V193 | Prêt affecté au premier rachat, devis et consentement distincts, prêt bancaire et reçu de clôture atomiques, sept jours entre deux signatures. |
| V194 | Accord Nordhavn : 90 jours, versement de 9 jours, garantie cumulée de 20 M€, bonification de recettes, marge de puissance limitée au nominal, rabais déterministe ; différé et renouvellement manuel (200 jours de carence, deux fois sur 365 jours). |

## Recette de reprise

- Compiler : `python3 scripts/build.py`.
- Tester : `node scripts/smoke-euro-funds-ui.cjs`, `node scripts/smoke-european-takeover.cjs`, `node scripts/smoke-euro-private-finance.cjs`, `node scripts/smoke-euro-finance-worker.mjs --nordhavn`, `node scripts/smoke-nordhavn-accord.cjs`, `node scripts/smoke-server.mjs`, `node scripts/smoke-build-version.mjs`.
- Sur la copie synthétique, vérifier un seul engagement malgré deux confirmations concurrentes, dix versements puis extinction du bonus, intérêts capitalisés une seule fois, renouvellement sans allonger le prêt. En jeu, le panneau Accord Nordhavn figure dans Atlas, Banque et Conduite ; l’Agenda indique le prochain versement.
- Aucun changement D1, secret, export de campagne ou état de jeu privé n’est inclus. Vérifier GitHub Actions sur le SHA de la PR avant fusion. Le pipeline de publication privée doit reconnaître les deltas déjà servis, sans revenir à une base plus ancienne.

## Suite produit

Priorité à la nouvelle Conduite : prendre la maquette approuvée comme référence et brancher un parcours réel diagnostic → options → devis → confirmation → résultat et reçu. Ensuite, rendre explicites le rattrapage sans mise en file d’un ordre obsolète, les devis carburant et l’état des lignes en construction. Le correctif P2 réseau et les chantiers Atlas/Banque restent distincts ; ne pas les présenter comme déjà intégrés dans cette branche.

## Complément V195 — fonds de chantier Nordhavn

Le volet aléatoire de la première fenêtre est remplacé par un financement réservé à un dossier nucléaire. À la première reconduction, le rabais aléatoire revient ; pas de deuxième prêt. Le versement de période et les autres règles de l’accord ne changent pas. Le chantier utilise le devis de site (transport déjà inclus) : acompte financé au dépôt, puis tirage du solde au lancement après permis, déduction des aides acquises et de l’apport choisi. Aucun crédit de caisse ; le décompte rembourse d’abord le financeur à l’annulation. Prêt fixe à 5 % sur 180 mois simulés, première échéance à J+90 après dépôt. Aucun dossier réel engagé par ce correctif.

Recettes additionnelles : `node scripts/smoke-nordhavn-nuclear.cjs` et `node scripts/smoke-nordhavn-nuclear-worker.mjs`. Build privé V195 : `0b4d0158e1ebe1d0`. Ne pas redéployer le même delta lors de la fusion.

### V196 — registre du Fonds Nordhavn

Build `f144587af2685177`. Correction d’affichage isolée dans `web/atlas/project-dossier.js` : les dossiers financés par Nordhavn distinguent total tiré, apport et solde prévu ; la ligne du crédit bancaire ordinaire est réservée aux autres dossiers. Aucun changement du moteur, de l’API ni des migrations. Vérifications : quatre états du registre, smokes nucléaire moteur et Worker, cohérence du build.
