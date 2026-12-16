# Reprise Cassius · Marché du groupe / Nordhavn

**Production précédente :** V196, correctif du registre Nordhavn, repris par la PR #24. **Ce chantier est un candidat isolé**, pas un déploiement. À appliquer après la PR #24 (la nouvelle PR empile uniquement ses propres changements). Aucun export de campagne, secret ou identifiant d’accès n’est livré. Ne pas modifier de partie réelle pour sa recette.

## Ce qui est livré
- **Marchés → Marché du groupe** : route `#/app/markets.group` (alias `#poste-rivals/group`), cotation indicative DMW, cause et fin de chaque prime ou décote après clôture, filiales et flottant. DMW n’est pas encore un titre négociable par le joueur.
- Les OPA et fusions régionales restent au registre du groupe. Les reprises intégrales ne créent aucun flottant fictif. Pour les filiales européennes, les blocs réellement négociables passent par le registre d’ordres existant. Un bloc vaut 5 % ; les titres de contrôle ne sont pas cessibles par ce ticket.
- **Avocat** : rachat direct, société d’acquisition dédiée (225 k€ de plus au départ, 25 k€ de plus par clôture, 2 jours d’immatriculation) et ancienne option sous-holding maintenue. La société dédiée ne crée ni compartiment de dette autonome ni garantie non modélisée.
- **Nordhavn** : droits économiques affichés au prorata de la détention effective ; distributions existantes de la filiale au même prorata. Aucun nouveau versement autonome du Fonds et pas de retravail du crédit nucléaire, des primes signées ou du taux. Banque expose les participations **hors total patrimonial**, faute de consolidation des comptes filiales.
- Effet temporaire borné à ±20 % pour le groupe, amorti jusqu’à 14 jours et expliqué par l’état de la trésorerie/dette ; ce n’est ni un encaissement ni une revalorisation bancaire. Pas de promesse de rendement. Les montages en actions, achats par étapes et investisseurs tiers sont à venir.

## Rejouer
```sh
python3 scripts/build.py
node scripts/smoke-group-market.cjs
node scripts/smoke-group-market-worker.mjs
node scripts/smoke-european-takeover.cjs
node scripts/smoke-euro-finance-worker.mjs --nordhavn
node scripts/smoke-nordhavn-nuclear-worker.mjs
node scripts/smoke-ui-registry.cjs
```

La recette Chromium réelle est fournie dans le second smoke. Renseigner `VD_PLAYWRIGHT` avec le chemin de l’entrée ESM Playwright ; `VD_CHROMIUM` peut pointer vers un exécutable Chromium/Chrome installé. Ici, l’exécutable local était absent et le téléchargement du navigateur a reçu HTTP 403 ; aucune réussite Chromium n’est revendiquée.

## Priorités Cassius avant fusion / mise en ligne
1. Faire tourner la recette Chromium de bout en bout sur le commit de PR et deux résolutions. Vérifier aussi les parcours réels de l’Avocat : devis annulé sans débit, confirmation, fin du délai SPV, puis clôture. Éviter qu’un devis promette un financement auquel le moteur ne donne pas accès.
2. Contre-auditer la cotation retardée et son calibrage : rejouer solvable/endommagé, 0/51/56/100 %, prix cohérents, rejet des volumes hors flottant, divergence nulle sans ordre. Ne pas confondre les fonds de projet, dividendes, primes et caisse.
3. Valider la parité du dossier nucléaire et de toutes ses échéances sur une archive isolée, sans changer le contrat. Vérifier la CI sur ce commit. Corriger en PR séparée avant toute mise en ligne.
4. Ensuite seulement, étudier financement en actions et co-investissement avec dilution réelle et registre des droits. Le joueur doit comprendre le prix, le contrôle, la dette et les conséquences avant confirmation.

**Build local de preuve :** `f11df36991a1ae97` · SHA-256 Worker `91e4ba00ca84c74888c615e2cbc8fa7e117c976cb2167a8e4513a77d2b928d03`.
