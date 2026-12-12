# Volt Dominion · Lot 5 · Chantier 3
**Préparation de la consolidation.** Branche locale `lot5/concurrence-crises-ux`, après le candidat validé `a210fd0`. Les mesures ci-dessous viennent de campagnes synthétiques et de SQLite jetables. Aucun accès à la sauvegarde de Vincent, aucun push, aucune fusion ni publication.

## Ruban permanent
Quatre blocs sous le titre : caisse et flux horaire, réseau et manque prioritaire chiffré, spot et cause de tension, prochaine échéance et compteur. Les chiffres sont calculés par le Worker sur un même relevé. Les liens ouvrent respectivement Banque, Conduite, Énergie (Marchés) et Agenda ; le compteur ouvre le tiroir Alertes. Une étiquette accessible donne les montants exacts même lorsque la vue est compacte.

Sur quatre ticks joués dans Chromium, la caisse passe de **60 976 000,00 à 60 975 956,07 €** et le relevé s’actualise sans rechargement. Vue du ruban dans les trois essais de fenêtre :

| Fenêtre | Hauteur du ruban | Vérification |
|---|---:|---|
| 960 × 900 | 34 px | Une ligne, largeur de page 960 px |
| 1280 × 1440 | 34 px | Une ligne, largeur de page 1280 px |
| 1440 × 900 | 34 px | Une ligne, largeur de page 1440 px |

Dans le banc de stress visuel, le ruban reste lisible avec **33,677 MW** prioritaires non servis, les deux indicateurs de tension et un libellé d’échéance long. Fermer le tiroir rend le focus au bouton d’origine.

## Agenda
Calendrier de sept jours simulés, échéances classées, filtres Prêts & banque / Chantiers & livraisons / Contrôles / Concurrence, filtre d’urgence et arriérés séparés. Un événement offre le détail et le raccourci principal, sans passer d’ordre. Cibles contrôlées sur un même scénario Chromium :
- **Prêt nº 1** : échéancier à la date du rappel, mise en évidence de la mensualité concernée.
- **Bassin gazier nº 71** : carte du chantier dans Conduite → Amont.
- **Offre concurrentielle nº 90** : carte précise dans Marchés, sans demande de confirmation.
- Le banc moteur vérifie aussi les identifiants projet, contrôle et secteur de concession. Certains évènements globaux (journaux, contrat groupé) n’ont pas de dossier individuel et mènent à leur registre.

## Banque
Dans **Prêts & lignes** et **Autres banques**, le tableau compare quatre prêteurs externes pour un même montant ou à leur maximum. Plafond mobilisable, taux, durée, montant de l’offre, mensualité et motifs de refus viennent du Worker. Les prêts partenaires restent **sans nantissement** dans les règles actuelles ; le tableau distingue la réserve de trésorerie du comité, le crédit garanti par crypto de la banque du compte et la garantie physique réservée aux offres de redressement, sans inventer de prêteur ni de produit garanti.

| Vérification | Mesure du prêt de test |
|---|---|
| Établissement | Néon Crédit |
| Capital, taux, durée | **500 000 €**, **6,1 % fixe annuel**, **60 mois** |
| Mensualité présentée | **9 689,67 €** |
| Écritures uniques | **−12 000 €** de frais, **+500 000 €** de capital, **+488 000 €** net |
| Coupure après validation | Le serveur enregistre un seul prêt. La lecture du reçu puis le rejeu de la même référence ne changent ni la caisse, ni l’encours, ni la révision. |
| Conflit | La référence ne peut signer un autre devis ; réponse de conflit vérifiée. |

## Administration
L’encadré **Aides avant dépôt** affiche secteur, installation, guichet compétent, fenêtre, estimation, cumul et motif de blocage. Il explicite la démarche **avant acompte et avant permis**. Lire le résultat et ouvrir le montage n’inscrivent aucun dossier ni aucun débit. Hors concession, le montage est bloqué.

Sur le banc du solaire au Pays d’Aix : **8 395 000 €** de projet, **504 000 €** d’acompte, **461 000 €** d’aide communale estimée ; devis réfuté dans le secteur hors concession. Le parcours Chromium enregistre une seule demande en instruction après confirmation du dépôt. Le banc moteur vérifie ensuite l’accord et **7 430 000 €** restant à réserver avant instruction du permis, sans versement bancaire prématuré. La projection des aides complète pèse environ 32 ko JSON dans le cas évalué.

## Reproduction
```bash
python3 scripts/build.py
node scripts/smoke-agenda-week-targets.cjs
node scripts/smoke-lot5-aid-desk.cjs
VD_POLISH_FIXTURE=/tmp/volt-polish-fixture.json node scripts/e2e/compared-credit-worker.mjs
VD_LOT5_POLISH=1 VD_COPY=/tmp/volt-polish-fixture.json CHROMIUM=/chemin/chromium node scripts/recette-joueur-v182.cjs
CHROMIUM=/chemin/chromium node scripts/e2e/lot5-aid-desk-browser.cjs
```

Les captures et les sorties détaillées accompagnent ce dossier. Prochaine étape sur instruction explicite : recette de consolidation sur une copie autorisée de la sauvegarde ; mise en ligne non engagée.

## Résultat final
- Build candidat **`6bb18deb5ebebc18`**, **50/50 scripts** sélectionnés : l’intégralité des 41 contrôles de la recette précédente, plus neuf contrôles Agenda, crédit et garanties, aides avant dépôt et ruban.
- Sur le build intégré : recette Chromium des finitions avec coupure volontaire après signature, et rejeu Chromium du choc énergétique du Chantier 2 : aucun défaut de console hors coupure attendue.
- Les anciens harnais Agenda et crédit ont été raccordés au même chargement de moteur que la compilation. Le test du nantissement vérifie que la marge non garantie **n’augmente pas**, y compris quand la valeur nantie à 100 % compense exactement les fonds reçus ; il contrôle aussi la déduction intégrale de la garantie.
