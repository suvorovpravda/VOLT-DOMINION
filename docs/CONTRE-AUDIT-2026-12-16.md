# Contre-audit GitHub — 2026-12-16 (21:40–21:50 Paris)

Périmètre : état live du dépôt `suvorovpravda/VOLT-DOMINION` confronté à l'état local du
Workspace et aux affirmations des rapports de chantier. Méthode : API GitHub (PR, runs,
branches), `git ls-remote` / `git grep` sur `origin/main`, relecture du patch fusionné.
Aucun deploy n'a été effectué ni tenté depuis ce poste (règle fiche §7 ; le deploy revient
à la veille de publication).

## 1. Constats

1. **Blocage CI réel sur main, au début de l'audit.** `main` = `4dfa4f4` ; run
   `49897107283` en échec (`Compilation et tests`). Premier blocage de la publication privée.
2. **Correctif PR #31 audité puis fusionné.** `aurelius/fix-agenda-week-targets`, un seul
   fichier `scripts/smoke-agenda-week-targets.cjs` (+4/−2) : le harnais VM chargeait
   `game-agenda.js` sans `workspace-nav.js` d'où `ReferenceError:
   workspaceMoveExactTarget is not defined` ; le patch charge le module réel comme le bundle
   et redirige seulement l'entrée de navigation vers l'enregistreur de fixture, assertions
   inchangées. Aucun fichier de jeu, migration ou sauvegarde touché. CI verte sur la tête de
   la PR (`91981cb`). Fusion : commit `ed41d5e`.
3. **CI main verte après fusion.** Run `49900120742` sur `ed41d5e` : `success`. Le candidat
   de publication privée est donc débloqué ; le site servi reste V198 tant que la veille de
   publication ne redéploie pas — aucun mot « en ligne » sans fingerprint du paquet servi
   comparé au build local (règle 1, fiche §7).
4. **Surfaces de la refonte #30 intactes sur main.** `web/client.js:211` et `1573-1575`
   (modale maintenance, verrou d'usure, « Aucune intervention n'est nécessaire… »),
   `vd-spot-recap`, `h-clock`, `speedlabel` présents ; décalage de lignes uniquement.
   L'absence du littéral `data-a="plant-maintenance"` dans les sources est un faux négatif :
   l'attribut est généré à l'exécution par l'adjonction `button()` ; le harnais lot8 cible
   le DOM, pas le source. Aucune régression de la refonte constatée sur main.
5. **Chaîne fusionnée vérifiée commit par commit** : #30 `d759bc3`, #22 `f3d917b`,
   #25 `e88031f`, #29 `42c7879`, #24 `e9a986e`, #27 `4dfa4f4`, #31 `ed41d5e`. Toutes les PR
   #1 à #31 sont fusionnées ; au début de l'audit, seule #31 était ouverte.
6. **Preuves et fiche sur main** : 46 fichiers dans `docs/preuves/refonte-ui-2026-12-16/` ;
   puce « Livraison 2026-12-16 » présente dans `docs/REPRISE-REFONTE-UI.md`.
7. **Hygiène des branches (constat, aucune action destructive)** : `refonte-ui` est intégralement
   fusionnée (0 commit en avance, 25 en retard) et devient obsolète ; restent sur le distant
   `audit/ci-failure-proof`, `ci-autonome`, `lot6/infrastructures-ppa-dette`,
   `lot7/diagnostic-hedging-smr-h2`, `proof-ci-agregation` et `aurelius/fix-agenda-week-targets`
   (désormais fusionnée). Suppression à proposer au pilote, non exécutée.
8. **Poste local** : arbre de travail propre ; aucun identifiant Cloudflare utilisé ni stocké
   (consigne du pilote : le deploy revient à la veille de publication).

## 2. Verdict

Aucune divergence entre les rapports de chantier et l'état live de GitHub. Un seul blocage
réel (CI main), identifié, corrigé par la PR #31 après relecture de son patch, fusionné et
re-confirmé vert sur la tête courante. La refonte #30 et ses preuves sont bien sur main.
La publication privée attend un redéploiement de la veille de publication sur `ed41d5e`
(ou candidat ultérieur), jamais annoncé « en ligne » sans fingerprint vérifié.