/* ============================================================
   Audit de contraste WCAG AA — à exécuter dans la page (browser
   evaluate). Outil de la refonte DA ; voir docs/REPRISE-REFONTE-UI.md.
   ------------------------------------------------------------
   - Composite les arrière-plans semi-transparents (alpha) au lieu
     de les ignorer : un fond rgba(27,36,56,.937) sur #game clair donne
     toujours un fond sombre composite — l'ignorer produisait des
     faux positifs sur le chrome OS (audit 2026-12-16).
   - Gère les dégradés : pire cas = le stop de couleur le plus défavorable.
   - Gère l'opacité des ancêtres (groupe de rendu).
   - Seuils : 4,5:1 texte normal ; 3:1 texte large (>=24px, ou >=18,66px
     en gras >=700) ; les composants UI ne sont pas audités ici.
   Usage : coller le corps de `window.__vdContrastAudit` dans
   browser_evaluate sur la page visée, puis lire le JSON retourné.
   ============================================================ */
window.__vdContrastAudit = function () {
  const srgb = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const lum = ([r, g, b]) => 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b);
  const ratio = (a, b) => { const [h, l] = [lum(a), lum(b)].sort((x, y) => y - x); return (h + 0.05) / (l + 0.05); };
  const parse = (str) => {
    if (!str || str === "transparent" || str === "initial" || str === "unset") return null;
    const m = str.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    if (p.length < 3) return null;
    return { rgb: [p[0], p[1], p[2]], a: p.length > 3 ? p[3] : 1 };
  };
  const over = (fg, bg) => fg.a >= 1 ? fg.rgb : fg.rgb.map((c, i) => c * fg.a + bg[i] * (1 - fg.a));
  const stopsOf = (bgImage) => {
    if (!bgImage || bgImage === "none") return null;
    const out = [];
    const re = /rgba?\([^)]+\)/g; let m;
    while ((m = re.exec(bgImage))) { const p = parse(m[0]); if (p) out.push(p); }
    return out.length ? out : null;
  };
  /* Fond effectif composite en remontant les ancêtres.
     Retourne {rgb, node} — le premier fond opaque rencontré ancre la
     composition ; au-dessus de lui, chaque fond semi-transparent est
     composé dans l'ordre. */
  const effBg = (el) => {
    let stack = [];
    let n = el;
    while (n && n !== document.documentElement.parentNode) {
      const cs = getComputedStyle(n);
      const bc = parse(cs.backgroundColor);
      const stops = stopsOf(cs.backgroundImage);
      if (bc && bc.a > 0) stack.push({ c: bc, node: n });
      else if (stops) stack.push({ c: stops, node: n, grad: true });
      if (bc && bc.a >= 1 && !stops) break; /* opaque : on s'arrête ici */
      n = n.parentElement;
    }
    /* fond de page par défaut */
    let base = { rgb: [255, 255, 255], node: document.documentElement };
    const htmlBg = parse(getComputedStyle(document.documentElement).backgroundColor);
    const bodyBg = parse(getComputedStyle(document.body).backgroundColor);
    if (bodyBg && bodyBg.a >= 1) base = { rgb: bodyBg.rgb, node: document.body };
    else if (htmlBg && htmlBg.a >= 1) base = { rgb: htmlBg.rgb, node: document.documentElement };
    /* composition du haut (élément) vers le bas */
    let acc = null;
    for (let i = stack.length - 1; i >= 0; i--) {
      const { c, node, grad } = stack[i];
      if (grad) {
        /* dégradé : pire cas sur les stops, composés sur l'accumulateur */
        const under = acc || base.rgb;
        let worst = null;
        for (const s of c) {
          const comp = over(s, under);
          const l = lum(comp);
          if (!worst || l < worst.l) worst = { rgb: comp, l, node };
        }
        acc = worst.rgb;
      } else {
        acc = over(c, acc || base.rgb);
      }
    }
    return { rgb: acc || base.rgb, node: (stack[0] && stack[0].node) || base.node };
  };
  const opacityOf = (el) => {
    let o = 1, n = el;
    while (n && n !== document.body) { o *= parseFloat(getComputedStyle(n).opacity || "1"); n = n.parentElement; }
    return o;
  };
  const selector = (el) => {
    if (el.id) return "#" + el.id;
    let path = [], n = el, d = 0;
    while (n && n !== document.body && d < 4) {
      let s = n.localName;
      if (n.classList.length) s += "." + [...n.classList].slice(0, 2).join(".");
      path.unshift(s); n = n.parentElement; d++;
    }
    return path.join(" > ");
  };
  const fails = [], all = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const text = node.textContent.trim();
    if (!text) continue;
    const el = node.parentElement;
    if (!el) continue;
    /* Texte masqué aux technologies d'assistance (décor, icônes, filigranes) :
       WCAG 1.4.3 excepte la « pure decoration » — on n'audit pas son contraste.
       Ajout 2026-12-16 : le filigrane .mkt-banner-id (aria-hidden, opacité .1,
       pointer-events:none) était signalé à tort (ratio 1,21) sur l'écran Marchés. */
    if (el.closest('[aria-hidden="true"]')) continue;
    /* Contrôles inactifs (disabled, aria-disabled, fieldset/optgroup désactivés) :
       WCAG 1.4.3 exempte le texte des composants d'interface inactifs — même
       sémantique qu'axe-core (color-contrast ignore les éléments disabled).
       Exemple : bouton « Demander un crédit » à opacité .52 tant que la trésorerie
       ne le permet pas — l'exemption n'est pas une concession DA, c'est la norme. */
    if (el.closest('button:disabled,input:disabled,select:disabled,textarea:disabled,optgroup:disabled,option:disabled,fieldset:disabled,[aria-disabled="true"]')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const fg0 = parse(cs.color); if (!fg0) continue;
    const op = opacityOf(el); if (op < 0.05) continue;
    const bg = effBg(el);
    /* opacité du groupe : texte recomposé sur le fond */
    const fg = op >= 0.99 ? fg0.rgb : fg0.rgb.map((c, i) => c * op + bg.rgb[i] * (1 - op));
    const size = parseFloat(cs.fontSize);
    const weight = parseInt(cs.fontWeight, 10) || 400;
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const need = large ? 3.0 : 4.5;
    /* texte sur dégradé : pire cas par stop (approximation : fond composite
       déjà le pire stop grâce à effBg ; on affine ici si plusieurs stops) */
    const rr = ratio(fg, bg.rgb);
    const entry = {
      sel: selector(el), text: text.slice(0, 48), fg: cs.color,
      bg: "rgb(" + bg.rgb.map(Math.round).join(",") + ")", bgNode: selector(bg.node),
      size, weight, large, ratio: Math.round(rr * 100) / 100, need,
    };
    all.push(entry);
    if (rr < need) fails.push(entry);
  }
  return { checked: all.length, fails: fails.length, failList: fails.slice(0, 40), sample: all.slice(0, 5) };
};
"audit chargé — appelez window.__vdContrastAudit()";