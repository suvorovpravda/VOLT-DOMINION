<p align="center">
  <img src="docs/screenshots/01-accueil.png" alt="Volt Dominion — centre de conduite européen" width="100%"/>
</p>

<h1 align="center">⚡ VOLT DOMINION</h1>

<p align="center">
  <b>Empire énergétique · Stratégie · Europe</b><br/>
  <i>Choisis tes implantations, pilote tes réseaux et négocie tes positions.</i>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/statut-build_priv%C3%A9_V177-22d3ee?style=flat-square" alt="Statut : build privé V177"/>
  <img src="https://img.shields.io/badge/plateforme-Web_%C2%B7_PC_%C2%B7_Mac-8b5cf6?style=flat-square" alt="Plateforme : Web, PC, Mac"/>
  <img src="https://img.shields.io/badge/moteur-JS_d%C3%A9terministe-22d3ee?style=flat-square" alt="Moteur : JavaScript déterministe"/>
  <img src="https://img.shields.io/badge/sauvegarde-serveur_D1-8b5cf6?style=flat-square" alt="Sauvegarde : serveur D1"/>
  <img src="https://img.shields.io/badge/joueur-solo_%C2%B7_campagne-22d3ee?style=flat-square" alt="Joueur : solo, campagne persistante"/>
</p>

---

## ⚡ L'essentiel

**Volt Dominion** est un jeu de stratégie et de gestion d'entreprise énergétique. Tu démarres producteur local, tu apprends à survivre aux contraintes du réseau, tu te développes jusqu'aux contrats publics, puis tu affrontes des entreprises à l'échelle européenne.

Produire, stocker, raccorder, financer et vendre forment **une seule économie** — pas des mini-jeux indépendants. Un déficit déclenche un arbitrage réel entre clients, stockage, industrie et minage ; un équipement ne consomme ni ne rapporte sans courant.

---

## 🖥️ En images

**Tableau de bord de campagne** — trésorerie, production, demande, prix appliqué et santé du réseau, en un coup d'œil.
<img src="docs/screenshots/02-tableau-de-bord.png" alt="Tableau de bord de campagne" width="100%"/>

**Marchés** — prix spot, choc énergétique 2022, journal de la concurrence, PPAs industriels et couverture à terme.
<img src="docs/screenshots/03-marches.png" alt="Panneau Marchés" width="100%"/>

**Marché Chia (XCH)** — carnet d'ordres XCH–EUR, cours de référence et historique simulé sur 24 heures.
<img src="docs/screenshots/04-marche-chia.png" alt="Marché Chia XCH" width="100%"/>

**Minage** — ferme Chia, calcul GPU, arbitrage énergétique et mobilisation des batteries et dépôts.
<img src="docs/screenshots/05-minage.png" alt="Panneau Minage" width="100%"/>

---

## 🎮 Le jeu en bref

| Domaine | Ce que tu fais |
|---|---|
| **Réseau** | Raccorder, importer, stocker et distribuer l'électricité ; arbitrer entre clients, batteries et industrie. |
| **Production** | Solaire, éolien, hydraulique, nucléaire, gaz, pétrole, hydrogène — chaque filière a ses règles et ses délais. |
| **Marchés** | Prix spot, contrats PPA, couverture à terme, marché du CO₂, bourse des sociétés, concurrents actifs. |
| **Chia & crypto** | Monter une ferme, plotter, exploiter des ASIC et du calcul GPU, vendre tes XCH sur un carnet réel. |
| **Entreprise** | Banque, prêts, engagements, R&D, fournisseurs, RH — et des banques aux profils distincts. |
| **Europe** | De la prospection locale aux interconnexions européennes, territoire par territoire. |

---

## 🧱 Sous le capot

- **Moteur JavaScript pur et déterministe** — la simulation est rejouable à graine identique ; aucun état caché piloté par l'interface.
- **Client web bundlé** — interface « bureau » (dock, fenêtres, panneaux) jouable dans le navigateur, PC et Mac.
- **Worker Cloudflare + D1** — sauvegarde de campagne côté serveur, horloge autoritative, reprise sans régression.
- **Prototype Godot 4** — client natif PC/Mac en parallèle, cohérent avec la simulation web.
- **Tests et recette** — la CI GitHub vérifie le code ; les parcours sont recettés sur des campagnes témoins avant mise en ligne.

---

## 🚦 Où en est le jeu ?

**En ligne** (build privé `V177`) : sauvegarde serveur, pause, reprise de gestion, raccordements, stockage, centrales, marché Chia/GPU, devis et reçus.

**En cours** : recette élargie des parcours, équilibrage longue campagne, refonte visuelle, client natif, distribution.

> Le jeu est publié sur une **instance privée** ; ce dépôt synchronise les sources et la feuille de route. Une PR ouverte, un banc vert ou un prototype ne sont pas une livraison — seul le jeu vérifié compte.

Détail honnête, carte par carte : [ROADMAP.md](ROADMAP.md) · [État technique](docs/ETAT-TECHNIQUE.md) · [Dossier produit](docs/dossier-produit-2026-12-11.md).

---

## 🛠️ Pour les développeurs

```bash
# Construire le bundle web + worker
python scripts/build.py

# Lancer l'aperçu local (bac à sable en mémoire, ne touche pas la production)
node scripts/e2e/preview-server.mjs 8787
```

- La couche **marché émergent** (prix XCH simulés par des agents) existe derrière un drapeau `VOLT_XCH_MARKET_EMERGENT`, **désactivé par défaut** ; la référence de prix reste la formule déterministe.
- Tests smoke : `scripts/smoke-xch-market.cjs`, `scripts/smoke-xch-emergent.cjs`.
- Contribuer : cloner le dépôt, lire [ROADMAP.md](ROADMAP.md) et [docs/ETAT-TECHNIQUE.md](docs/ETAT-TECHNIQUE.md), reproduire les tests sur une partie reproductible. Aucun secret ni campagne réelle dans Git.

---

<p align="center">
  <sub>Volt Dominion · Solo PC · Sauvegarde serveur · Aucun e-mail demandé · Moteur déterministe</sub>
</p>