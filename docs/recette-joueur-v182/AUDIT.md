# Volt Dominion · Recette joueur V182 et rattrapage visuel
12 décembre 2026 · Rapport de recette sur copie, non publié

## 1. Périmètre et méthode

Export officiel de la campagne **J587 · 19:10**, tick **168 902**, 370 462 octets de données vérifiées. Chromium 143, interface complète, Worker du build publié **83c331295e2bdd93** et base SQLite jetable. Le navigateur ne pouvait joindre ni le site de production ni une autre origine. Les ordres ont été déclenchés dans l’interface, jamais injectés dans l’état de jeu. Le banc avance l’horloge de test par paquets, mais laisse le véritable moteur exécuter chacun des ticks. Les vérifications complémentaires redémarrent sur des copies neuves du même point de départ : leurs dépenses ne s’ajoutent pas au résultat de la session principale.

| Point de contrôle | Ticks et résultat |
|---|---|
| Ouverture | 168 902, caisse 2 103 004,65 €, campagne en pause |
| ×1 puis pause et rechargement de Chromium | +1 tick ; même état et même révision après rechargement |
| ×4 | +70 ticks, puis pause ; livraison reçue |
| ×16 | +134 ticks, puis retour en pause |
| Fin de session | **205 ticks** au total, 169 107, **J588 · 12:15**, caisse 1 969 172,33 € |

SQLite : contrôle d’intégrité « ok ». Copie source inchangée ; aucune erreur JavaScript ou console capturée sur ces 205 ticks. Aucune écriture sur la campagne en ligne. L’écart de caisse inclut transactions et exploitation courante ; il ne mesure pas la rentabilité du parc.

## 2. Parcours joueur : résultats par univers

| Parcours | Faits observés | Limite ou point à corriger |
|---|---|---|
| **Conduite et raccordements** | À l’ouverture : 33,676505 MW de demande prioritaire non servie, dont Pays d’Aix **11,666490 MW** et Étang de Berre **22,010016 MW** (arrondis séparément). Demande : 41,666034 MW à Aix et 69,526798 MW à Berre. Berre importe 47,516783 MW sur une liaison plafonnée à **64 MW dans cette campagne**, distincte du cas synthétique à 3 MW. Le devis Commune pour Aix chiffre 1 kW, 18 € à la signature puis par 30 j ; refus chiffré global et local. Écran Raccordements ouvert et commandes présentes. | Refus attendu : ce contrat ne crée pas de puissance et la demande prioritaire manque déjà de courant. Aucun raccordement signé. |
| **Batterie** | Aucun stockage en service sur la copie. Lors d’un essai séparé, devis réseau à Aix **5,78 MW / 11,56 MWh**, **4,98 M€** transport inclus, **2,17 jours** de chantier/logistique annoncés, ; la recette n’a pas confirmé de nouveau dépôt. Le dossier **nº 8**, retrouvé ensuite, est historique et son ouvrage a été cédé. | Charge/décharge **non vérifiées** en partie. Le dossier n’est pas un actif en service ; le délai affiché ne suffit pas à garantir la mise en service. |
| **Énergie, Dépôts et fioul** | Bail terminal d’Aix de 30 j signé pour **90 000 €**. Achat de **350 barils** : **30 873,71 €**, dont **5 074,50 €** de fret/manutention. Après la fenêtre de 5 h, stock visible **350 / 5 000 barils**. Vente de **120 barils** confirmée et expédiée : **4 368,40 €** de fret. À la réouverture du reçu en fin de reprise ciblée : **7 885,29 € encaissés** à J588 · 06:00, **3 516,89 €** net et **230 / 5 000 barils** restants. | L’ordre Énergie réellement passé est du fioul physique, pas un ordre électrique spot distinct. |
| **Administration** | Registre initial : **14 dossiers** (9 archivés, 5 annulés, aucun en cours). Collectivités : Pays d’Aix/Étang de Berre en soutien limité ; Vallée du Rhône/Littoral varois à la recherche d’un opérateur. Le dossier batterie nº 8 consulté est historique. | Le dossier livré nº 8 n’est plus à l’étape de dépôt d’aide. Aide ni demandée, ni attribuée, ni encaissée. Le motif d’inéligibilité n’a pas été établi ; l’absence de bouton seule ne prouve pas un dysfonctionnement. |
| **Banque** | Caisse Méridienne, relevé alimenté, 400 écritures dans la projection disponible. Crédit mobilisable affiché **8,2 M€** ; garanties crypto et échéances consultées. Un reçu Dépôts retardé de **650 ms** ne recouvre pas Pause après Échap. | Aucun nouveau crédit signé ni nantissement déclenché ; le montant proposé n’est pas un crédit obtenu. |
| **Atlas et Aix 3D** | Europe, France et Mes secteurs sélectionnés, comparaison de sites, bascules MapLibre/IGN/Relief confirmées dans Chromium avec WebGL. MapLibre garde le SVG historique démonté. Aix 3D : un véritable canvas WebGL, **7 ouvrages**, horodatage de la sauvegarde et du dernier relevé. | Le contrôle sans WebGL a confirmé le repli, pas le vectoriel. Celui-ci a été vérifié séparément avec WebGL. La lenteur ponctuelle du banc logiciel ne permet pas de qualifier un bouton de mort. |
| **Minage et Chia** | Lots **11, 12, 13, 15** présents. Six fermes Chia à **0 W**, cause serveur `network-first` : priorité électrique aux clients. Plots : **146/146, 76/146, 88/146, 88/146, 9/9 et 146/146**. Devis matériel Chia 1 To : **99,00 € HT + 19,80 € TVA = 118,80 € TTC**, **54 h** estimées ; devis sans débit. | Impossible de valider un nouveau cycle de plotting ou un versement XCH tant que ces fermes ne sont pas réalimentées dans la copie. L’existence de soldes historiques ne prouve pas leur fonctionnement pendant la session. |
| **Marchés Actions, Crypto et CO₂** | Actions : **+50 000 VoltAzur**, débit **1 437 000,00 €**, reçu serveur. CO₂ : **+500 quotas**, débit **43 422,51 €**, reçu serveur. Crypto : ticket ORV **0,097016 ORV** pour **10 000,00 €** ; serveur accepte et caisse baisse exactement de **10 000,00 €** au même tick. | Sur le parcours Crypto, **aucun reçu visible au contrôle immédiat** après acceptation, contrairement aux deux autres marchés. L’ordre a été débité : le manque de retour visible ne doit jamais pousser le joueur à confirmer une seconde fois. |

