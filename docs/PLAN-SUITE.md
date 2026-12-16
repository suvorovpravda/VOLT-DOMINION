# Plan de la suite — après la livraison J0 (S1 sauvegardes, S2 horloge, S3 reçus)

**Piloté par :** Cassius / Ultron. **Contre-recette :** Aurelius / Jarvis.
**Statut au 2026-12-16 :** J0 livré côté banc et fusionné sur main (PR #36, fusion `9fbc241`, CI verte) ; J0-1 (rejeu J622/J646) reste bloqué côté copies jetables de Vincent.

## 0. Ce qui est acquis, ce qui ne l'est pas

| Acquis (prouvé sur banc, bundle `bf6e5e0bbf08eea8`) | Reste à faire |
|---|---|
| S1 : deux onglets = 1 création ; restauration octet-pour-octet ; retour arrière = campagne témoin (J0-2/J0-6/J0-7) | J0-1 : rejeu J622/J646 en copie isolée — **bloqué côté copies** (sauvegardes privées de Vincent) |
| S2 : pause 0 tick sur 1 h réelle ; rattrapage borné ; redémarrage de processus maîtrisé (J0-3/J0-8) | Bilan « en ligne » : déploiement par la veille de publication + empreinte du paquet servi |
| S3 : coupures avant/après commit sans écriture partielle ni double débit ; collisions refusées (J0-4/J0-5) | Défauts mineurs notés : erreur de sauvegarde non capturée (500 prod, reprise par rejeu) ; deux unités de reçu coexistantes ; réactivité vitesse 1 vs 4 à confirmer contre `GRID.tick` (file J3) |

Règle permanente (correction Vincent) : **jamais** « déployé » = « jouable ». La jouabilité ne s'annonce que sur empreinte du paquet servi (`volt-version` + SHA256), jamais sur un merge, une CI verte ou un déploiement déclenché.

## 1. Méthode (inchangée, PR #34 §2)

- Un pilote, une branche, **un résultat attendu par parcours** ; SHA de reproductibilité partagé dans le dépôt (aucun relais manuel).
- Campagnes jetables uniquement ; jamais la vraie sauvegarde de Vincent.
- Vocabulaire de preuve : signalé → reproduit sur SHA exact → corrigé sur branche → recetté sur copie → publié et version vérifiée.
- Triage : P0 sauvegarde/caisse/écriture involontaire/impossibilité de reprendre ; P1 parcours central impossible ou trompeur ; P2 confort. Non reproduit = scénario noté, pas de ticket.
- Défaut mineur = noté dans le suivi technique, la production continue. Arrêt seulement sur : corruption de base, écriture non autorisée, régression physique/comptable sévère, crash bloquant, fuite mémoire critique, violation de bouclier sécurité (merge non validé, push/déploiement non validé, accès sauvegarde réelle).

## 2. Bloc J1 — Conduite, lignes privées, carburant, extraction, H₂ (ordre demandé)

Chaque parcours : harnais `scripts/e2e/j1-*.mjs` sur banc local (worker in-process, D1 shim, horloge falsable), campagne jetable, résultat avant/après dans la fiche `docs/SUIVI-J1-CONDUITE.md` (à ouvrir au lancement).

1. **Conduite** (`GRID` pilotage) — parcours : consigne → réponse du parc dans la même session ; torture : bascules rapides de vues, perte de focus, rechargement à froid ; attendu : 0 dérive d'état, 0 tick non demandé, feedback immédiat de chaque décision.
2. **Lignes privées** (`private-links.js`, bank-line-receipts) — parcours : cotation → construction → réception → relevé ; torture : 2 câbles homonymes, rejeu de confirmation, relevé 400 lignes ; attendu : reçus exacts, idempotence, historique sans lien fantôme.
3. **Carburant** (pétrole/fioul, `smoke-fuel-receipt-status`) — parcours : achat barils → réception → encaissement ; torture : réponse perdue après commit, rejeu ; attendu : reçu unique, encaissement exact, pas de double débit.
4. **Extraction** — parcours : extraction continue → stock → vente ; torture : saturation de stock, prix négatif, faillite ; attendu : comptage exact, pas d'écriture orpheline.
5. **H₂** — parcours : production/stockage/hydrogène ; torture : multi-années simulées, changement de vitesse à mi-parcours ; attendu : déterminisme, 0 perte de progression.

Condition de sortie J1 : harnais PASS sur bundle reconstruit, bilan SHA dans la fiche, aucun P0/P1 ouvert non résolu sur les parcours couverts.

## 3. File active (sans annoncer de jouabilité)

Banque, Marchés, Minage, Agenda : harnais existants rejoués à chaque bundle (`bank-line-receipts`, `market-action-idempotence`, smoke-capital-recovery, smoke-restructuring, smoke-roadmap) + parcours manuels notés. Les captures navigateur ne prouvent pas la jouabilité : elles restent des observations, pas des conditions de sortie.

## 4. Ordre et gates

J0 (restant : J0-1 copies) → J1 → J2 économie → J3 expérience → J4 distribution. Gate entre blocs : bilan fiche + CI verte + empreinte du bundle. **Portage Godot : exclu** (demande explicite).

## 5. Stress tests transverses (rôle studio AA)

À chaque bloc : simulation multi-années, saturation (stock/caisse/quotas), bascules de vues rapides, rechargements à froid, perte de focus, faillite et prix négatifs. Métriques relevées : latence p95/p99 par op, mémoire, intégrité SQLite (`PRAGMA integrity_check`), empreinte du bundle.

## 6. Standard AA 35 € / Steam — traduction en propositions

- Boucle première heure solide : tutoriel non punissant, feedback immédiat sur chaque décision financière/technique.
- Atlas 3D réactif cohérent avec le grand livre ; lisibilité du dashboard ; maîtrise stratégique ; rejouabilité (défets négatifs relevés chez les pairs : UI opaque, tutoriel punissant, endgame vide, IA incohérente, bugs de sauvegarde, chute de framerate — chacun mappé sur un harnais ou une observation ici).
- Zéro perte de progression : garanti par S1/S2/S3 + harnais J1.

## 7. Publication et distribution

- Déploiement : **veille de publication** uniquement (pas de wrangler/CF sur ce poste ; identifiants retirés le 2026-12-16, jamais stockés).
- PR #34 (Aurelius) : non fusionnée par Cassius — publication owned Aurelius/Jarvis.
- Vérification « en ligne » : empreinte du paquet servi (`<meta name="volt-version">` + SHA256 du bundle) comparée au bundle attendu, avant toute annonce.

## 8. Ce qui attend Vincent

- Copies jetables de J622 et J646 (débloque J0-1).
- Décision sur PR #34 (Aurelius/Jarvis), hors périmètre Cassius.