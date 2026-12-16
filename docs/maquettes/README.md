# Maquettes validées — références versionnées

Copies conformes des maquettes validées par le propriétaire (15/12/2026),
originale sur le PC du propriétaire, reprises ici pour que la référence soit
vérifiable par n'importe qui sans accès à un autre disque.

| Fichier | Provenance (PC propriétaire) | SHA-256 | Taille |
|---|---|---|---|
| `maquette-conduite-FIGEE-2026-12-15.html` | `VD-MODERNISATION-2026-12-15\reference\maquette-conduite-FIGEE-2026-12-15.html` | `210316DBC43D8301D80A158E4C75347ED887BE2160A5C97F876C98E3DC758C6A` | 57 117 o |
| `pilotage-cyan-aa.html` | `VD-MODERNISATION-2026-12-15\maquettes\pilotage-cyan-aa.html` | `5F9D66CE35D923DD1446DD0AA2BE891B599825DA8DCFE88E4C4E79B8F1363312` | 38 332 o |

- Les deux fichiers sont statiques : s'ouvrir directement dans un navigateur,
  sans serveur. Ce sont des **maquettes de référence**, pas le client jouable.
- Le client jouable est le Worker bundlé (`dist/server/index.js`) servi par
  `node scripts/e2e/preview-server.mjs <port>` (SQLite jetable en mémoire).
- Empreinte du build servi : `git rev-parse HEAD` + hash SHA-256 de
  `dist/server/index.js` + `BUILD_VERSION` embarqué (voir fiche
  `docs/REPRISE-REFONTE-UI.md`).
- Identique à `VD-MODERNISATION-2026-12-15\maquettes\conduite-maquette.html`
  (même SHA-256) : la version FIGÉE fait foi.