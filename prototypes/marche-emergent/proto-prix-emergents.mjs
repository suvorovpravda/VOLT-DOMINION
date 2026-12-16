// ─────────────────────────────────────────────────────────────────────────────
// PROTOTYPE VD — « marche-emergent »
// Comparaison de deux façons de faire bouger le prix du XCH :
//   A. Formules actuelles  — copie fidèle de xchReferencePriceCents() (engine/xch-market.js)
//   B. Prix émergents      — agents + carnet d'ordres (inspiration BazaarBot / Doran & Parberry)
//
// Zéro risque : tout est en mémoire, déterministe (graine fixe), aucune campagne
// ni sauvegarde touchée. Ce fichier ne dépend d'aucun module du moteur.
// Lancer :  node prototypes/marche-emergent/proto-prix-emergents.mjs
// Sortie   : métriques console + courbes-prix.svg (même dossier)
// ─────────────────────────────────────────────────────────────────────────────
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ICI = dirname(fileURLToPath(import.meta.url));
const TICKS = 2880;          // 10 jours de 288 ticks (rythme réel du marché XCH)
const SHOCK_AT = 1440;       // jour 5 : vague de hashrate
const SHOCK_LEN = 288;       // dure un jour
const GRAINE = 20261216;

// ── PRNG déterministe (mulberry32) ───────────────────────────────────────────
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── A. Prix formules (actuel) — copié de engine/xch-market.js ────────────────
const triangle = (phase, half) => Math.min(phase, half * 2 - phase);
function prixFormule(tick) {
  const slow = triangle(Math.floor(tick / 288) % 28, 14) * 23 - 161;
  const fast = triangle(Math.floor(tick / 12) % 24, 12) * 9 - 54;
  return 3500 + slow + fast;
}
const formule = Array.from({ length: TICKS }, (_, t) => prixFormule(t));

// ── B. Prix émergents (prototype) ────────────────────────────────────────────
// Agents : mineurs (vendent, produisent), acheteurs, spéculateurs.
// Chaque agent a une valorisation qui dérive vers une fondamentale lente.
// Le prix bouge du déséquilibre offre/demande ; les agents s'adaptent un peu.
function marcheEmergent(seed) {
  const rnd = mulberry32(seed);
  const N = 16;
  const agents = [];
  for (let i = 0; i < N; i++) {
    const role = i < 8 ? "mineur" : (i < 12 ? "acheteur" : "speculateur");
    agents.push({
      role,
      v: 3500 * (0.9 + 0.2 * rnd()),   // valorisation initiale
      vCible: 3500,                     // fondamentale lente
    });
  }
  let prix = 3500;
  const hist = [];
  for (let t = 0; t < TICKS; t++) {
    const enChoc = t >= SHOCK_AT && t < SHOCK_AT + SHOCK_LEN;
    let buyVol = 0, sellVol = 0;
    for (const a of agents) {
      // la fondamentale dérive lentement + retour à la moyenne + bruit
      a.vCible *= 1 + (rnd() - 0.5) * 0.0012;
      a.v += (a.vCible - a.v) * 0.008 + (rnd() - 0.5) * 5;
      // pendant le choc, la valorisation effective des mineurs baisse :
      // surproduction, ils bradent pour écouler leur stock
      const vEff = (a.role === "mineur" && enChoc) ? a.v * 0.97 : a.v;
      if (vEff > prix) buyVol += ((vEff - prix) / prix) * 100 * (a.role === "speculateur" ? 1.3 : 1);
      else sellVol += ((prix - vEff) / prix) * 100 * (a.role === "mineur" ? (enChoc ? 3 : 1.2) : 1);
    }
    const total = buyVol + sellVol;
    if (total > 1e-9) {
      prix *= 1 + ((buyVol - sellVol) / total) * 0.006;   // mise à jour progressive
      prix = Math.max(500, Math.min(20000, prix));
    }
    hist.push(prix);
  }
  return hist;
}
const emergent = marcheEmergent(GRAINE);

// ── Métriques ────────────────────────────────────────────────────────────────
function stats(h) {
  const moy = h.reduce((a, b) => a + b, 0) / h.length;
  const ecart = Math.sqrt(h.reduce((a, b) => a + (b - moy) ** 2, 0) / h.length);
  const vols = [];
  for (let i = 1; i < h.length; i++) vols.push(Math.abs(h[i] - h[i - 1]));
  const volMoy = vols.reduce((a, b) => a + b, 0) / vols.length;
  return { moy, ecart, volMoy, min: Math.min(...h), max: Math.max(...h) };
}
// Réaction au choc : prix avant / 50 ticks après / récupération (retour à ±2 %)
function reactionChoc(h) {
  const avant = h[SHOCK_AT - 1];
  const apres = h[SHOCK_AT + 50];
  const delta = ((apres - avant) / avant) * 100;
  let creux = Infinity, creuxAt = SHOCK_AT;
  for (let i = SHOCK_AT; i < Math.min(SHOCK_AT + SHOCK_LEN + 200, h.length); i++) {
    if (h[i] < creux) { creux = h[i]; creuxAt = i; }
  }
  let recuperation = null;
  for (let i = creuxAt; i < h.length; i++) {
    if (h[i] >= avant * 0.98) { recuperation = i - creuxAt; break; }
  }
  return { avant, apres, delta, creux, creuxAt, recuperation };
}
// Corrélation de Pearson entre les deux courbes
function correlation(a, b) {
  const n = a.length;
  const ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i++) { num += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
  return num / Math.sqrt(da * db);
}

