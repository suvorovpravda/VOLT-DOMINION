# Chia · dépendance au plotting client

**Statut : candidat, non publié.** Le moteur et les commandes ont été vérifiés sur sauvegardes synthétiques ; une recette visuelle en ligne reste à faire. Aucun actif ni réglage de vraie campagne n’a été utilisé.

## Ce que le jeu doit montrer

Dans Minage → Farming Chia, la demande de plotting est locale et partagée par les fermes d’un même site : 36 à 72 plots par cycle de sept jours, et une seule mission par ferme et par cycle comme avant. Accepter réserve les plots de cette mission. Deux confirmations ne peuvent pas réserver les mêmes derniers plots. Les contrats déjà signés conservent quantité, délai et paiement, même si leur total dépasse le nouveau plafond. Une mission expirée ne libère pas un nouveau lot de demande dans la même semaine.

La ferme affiche séparément les ventes de XCH, les prestations effectivement livrées et payées, les coûts électriques mesurés, la marge encaissée et le solde après le matériel. Ce solde ne valorise pas les XCH conservés et exclut l’électricité autoproduite et les frais mutualisés.

## Banc économique reproductible

Aix, même électricité au comptant importée, mêmes dates, deux graines indépendantes (491 et 713). Un jour sans courant. Vente automatique, sans prétendre que les revenus d’atelier sont garantis. Les missions sont prises dès qu’elles sont offertes dans le scénario actif. Atelier déjà disponible, coût d’acquisition du hangar non inclus ; raccordement du lot ASIC inclus. Les dépôts de matériel et frais de fonctionnement agrégés non attribuables ne sont pas des gains de minage. Aucun gain courant ni tarif réel n’est extrapolé.

Marge directe en euros simulés, **avant matériel** (fourchette des deux campagnes) :

| Parc | Capital initial | J+7 | J+30 | J+90 |
|---|---:|---:|---:|---:|
| 37 kits de 16 To, XCH seuls | 48 840 € | 85–89 € | 1 205–1 210 € | 4 311–4 381 € |
| 37 kits de 16 To + prestations du site | 48 840 € | 415–500 € | 2 744–3 015 € | 9 311–9 397 € |
| Un Foudre F234 Pro, raccordement neuf sur atelier existant | 47 000 € | 3 € | 54–55 € | 198–200 € |
| Un kit de 16 To, XCH seuls | 1 320 € | 2 € | 33 € | 117–118 € |
| Un kit de 16 To + prestations du site | 1 320 € | 145 € | 690 € | 1 744–1 746 € |

Le service fait passer le petit atelier en positif d'environ 424–426 € après matériel à J+90. Les 37 kits ne remboursent pas leur achat à J+90. Le cas ASIC testé paie 42 000 € de raccordement de lot sur un budget plafond de 50 000 € : ne pas extrapoler à un contrat hébergé, à un site déjà équipé ou à tous les modèles de BTC.

## Rejouer

    python3 scripts/build.py
    node scripts/audit-chia-vs-asic.cjs 491 713
    VD_CHIA_MAX=1 node scripts/audit-chia-vs-asic.cjs 491 713
    node scripts/smoke-chia-market-demand.cjs
    node scripts/smoke-chia-market-worker.mjs

La valeur du portefeuille, les économies d’électricité locale, le coût d’un abonnement mutualisé et la volatilité réelle du XCH ou du BTC ne sont pas pris en compte dans ce banc.
