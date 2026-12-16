# Reprise — Refonte DA Volt Dominion (fiche unique versionnée)

**Référence maquette validée (PC propriétaire, pas encore dans le dépôt) :**
- Structure Conduite « FIGÉE » : `C:\Users\Utilisateur\Documents\Strata\Workspace\VD-MODERNISATION-2026-12-15\reference\maquette-conduite-FIGEE-2026-12-15.html`
- DA cyan/violet « témoin AA » : `...\VD-MODERNISATION-2026-12-15\maquettes\pilotage-cyan-aa.html`
- Commande d'aperçu maquette : ouvrir le fichier dans un navigateur (statique, sans serveur).
- Empreinte du build web courant : voir `git rev-parse HEAD` + hash `BUILD_VERSION` dans `dist/server/index.js`.

**Branche de refonte :** `refonte-ui` (à partir de `main`).
**Build réellement servi :** jamais « en ligne » sans build identifié ; l'aperçu local est `scripts/e2e/preview-owner.mjs <port>` (SQLite jetable, sauvegarde injectée) ou `preview-server.mjs`.

## Palette de référence (jetons DA, AA)
- surfaces : fond `#04070d`, panneau `#0b1220`, panneau2 `#0e1626`, bordure `#1f2d47`
- texte : principal `#e6edf6`, secondaire `#9fb0c8`, tertiaire `#7b8da5`
- accents (guident le regard, n'écrivent pas l'essentiel) : cyan `#22d3ee` / `#7df3ff`, violet `#a78bfa`
- états métier : bien `#3ddc97`, alerte `#f5b84d`, refus `#f76d6d`, info `#5ea2f7` — toujours doublés d'un texte/icône, jamais couleur seule.

## Statut par écran
| Écran | Maquette validée | Intégré | Raccordé moteur | Testé | En ligne | Défaut restant | Prochaine action |
|---|---|---|---|---|---|---|---|
| Bureau + navigation | pilotage-cyan-aa | partiel (shell os) | oui (worker) | navigation vérifiée | non | contrôles fenêtre illisibles (corrigé couche DA, à re-mesurer) | re-mesurer AA + capture clair/sombre |
| Conduite | FIGEE conduite | non (structure à porter) | oui (devis/reçu moteur) | parcours devis sans débit OK (smoke) | non | portage layout FIGEE (entonnoir, bannière, cartes levier) | porter le layout FIGEE sur `#game` |
| Banque | — | non (traitement clair V197) | oui | relevé OK | non | lisibilitéclair/sombre à valider | audit AA clair + sombre |
| Administration | — | non | oui | — | non | idem Banque | idem Banque |
| Atlas / Marchés / Minage / Agenda | — | non | oui | marchés du groupe OK (smoke+live) | non | DA à étendre | étendre jetons DA écran par écran |

## Preuves de contraste (mesures au niveau des jetons)
- Audit live (build sombre) : seuls échecs initiaux = contrôles fenêtre OS `1,09:1` (glyphe sombre sur fond sombre). Corrigé par couche DA (glyphe clair `#cdd6e4` sur `#161e2b`, survol sombre sur cyan). Re-mesure attendue `≥4,5:1`.
- Méthode : `browser_evaluate` luminance WCAG sur le fond réellement sous le texte + contrôle visuel manuel ; seuils 4,5:1 texte courant, 3:1 grand texte/contrôles.

## Règles de reprise
- Ne jamais marquer « en ligne » sans identifier le build servi.
- Ne pas confondre maquette, habillage CSS, intégration moteur et livraison.
- Chaque écran : comprendre ce qu'il montre, pourquoi, et quelle décision il permet.
- Respecter le thème choisi (clair/sombre) ; vérifier 960/1280/1440 px.
- Worker + SQLite = source de vérité ; jamais la sauvegarde réelle pour tester l'interface.