const sf = stats(formule), se = stats(emergent);
const rf = reactionChoc(formule), re = reactionChoc(emergent);
const corr = correlation(formule, emergent);
const pct = (x) => `${x >= 0 ? "+" : ""}${x.toFixed(1)} %`;

console.log("─".repeat(74));
console.log(`Marché XCH — ${TICKS} ticks (10 jours) · graine ${GRAINE} · déterministe`);
console.log(`Choc « hashrate » : tick ${SHOCK_AT} (jour 5), surproduction mineurs (vente ×3, valorisation effective −3 %) pendant ${SHOCK_LEN} ticks`);
console.log("─".repeat(74));
console.log("");
console.log("                              Formules (actuel)    Émergents (prototype)");
console.log(`Prix moyen (c/XCH)          ${sf.moy.toFixed(0).padStart(8)}            ${se.moy.toFixed(0).padStart(8)}`);
console.log(`Écart-type                  ${sf.ecart.toFixed(0).padStart(8)}            ${se.ecart.toFixed(0).padStart(8)}`);
console.log(`Volatilité par tick         ${sf.volMoy.toFixed(1).padStart(8)}            ${se.volMoy.toFixed(1).padStart(8)}`);
console.log(`Min / Max                   ${`${sf.min.toFixed(0)} / ${sf.max.toFixed(0)}`.padStart(8)}            ${`${se.min.toFixed(0)} / ${se.max.toFixed(0)}`.padStart(8)}`);
console.log("");
console.log("Réaction au choc de hashrate :");
console.log(`  Formules  : ${rf.avant.toFixed(0)} → ${rf.apres.toFixed(0)} c (${pct(rf.delta)})  — aucune réaction, la formule ignore l'événement`);
console.log(`  Émergents : ${re.avant.toFixed(0)} → ${re.apres.toFixed(0)} c (${pct(re.delta)})`);
console.log(`               creux à ${re.creux.toFixed(0)} c (tick ${re.creuxAt})${re.recuperation !== null ? ` · récupération en ${re.recuperation} ticks` : " · pas de récupération sur la fenêtre"}`);
console.log("");
console.log(`Corrélation des deux courbes : ${corr.toFixed(3)}  (≈0 → le prix émergent ne suit pas la formule)`);
console.log("");

// ── SVG : les deux courbes ───────────────────────────────────────────────────
function svgDeuxCourbes(a, b) {
  const W = 920, H = 420, M = { t: 34, r: 24, b: 46, l: 64 };
  const iw = W - M.l - M.r, ih = H - M.t - M.b;
  const all = [...a, ...b];
  const lo = Math.min(...all) * 0.97, hi = Math.max(...all) * 1.03;
  const X = (i) => M.l + (i / (a.length - 1)) * iw;
  const Y = (p) => M.t + (1 - (p - lo) / (hi - lo)) * ih;
  const chemin = (h) => h.map((p, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(p).toFixed(1)}`).join("");
  const xJour = (j) => M.l + (j * 288 / (a.length - 1)) * iw;
  let grille = "";
  for (let g = Math.ceil(lo / 250) * 250; g < hi; g += 250) {
    grille += `<line x1="${M.l}" y1="${Y(g).toFixed(1)}" x2="${W - M.r}" y2="${Y(g).toFixed(1)}" stroke="#182338" stroke-width="1"/>` +
      `<text x="${M.l - 8}" y="${(Y(g) + 4).toFixed(1)}" fill="#7b8da5" font-size="11" text-anchor="end" font-family="monospace">${g}</text>`;
  }
  let axes = "";
  for (let j = 0; j <= 10; j += 2) {
    axes += `<text x="${xJour(j).toFixed(1)}" y="${H - 14}" fill="#7b8da5" font-size="11" text-anchor="middle" font-family="monospace">J${j}</text>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#070c15"/>
  <text x="${M.l}" y="20" fill="#e6edf6" font-size="14" font-family="sans-serif" font-weight="600">Marché XCH — formules (actuel) vs prix émergents (prototype)</text>
  ${grille}${axes}
  <rect x="${xJour(5).toFixed(1)}" y="${M.t}" width="${(xJour(6) - xJour(5)).toFixed(1)}" height="${ih}" fill="#f76d6d" opacity="0.10"/>
  <text x="${((xJour(5) + xJour(6)) / 2).toFixed(1)}" y="${M.t + 14}" fill="#f76d6d" font-size="10" text-anchor="middle" font-family="sans-serif">choc hashrate</text>
  <path d="${chemin(a)}" fill="none" stroke="#7b8da5" stroke-width="1.6" stroke-dasharray="5 3"/>
  <path d="${chemin(b)}" fill="none" stroke="#22d3ee" stroke-width="1.8"/>
  <g font-family="sans-serif" font-size="12">
    <line x1="${M.l + 6}" y1="${H - 34}" x2="${M.l + 30}" y2="${H - 34}" stroke="#7b8da5" stroke-width="1.6" stroke-dasharray="5 3"/>
    <text x="${M.l + 36}" y="${H - 30}" fill="#9fb0c8">Formules (actuel)</text>
    <line x1="${M.l + 170}" y1="${H - 34}" x2="${M.l + 194}" y2="${H - 34}" stroke="#22d3ee" stroke-width="1.8"/>
    <text x="${M.l + 200}" y="${H - 30}" fill="#9fb0c8">Prix émergents (prototype)</text>
  </g>
</svg>`;
}
const svgPath = join(ICI, "courbes-prix.svg");
writeFileSync(svgPath, svgDeuxCourbes(formule, emergent), "utf8");
console.log(`Courbes écrites : ${svgPath}`);
console.log("─".repeat(74));