#!/usr/bin/env node
// Démo CI autonome — Volt Dominion.
//
// Réplique la logique d'agrégation de scripts/recette-joueur-v182.cjs (correctif M1) :
// un échec d'étape est compté (vdFailedSteps), tracé (ligne aggregation-echecs) et
// rend le processus rouge (exitCode=1) au lieu d'être avalé par l'étape suivante.
//
// Modes :
//   --mode nominal                    toutes les étapes passent          → job VERT (exit 0)
//   --mode injecte                    une étape Playwright échoue exprès → job ROUGE (exit 1)
//   --mode injecte --sans-agregation  même échec, SANS le correctif M1   → job VERT À TORT (exit 0)
//                                      (démonstration du défaut que le correctif corrige)
//
// Ce script ne touche à aucune donnée réelle : il n'ouvre qu'une page locale
// (setContent) dans un Chromium jetable. Aucune sauvegarde, aucun réseau applicatif.
'use strict';
const { existsSync } = require('node:fs');

const argv = process.argv.slice(2);
const has = (n) => argv.includes('--' + n);
const arg = (n, def) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] ? argv[i + 1] : def; };
const mode = arg('mode', 'nominal');
const avecAgregation = !has('sans-agregation');
if (!['nominal', 'injecte'].includes(mode)) { console.error('Mode inconnu : ' + mode + ' (attendu : nominal|injecte)'); process.exit(2); }

const log = (test, data = {}) => console.log(JSON.stringify({ test, ...data }));
let vdFailedSteps = 0;
let totalSteps = 0;

// Même sémantique que step() de la recette patchée : un échec est journalisé,
// compté et l'exécution CONTINUE (les étapes suivantes ne sont pas masquées).
async function step(name, fn) {
  totalSteps++;
  try {
    const x = await fn();
    log(name, typeof x === 'object' && x ? x : { ok: x ?? true });
    if (avecAgregation && x && typeof x === 'object' && x.ok === false) vdFailedSteps++;
    return x;
  } catch (e) {
    if (avecAgregation) vdFailedSteps++;
    log(name, { ok: false, error: String((e && e.message) || e).replace(/\s+/g, ' ').trim().slice(0, 460) });
    return null;
  }
}

(async () => {
  log('demarrage', { mode, sansAgregation: !avecAgregation, node: process.version });

  await step('arborescence', () => {
    const requis = ['README.md', '.github/workflows/validation.yml', 'scripts/ci-demo-recette.cjs'];
    const manquants = requis.filter((f) => !existsSync(f));
    if (manquants.length) throw new Error('fichiers manquants : ' + manquants.join(', '));
    return { ok: true, fichiersVerifies: requis.length };
  });

  await step('navigateur-playwright', async () => {
    let pw = null;
    try { pw = require('playwright'); } catch { /* repli ci-dessous */ }
    if (!pw) {
      log('note', { simulate: true, raison: 'playwright introuvable localement — étape simulée, logique d\'agrégation identique' });
      if (mode === 'injecte') throw new Error('ÉCHEC INJECTÉ (simulé) : assertion volontairement fausse');
      return { ok: true, navigateur: 'simulation' };
    }
    const browser = await pw.chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      await page.setContent('<!doctype html><html><head><title>VD</title></head><body><h1>VOLT-DOMINION</h1></body></html>');
      const titre = await page.title();
      const h1 = await page.locator('h1').textContent();
      // En mode injecté, l'assertion est volontairement fausse : c'est l'échec Playwright injecté.
      const titreAttendu = mode === 'injecte' ? 'VOLT-DOMINION-FAUX' : 'VD';
      if (titre !== titreAttendu) {
        throw new Error('titre inattendu : « ' + titre + ' » ≠ « ' + titreAttendu + ' »' + (mode === 'injecte' ? ' (échec Playwright INJECTÉ)' : ''));
      }
      return { ok: true, navigateur: 'chromium', titre, h1 };
    } finally {
      await browser.close();
    }
  });

  await step('suite-non-masquee', () => ({
    ok: true,
    note: 'cette étape s\'exécute AFTER l\'échec : sans agrégation, un job vert à tort la masquerait',
  }));

  await step('bilan-final', () => ({
    ok: true,
    etapes: totalSteps,
    etapesEnEchec: vdFailedSteps,
    donneesReelles: 'aucune — page locale via setContent, Chromium jetable, aucune sauvegarde touchée',
  }));

  // Cœur du correctif M1 : si une étape a échoué, la CI doit être ROUGE.
  if (avecAgregation && vdFailedSteps > 0) {
    log('aggregation-echecs', { failedSteps: vdFailedSteps });
    process.exitCode = 1;
  }

  if (mode === 'nominal') {
    log('verdict', { job: 'VERT', exitCode: process.exitCode || 0, attendu: 'exit 0' });
  } else if (avecAgregation) {
    log('verdict', { job: 'ROUGE', exitCode: process.exitCode, attendu: 'exit 1 — l\'échec injecté a été agrégé' });
  } else {
    log('verdict', { job: 'VERT-À-TORT', exitCode: 0, attendu: 'exit 0 MALGRÉ l\'échec — défaut sans le correctif M1' });
  }
})().catch((e) => { console.error(e); process.exit(2); });