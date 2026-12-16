# Volt Dominion · Bourse, Holding et Acquisitions

**Statut : spécification de suite, pas périmètre livré.** La [PR #41](https://github.com/suvorovpravda/VOLT-DOMINION/pull/41) implémente seulement la lecture claire des positions et des revenus disponibles dans l’état existant. Sur campagne jetable, Chromium vérifie VoltAzur 15 % sans dividende minoritaire dans cette version, Rivage absorbée, Nordhavn et l’ouverture du relevé bancaire sans ordre ni mutation de la sauvegarde. Un montant de fixture ne prouve aucun crédit sur la campagne réelle. Le plan ne modifie pas les règles ni les accords déjà signés.

Suivi : [#38 Bourse et holding](https://github.com/suvorovpravda/VOLT-DOMINION/issues/38) · [#40 Fiscalité et trésorerie internationale](https://github.com/suvorovpravda/VOLT-DOMINION/issues/40) · [Plan produit des neuf applications](PLAN-PRODUIT-NEUF-APPLICATIONS.md).

Ma recommandation : faire de la holding un outil pour construire et piloter un groupe énergétique, pas un écran de cours ni une machine à bonus. Acheter 15 %, prendre 51 %, fusionner à 100 % et revendre doivent être quatre stratégies différentes. Chacune doit avoir un effet lisible sur la caisse, le patrimoine, le contrôle des installations et les risques.

## 1. Quatre situations, quatre façons de gagner de l’argent

| Situation | Ce que tu contrôles | Ce qui peut te rapporter |
|---|---|---|
| Participation minoritaire, comme tes 15 % de VoltAzur | Tes titres, pas les centrales ni la trésorerie de la société. | Les dividendes effectivement décidés et la plus-value à la revente. |
| Filiale contrôlée, comme Nordhavn à 51 % | La stratégie et les décisions autorisées. Les 49 % restants gardent leurs droits. | Ta quote-part des distributions ; la valeur créée en développant la filiale ; le produit d’une éventuelle revente. |
| Filiale détenue à 100 % mais distincte | Toute la société, avec sa propre caisse et ses propres engagements. | Tu peux réinvestir sur place ou remonter des fonds si elle peut les verser sans fragiliser son activité. |
| Société absorbée, comme Rivage Solaire et La Rhodanienne | Les actifs, les contrats et les dettes sont repris dans ton groupe. | La marge de leurs activités entre dans le résultat du groupe. Il n’y a plus de dividende d’un titre qui n’existe plus. |

Une même détention de 100 % peut donc désigner une filiale autonome ou une société déjà absorbée. L’interface doit les nommer différemment. Pour tes deux fusions déjà intégrées, je remplacerais « Pas de distribution » par « Résultat intégré au groupe », avec un bouton Voir les installations reprises. Si l’ancien code ne permet pas d’attribuer une marge historique, on affiche « Historique non attribuable », pas zéro euro ni un montant inventé.

## 2. Les dividendes : ni promesse de rendement ni argent invisible

Je proposerais un point de distribution tous les 30 jours simulés. Une société peut distribuer seulement si elle a un résultat distribuable et une caisse suffisante après ses échéances, son entretien et sa réserve d’exploitation. Son profil détermine son comportement : une entreprise mature distribue davantage, une entreprise en expansion réinvestit, une entreprise en difficulté suspend. Si tu la contrôles, tu peux orienter cette politique, mais pas vider sa caisse au détriment de ses engagements ou des autres actionnaires.

À l’écran : prochaine décision, montant estimé, montant voté, date de paiement et reçu. Si rien ne vient, le motif s’affiche : perte, caisse insuffisante, réserve obligatoire ou choix de réinvestir. Les droits sont figés à une date annoncée ; acheter puis revendre autour de cette date ne permet pas de toucher deux fois.
- VoltAzur : si elle distribue 1 M€ à l’ensemble des actionnaires, tes 15 % te rapportent 150 k€. Si ton titre prend 150 k€ de valeur mais qu’aucun dividende n’est versé, c’est une plus-value latente, pas de la trésorerie.
- Nordhavn : si une filiale contrôlée distribue 2 M€ à tous ses actionnaires, 1,02 M€ remonte à la holding et 980 k€ partent chez les autres actionnaires. Le virement interne n’enrichit pas une deuxième fois le groupe consolidé. Tes 728,6 k€ affichés aujourd’hui doivent ouvrir leur écriture exacte, s’ils ont été crédités ; ils ne représentent pas en eux-mêmes le cumul.
- Fonds Nordhavn : afficher sur une ligne séparée les droits économiques, l’argent déjà versé, le financement affecté à un chantier et les primes contractuelles. Détenir des droits sur le fonds ne donne pas accès à son compte comme à ta caisse. Aucun changement rétroactif sur ton accord ou ton financement nucléaire.
## 3. Acheter, revendre et prendre le contrôle

Investissement coté. Une fiche par titre : cours indicatif, meilleur prix d’achat et de vente, volumes disponibles, prix moyen payé, dividendes encaissés et gain net à la sortie. Tu peux vendre un nombre de titres ou 25 %, 50 % ou 100 % de ta ligne, au lieu de cliquer plusieurs fois pour céder des blocs de 5 %. Une grosse vente peut être exécutée par tranches ou passer par un acheteur de bloc, avec son délai et sa décote annoncés. Le montant encaissable doit être visible avant confirmation. À 45,35 € l’action, 15 % d’un million d’actions valent théoriquement 6,80 M€ ; ça ne garantit pas 6,80 M€ disponibles à la vente.

Prise de contrôle et OPA. Le joueur choisit le pourcentage visé, le seuil minimal d’acceptation, le prix proposé, le montage et le financement. Avant de soumettre : prix des titres, prime, frais, caisse à immobiliser, dette après clôture et engagements à reprendre. L’offre suit une séquence lisible : devis → financement → dépôt → acceptations ou contre-offre → clôture ou abandon. Une offre peut échouer ; l’écran distingue alors les frais consommés et les fonds restitués. Les chances ne reposent pas sur un jet opaque : prix offert, garanties, concurrence et situation du vendeur doivent expliquer le résultat.

Cession d’une filiale ou du contrôle. Vendre une part de Nordhavn tout en gardant la majorité et tomber sous le seuil de contrôle n’ont pas le même effet. Le devis doit montrer avant/après : capital et votes, revenus futurs, installations que tu pilotes encore, garanties qui restent à ta charge et trésorerie nette récupérée. Une cession ne doit pas automatiquement effacer un prêt ni libérer une garantie. Tu peux aussi céder un actif sans vendre la société qui le possède : ce sont deux ordres différents.

## 4. Fusion et holding : des choix industriels qui se jouent vraiment

Après un rachat, je proposerais trois routes :
1. Garder la filiale cotée. Elle reste dans son pays et son réseau, avec un flottant si d’autres actionnaires détiennent ses titres. Tu peux l’agrandir, décider de son financement et revendre une partie plus tard.
2. Racheter le flottant et conserver une filiale à 100 %. Tu conserves une entité séparée, utile pour un financement dédié, un partenariat futur ou une revente. En contrepartie, tu supportes ses frais et ses risques. « 100 % » ne signifie pas que ses titres restent liquides.
3. Absorber et intégrer. Le titre absorbé cesse de s’échanger ; l’activité est suivie sous la holding. Tu peux obtenir des économies sur les achats, la maintenance ou le financement, mais tu reprends aussi les dettes, les contrats, les coûts d’intégration et le risque de panne. Les centrales ne déménagent pas au siège, et le raccordement reste une contrainte réelle. Si tu veux sortir plus tard, tu revends des actifs ou tu crées une filiale distincte avant de céder ses titres.
L’Avocat d’affaires comparerait un achat direct, une sous-holding régionale et une société d’acquisition dédiée. Pour chaque montage, il indique coût, délai, garanties, marge de manœuvre et conséquences en cas d’échec ou de revente. Pas besoin de connaître le droit des sociétés pour jouer : il doit recommander une option et expliquer ce qu’on gagne et ce à quoi on renonce.

La holding servirait ensuite à allouer le capital : laisser une filiale investir, lui avancer des fonds avec une échéance, remonter un dividende ou céder une activité qui ne rentabilise pas son capital. Le jeu doit te montrer l’usage concurrent de l’argent : garder cette participation, rembourser un prêt ou financer une installation ? C’est là que le système devient intéressant.

## 5. Une bourse du groupe qui réagit, sans fabriquer d’euros

Je ferais de Marché du groupe l’endroit où l’on suit le titre indicatif de la holding et les filiales cotées, pas une deuxième bourse déconnectée. Trois chiffres toujours séparés : valeur économique du groupe, cotation indicative, trésorerie disponible. Chez toi, « 0 €/action » devrait être remplacé par « Indicateur non négociable · valeur nette négative », avec le détail de ce qui pèse sur la valeur et les options de redressement.

Les primes et décotes doivent être assez visibles pour changer une décision. Exemple : le marché salue un rapprochement qui réduit un risque d’approvisionnement, mais décote une OPA financée avec une dette que les flux ne couvrent pas. Chaque effet indique cause, ampleur, durée et ce qui le fait disparaître. Une prime de cours n’est pas un virement. Une synergie réelle, elle, doit apparaître dans le coût du combustible, les frais d’entretien ou les ventes effectivement réalisées. Je retirerais à terme les gros multiplicateurs sans lien avec un effet industriel mesurable, sans réécrire les accords déjà signés.

## 6. Ce que tu verras en jeu et dans quel ordre le livrer

Une seule page Holding avec cinq entrées : Portefeuille, Revenus et reçus, Offres et acquisitions, Pilotage des filiales, Cessions. Chaque ligne répond à quatre questions : qu’est-ce que je possède, combien ça m’a rapporté, que puis-je décider, combien puis-je récupérer ? Une date d’OPA ou de paiement ouvre l’Agenda ; un paiement ouvre Banque ; un actif ouvre sa fiche Atlas ou Conduite. La vue de base recommande le prochain geste ; les hypothèses détaillées restent dépliables.

Je livrerais le tout dans cet ordre :
1. Rendre les flux actuels visibles : les trois cas de ta partie, les reçus Nordhavn, les fusions intégrées et les valorisations. Aucun changement de règles à ce stade.
2. Ajouter les dividendes minoritaires, sans arriérés inventés. Tester une société rentable, une en perte, une à court de liquidités et une cession autour de la date de détention.
3. Refaire les sorties : vente flexible du portefeuille, cession d’un bloc et perte du contrôle avec conséquences chiffrées.
4. Refaire OPA, fusion et pilotage de groupe : financement, clôture, intégration réelle, primes/décotes expliquées et arbitrages entre filiales.
Dans le moteur, je garderais le Worker déterministe et le grand livre commun, avec des comptes par société et des éliminations des flux internes dans la vue consolidée. Un devis ne modifie rien ; une confirmation produit un reçu unique. À tester sur copie : double clic, coupure au paiement, remise en route, offre annulée, franchissement du seuil de contrôle et fusion déjà enregistrée. Aucun euro compté deux fois, aucun titre ressuscité, aucun MW déplacé par une opération financière.

## 7. Arbitrages consolidés après le premier dessin

### Titres cotés et exécution
- **Maintien de la cotation par défaut** pour un rachat majoritaire : le joueur prend le contrôle, le flottant continue de s’échanger. En cas de fusion, proposer par défaut une société successeure cotée avec échange chiffré des titres et accès aux historiques. L’absorption est distincte et explicite ; pas de titre artificiel. Une société à 100 % sans flottant ne simule pas de transactions et peut rouvrir un flottant par une opération consentie.
- Débuter avec **trois valeurs, une place et un carnet simple** : meilleur acheteur/vendeur, volume, écart de prix, ordres à cours limité, exécution partielle, annulation, fonds et titres réservés. Exemple : dernier cours 45,35 €, meilleur acheteur 45,10 € pour 1 200 actions ; une vente de 10 000 titres n’est pas garantie à 45,35 €. Les actualités, pannes, comptes et dividendes influencent les contreparties simulées ; l’ordre seul crée l’exécution et le reçu.
- Noms de travail fictifs, formes et activités crédibles : **VoltAzur Énergies S.A.**, **Nordhavn Energi A/S**, **Rhodanienne des Réseaux S.A.**, **Havelkraft Netz & Speicher AG**, **Meseta Renovables S.A.** Vérifier les noms avant diffusion ; le renommage d’affichage ne change ni les identifiants, ni les positions, ni les reçus.

### Panneau de l’Avocat et effets de l’opération
Un écran compare à hypothèses identiques **rachat direct**, **sous-holding** et **société d’acquisition dédiée**. Le choix de conserver la cotation reste indépendant du montage. L’Avocat explique sa recommandation, le joueur tranche. Afficher prix/frais, fonds bloqués, dette, garanties, délai, horizon 30/90 jours et effets chiffrés avec cause, déclencheur, cible et expiration.
- Direct : plus simple et moins cher, mais exposition directe de la holding au levier et aux garanties.
- Sous-holding : gestion supplémentaire, faciliter la cession ou des synergies réelles (achats, maintenance) seulement après un jalon d’intégration.
- Société dédiée : plus de frais et de délai ; le risque est isolé seulement si les garanties ne le remontent pas intégralement à la holding.
- Séparer **effets de cours sans entrée de caisse**, **coûts de financement** et **économies réelles** au grand livre. Aucun cumul d’effets de même cause, aucun effet avant le jalon ou après l’échéance. États « prévu, actif, expiré » dans le Marché du groupe et l’Agenda.

### Fiscalité et trésorerie internationale
- **France, Allemagne et Espagne en premier**, avec profils de campagne explicites et versionnés ; distinguer contexte de la société mère, obligations de la filiale et lieu d’exploitation. Afficher bénéfice imposable, provision et paiement séparés, puis intégrer retenues et crédits transfrontaliers traçables. Pas de charges rétroactives ni de double débit. Références d’inspiration : [Allemagne](https://www.gtai.de/en/invest/investment-guide/corporate-taxation-in-germany) et [Espagne](https://sede.agenciatributaria.gob.es/Sede/impuesto-sobre-sociedades/que-base-imponible-se-determina-sociedades/tipo-impositivo.html).
- Pour une holding : compte local, compte international déclaré et **une place à fiscalité réduite fictive**. Placement ou virement n’efface pas l’impôt d’exploitation ; séparer principal, revenus imposables et frais. Montrer disponibilité à 24 h/7 jours, devise, délai, réserve de caisse et effet sur le financement. Exemple simulé : 34 k€ de rendement moins 6 k€ de frais et 8 k€ de change = 20 k€, soit 4 k€ de moins que l’option locale à 24 k€. Un besoin de devises peut changer le verdict.
- L’Agenda affiche les dates et ouvre le calcul. Le jeu trace transit, réception et rapatriement ; ni fonds Nordhavn affectés ni liquidités d’une filiale minoritaire ne sont librement mobilisables.

### Trois ajouts après la boucle de base
1. **Acheter ou construire ?** Comparer pour un même besoin (p. ex. 50 MW) acquisition, modernisation ou construction sur les MW réellement raccordables, le délai, la marge et la dette.
2. **Suivi J+7/J+30/J+90** : économies réellement atteintes, chantiers en retard, engagements et décisions correctives, sans buff sans cause.
3. **Contre-offres crédibles** : l’IA peut surenchérir, se retirer ou proposer un partenariat. L’Avocat montre le prix qui rend le projet trop risqué, sans décider à la place du joueur.

## 8. Condition de sortie orientée joueur
Un joueur novice doit pouvoir expliquer ce qu’il possède, ce qui a été encaissé et à quel prix il peut sortir. Banc minimal : acheter → suivre une distribution ou comprendre son absence → comparer trois montages → prendre 51 % sans décotation automatique → céder une partie → vérifier Banque, Agenda et Atlas. Couvrir ensuite l’absence de liquidité, l’achat à cheval sur la date de détention, la concurrence, la coupure au règlement, la conservation des archives et le cas défavorable. Les chantiers fiscaux et les ajouts B à D ont chacun leur propre PR et recette ; ne pas les glisser dans la livraison A.