## 3. Bugs et frictions, sans confondre panne et règle du jeu

1. **Retour d’ordre Crypto insuffisant.** Débit observé, reçu non visible au moment du contrôle. À reproduire dans Chromium avec perte de réponse puis recherche de référence ; comparer au parcours Actions/CO₂. Aucun correctif métier n’est inclus ici.
2. **Le contenu métier est repoussé trop bas sur le build en ligne.** Trois blocs de conseil/rappel/alerte en tête et des en-têtes volumineux masquent les décisions immédiates. Sur Atlas, la carte commence à 2 002 px au lieu d’être le premier contenu. Corrigé dans le candidat.
3. **Les portails Banque et Administration se confondent avec les applications sombres.** Le candidat distingue un portail financier clair et un portail institutionnel clair, sans changer leurs valeurs. La frise Administrative est un guide de lecture ; elle n’indique pas d’aide encaissée sans état serveur.
4. **Le Dock peut occulter le bas de page.** Le candidat réserve 96 px à la fin de chaque page métier. Au bas du défilement, les contrôles métier vérifiés restent au-dessus du Dock.
5. **Aides peu explicites dès le dépôt.** Le dossier batterie historique est visible. La vérification ultérieure a confirmé que le dépôt d’aide ne se fait qu’au montage financier, avant le permis. Le correctif affiche ce motif.
6. **Blocages opérationnels non assimilés à des bugs :** priorité réseau, pas de batterie en service, conditions d’aide non remplies/non établies. Aucun nouveau crédit signé. Les premiers échecs de sélecteurs de la recette (Raccordements, CO₂, Atlas vectoriel sans WebGL) ne sont pas des bugs du jeu : les reprises ciblées ont réussi.
7. **Temps locaux, non télémétrie de production.** La série du banc mesure le traitement Worker en local et pas le temps d’affichage : Dépôts/énergie 226 ms p95 (61 lectures), Atlas 256 ms (32), Raccordements 107 ms (16). Échantillons modestes ; ces durées ne remplacent pas une mesure sur le PC du joueur ni un profil DOM.

## 4. Candidat visuel et preuves

Branche locale : `review/joueur-univers-v182` ; build candidat **bd9980f7cf0afe6f**.
Le cadre du Shell reçoit une barre de titre claire et des contrôles de fenêtre lisibles. Banque : fond #F5F7FA, cartes #FFFFFF, bordures #D8E1EC, texte #132238, bleu #174B82, colonnes tabulaires. Administration : fond #F5F7FB, bleu #1D4E9B, dossiers, archives et frise sur surfaces claires. Conduite, Minage et Atlas gardent des palettes sombres spécifiques. Un seul bandeau dépliable préserve l’alerte prioritaire et reste utilisable au clavier ; la conseillère descend après le contenu métier. Atlas charge sa carte avant le long guide. Marge basse mesurée de 96 px ; aucun débordement horizontal sur les captures. L’ancien Shell demeure disponible.

Comparatifs Chromium **1440 × 1000**, même campagne, même tick, même fonds de carte au départ. Y depuis le haut du viewport initial (plus bas = plus de défilement) :

| Repère | Avant | Après (ordre de grandeur) |
|---|---:|---:|
| Banque, début du contenu métier | 860 px | 247 px |
| Administration, Registre des projets | 1 279 px | 624 px |
| Atlas, début de la carte | 2 002 px | 522 px |
| Minage, section Farming Chia | 1 210 px | 525 px |
| Conduite, bilan de secteur | 1 210 px | 597 px |

Fichiers : `web/ui/player-finish.css` (thèmes, contrastes, fenêtre et Dock) ; `web/ui/shell.js` et `web/client.js` (bandeau, ordre du contenu, repli historique) ; `web/ui/admin.js` (frise) ; `web/atlas/empire-ui.js` (ordre de l’Atlas) ; `scripts/build.py` (inclusion CSS) ; `scripts/recette-joueur-v182.cjs` (recette reproductible avec export local). **Registre, Worker, moteurs, schéma et hébergement inchangés.**

Vérifications ciblées : registre, Shell, continuité menus, routes, budget Atlas, changement de portée Atlas, frise administrative, relevé Banque et serveur. **9/9** vérifications ciblées réussies ; résultats bruts joints dans l’archive.

## 5. Décision de recette

Le candidat est prêt pour revue visuelle sur branche locale, **pas publié**. Avant un feu vert plus large sur le gameplay : reproduire le retour d’ordre Crypto, mettre en service une batterie sur copie puis forcer une phase de surplus et une phase de déficit, atteindre un dossier éligible à une aide, puis tester la reprise effective de XCH après rétablissement de la puissance. Le test de fioul ne tient pas lieu de test d’un ordre électrique spot.
