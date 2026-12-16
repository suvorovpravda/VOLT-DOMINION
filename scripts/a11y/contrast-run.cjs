/* ============================================================
   Pilote d'audit de contraste WCAG AA — refonte DA Volt Dominion.
   ------------------------------------------------------------
   Pour chaque écran × skin (mac / ubuntu) : ouvre l'aperçu local,
   entre en campagne, navigue via window.pcGo, injecte le corps de
   scripts/e2e/contrast-audit.page.js (page.evaluate, hors CSP) et
   appelle window.__vdContrastAudit(). Sort en JSON ; exit 1 si au
   moins un échec AA, exit 2 si erreur d'exécution.
   Usage : node scripts/a11y/contrast-run.cjs [port] [vue1 vue2 ...]
   Vues : overview map fuels mining agenda. Outil de test —aperçu
   uniquement, jamais la sauvegarde réelle. Voir docs/REPRISE-REFONTE-UI.md.
   ============================================================ */
const {chromium} = require('playwright');
const fs = require('fs');
const path = require('path');
const AUDIT = fs.readFileSync(path.join(__dirname, '..', 'e2e', 'contrast-audit.page.js'), 'utf8');
const port = process.argv[2] || 8787;
const views = process.argv.slice(3).length ? process.argv.slice(3) : ['overview', 'fuels'];
const origin = `http://localhost:${port}`;

(async () => {
  const browser = await chromium.launch();
  const report = [];
  for (const skin of ['mac', 'ubuntu']) {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 800}});
    await ctx.addInitScript((s) => { try { localStorage.setItem('volt-appearance', s); } catch (e) {} }, skin);
    const page = await ctx.newPage();
    await page.goto(origin, {waitUntil: 'domcontentloaded'});
    await page.getByRole('button', {name: 'Continuer la campagne'}).click();
    await page.waitForTimeout(1200);
    for (const v of views) {
      await page.evaluate((vue) => { if (window.pcGo) window.pcGo(vue); }, v);
      await page.waitForTimeout(900);
      await page.evaluate(AUDIT);
      const r = await page.evaluate(() => window.__vdContrastAudit());
      report.push({skin, view: v, checked: r.checked, fails: r.fails, failList: r.failList.slice(0, 6)});
    }
    await ctx.close();
  }
  await browser.close();
  console.log(JSON.stringify(report, null, 1));
  const total = report.reduce((a, r) => a + r.fails, 0);
  process.exit(total ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });