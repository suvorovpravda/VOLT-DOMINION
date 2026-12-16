# Recette axe : Conduite et Opérateur

Depuis la racine du dépôt, sous Node 24 :

```bash
npm ci --prefix scripts/a11y
npm exec --prefix scripts/a11y -- playwright install chromium
python3 scripts/build.py
VD_A11Y_OUT=/tmp/volt-a11y.json node scripts/a11y/conduite.cjs
```

Sous PowerShell, définir `$env:VD_A11Y_OUT = "$env:TEMP/volt-a11y.json"` avant de lancer Node. Sans cette variable, le résumé est toujours affiché et le verdict est inchangé. `CHROMIUM` peut pointer vers un exécutable local et sa version est enregistrée. `VOLT_QA_CHECKOUT` permet de viser un arbre témoin déjà compilé. Aucun compte de production n'est utilisé.

Le Worker tourne sur SQLite mémoire avec une partie synthétique en pause. Le banc interdit les mutations depuis Chromium, compare l'état SQLite avant/après, vérifie les deux écrans sur les deux apparences macOS/Ubuntu à 960/1280/1440 px, et échoue sur une violation axe ou une erreur JS. Le seul chemin d'axe est fourni par le harnais depuis la dépendance verrouillée, sous l'origine de test ; aucune dérogation à la politique CSP, aucun CDN et aucun ajout au Worker.

Le JSON conserve l'intégralité des résultats axe, dont les résultats `incomplete`. Ceux-ci demandent une vérification manuelle ; un résultat sans violation sur ces écrans n'est ni un audit complet ni une certification WCAG.
