# Lot 6 · Chantier 2 · contrat physique et préséance

**Périmètre.** Candidat local sur la même branche que le Chantier 1 validé. Aucun accès à la production ni à la campagne réelle. Arrêt avant le Chantier 3.

1. **Priorités électriques.** Livrer les clients publics au dispatch normal avant d'ouvrir l'accès aux PPA. Si la desserte publique manque, délester les PPA du pas. Vérifier le même ouvrage, la même météo et le même réseau avec et sans PPA.
2. **Contrats.** Négocier des termes simulés, les vérifier côté Worker et signer avec une référence stable. Débit de pénalité sur la quantité manquante et recette sur les MWh livrés uniquement, au tarif fixe. Cycle signature → livraison mesurée → résiliation ; les reçus sont récupérables après rechargement.
3. **Préséance.** Garder l'ancien comportement tant qu'une consigne n'est pas choisie. Séparer l'ordre de mobilisation (générateurs/stock/fourniture) du plafond de prix, qui vise les usages facultatifs et non le service public. Vérifier blocage, seuil exact, reprise et rejeu SQLite.
4. **Interface.** Marchés : termes, signature, preuve de livraison, motif d'effacement, reçu. Conduite : règle de mobilisation, plafond importé et effet sur les usages, badge HVDC et en-têtes lisibles. Chromium sur campagne synthétique.
5. **Recette.** Tests des contrats et consignes en base jetable, bilan électrique et caisse sur un scénario de plusieurs milliers de ticks, CI locale et preuves à remettre avant arbitrage.

[Commission européenne : contrats privés de fourniture à prix fixe ou indexé](https://energy.ec.europa.eu/strategy/affordable-energy_en) ; [RTE : préséance au coût variable](https://analysesetdonnees.rte-france.com/bilan-electrique-2023/prix). Les contreparties, montants et durées sont des paramètres du jeu.
