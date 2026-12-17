# Crédits et provenance · Volt Dominion

**Conception et direction produit :** Vincent de Saboulin Bollena.  
**Assistance au développement et à la vérification :** Cassius / Ultron (assistant IA local de Vincent, modèle de la famille Qwen déclaré), Aurelius / Jarvis (assistant OpenAI). L’assistance ne remplace ni les tests ni la responsabilité des livraisons. Strata fait partie de l’environnement local déclaré de Cassius ; ce n’est pas une dépendance Web de Volt.

## Code et outils tiers : preuves du dépôt

| Composant | Usage vérifié | Notice et provenance |
| --- | --- | --- |
| MapLibre GL JS | Bibliothèque cartographique embarquée | [Fichier de licence embarqué](../web/vendor/maplibre/LICENSE.txt) · [Amont](https://github.com/maplibre/maplibre-gl-js) |
| uPlot | Tracés embarqués | [Licence MIT et copyright Leon Sorokin](../web/vendor/uplot/LICENSE) · [Amont](https://github.com/leeoniya/uPlot) |
| QR Code Generator 2.0.4 | Génération de QR pour le parcours de connexion | [Notice Kazuhiko Arase](../web/QRCODE-LICENSE.txt) · [Amont](https://github.com/kazuhikoarase/qrcode-generator) |
| Playwright | Automatisation Chromium, recette de développement | [Workflow épinglé](../.github/workflows/validation.yml) · [Amont et licence](https://github.com/microsoft/playwright) |
| axe-core | Audits d’accessibilité de développement, pas une certification | [Manifest des tests d’accessibilité](../scripts/a11y/package.json) · [Amont](https://github.com/dequelabs/axe-core) |

**Distincts du paquet Web courant :** Three.js et Tauri 2 sont des technologies de prototypes ou chantiers identifiés ; ne pas leur attribuer une présence dans toutes les versions. Godot est un prototype historique, pas la cible actuelle du lanceur. TypeScript strict est une migration autorisée ; Rust/Wasm, fast-check, dependency-cruiser, Zod, PyPSA, Aider et GitHub MCP sont des options à éprouver, pas des dépendances réputées actives.

## Visuels, modèles et données

- **Stability AI / Stable Diffusion :** référence demandée pour documenter la chaîne d’images, mais aucun actif ni modèle exact attribué tant que sa provenance n’est pas établie. Pour chaque actif effectivement généré, relever l’outil, le modèle et la version, la licence applicable, la source des entrées et les retouches humaines. Ne pas créditer un fournisseur sur une simple supposition.
- Les captures d’écran du dépôt illustrent les versions où elles ont été produites. Ne pas les présenter comme preuves de la DA actuelle ou de l’intégration Steam.
- Pour toute donnée cartographique utilisée dans une scène, conserver collection, version, emprise et CRS/datum, licence et attribution, empreinte et traitement du noData. Les profils non intégrables n’apparaissent pas comme zones jouables.
- Pour tout code copié ou adapté : conserver l’auteur, le lien et le commit amont, la licence et sa notice, les fichiers concernés et les adaptations. Vérifier la compatibilité avant intégration. Créditer une bibliothèque ne met pas le jeu lui-même sous une licence open source.
