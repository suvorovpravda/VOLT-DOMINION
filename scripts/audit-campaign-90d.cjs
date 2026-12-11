/* Simulations de recette uniquement, sans réseau ni accès aux comptes. */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const files = [...read("scripts/build.py").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(m => m[1]);
assert.ok(files.length && files.at(-1) === "engine/grid.js");
const G = vm.runInNewContext(files.map(read).join("\n") + "\n;GRID");
const day = Math.round(24 / G.STEP);
const month = 30 * day;
const asSaved = s => JSON.parse(JSON.stringify(s));
const near = (a, b, message, eps = 1e-6) => {
  assert.ok(Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= eps, `${message}: ${a} / ${b}`);
};
const action = (s, input) => {
  const [next, message] = G.act(s, input);
  assert.ok(next !== s, `${input.type}: ${message}`);
  return next;
};
function reconcile(s) {
  const j = G.bankingView(s, true).bankStatement;
  assert.ok(j.rows.length <= 400);
  let balance = j.opening, id = 0;
  for (const r of j.rows.slice().reverse()) {
    assert.ok(r.id > id, "identifiant de mouvement croissant");
    id = r.id;
    balance += r.amount;
    near(balance, r.balance, "solde après opération");
    if (r.flows) {
      near(r.income - r.expense, r.amount, "recettes - charges = mouvement");
      near(Object.values(r.flows).reduce((a, b) => a + b, 0), r.amount, "détail des flux = mouvement");
    }
  }
  near(balance, s.cash, "relevé = trésorerie du moteur");
}
function reserve(s, deliver) {
  const id = 90001 + Number(deliver);
  // Injection d'une offre de test seule. Signature, routage et clôture réels.
  s.missionOffers.unshift({k:"storage",z:0,id,hours:24,target:19,award:470,bond:55,until:s.t+day});
  s = action(s, {type:"tender", id});
  if (!deliver) return s;
  const route = G.publicTenders(s).active.routes.find(r => r.key === "public");
  assert.ok(route.eligible, route.reason);
  return action(s, {type:"tenderRoute", k:route.key, quote:route.token});
}
function run(difficulty,auto=false) {
  let s = G.configure(G.campaign("normal","rivals"), "aix", difficulty, "producer", {guide:false});
  assert.ok(s);
  if(auto)s=action(s,{type:"inspectionAuto",k:"on"});
  const initial={cashK:s.cash,debtK:s.debt};
  let restored = null, covered = 0, need = 0, below = 0, incidents = 0, stopped = 0, starts = 0, automaticStarts = 0, loanId = null;
  const milestones = [];
  if (difficulty === "easy") {
    const q = G.multiCreditView(s, G.preview(s)).offers.find(o=>o.id==="boreal"&&o.amount===500);
    assert.ok(q?.ok, q?.reason);
    s = action(s,{type:"externalCreditSign",k:q.id,amount:q.amount,quote:q.quote});
    loanId = s.termLoans.at(-1).id;
  }
  for (let i=0; i<3*month; i++) {
    if (difficulty === "easy" && (i === 31*day || i === 61*day)) s=reserve(s,i===31*day);
    if (i === 5*day) s=action(s,{type:"toggle",id:s.plants[0].id});
    if (i === 5*day+12) {
      assert.equal(s.plants[0].on,false,"arrêt manuel dure jusqu'à l'ordre de reprise");
      s=action(s,{type:"toggle",id:s.plants[0].id});
      assert.equal(s.plants[0].on,true);
    }
    if (i % 12 === 0) {
      for (const row of G.publicInspections(s).restart.filter(r=>r.canStart)) {
        assert.equal(s.plants.find(p=>p.id===row.id).on,false);
        s=action(s,{type:"inspectionRestart",id:row.id});
        assert.equal(s.plants.find(p=>p.id===row.id).on,true);
        starts++;
      }
    }
    const p=G.preview(s);
    const eps=1e-7;
    near(p.output+p.imported+p.discharged, p.served+p.spot+p.charged+p.mineMW+p.h2MW, "bilan électrique",eps);
    assert.ok(p.imported<=p.exchange+eps && p.served<=p.demand+eps && p.shortage>=-eps);
    if (s.plantEvent?.at === s.t) incidents++;
    if (s.plants.some(p=>p.inspection)) stopped++;
    if (s.cash < 0) below++;
    covered += p.sold;
    need += p.demand * G.STEP;
    const activeBefore=auto?s.plants.filter(p=>p.inspection?.until===s.t+1):[];
    G.tick(s);
    if(auto)automaticStarts+=activeBefore.filter(p=>p.on&&!p.inspection).length;
    if (restored && i < month+12) {
      G.tick(restored);
      near(restored.cash,s.cash,"reprise : trésorerie");
      near(restored.debt,s.debt,"reprise : dette");
      near(restored.sold,s.sold,"reprise : livraison");
      assert.equal(restored.t,s.t);
    }
    if ((i+1)%day === 0) reconcile(s);
    if ((i+1)%month === 0) {
      const j = G.bankingView(s,true).bankStatement;
      assert.equal(j.clipped,true,"l'historique doit élaguer sans perdre son solde d'ouverture");
      if (i+1===month) {
        restored=s; // branche témoin jamais sérialisée
        s=G.enrich(asSaved(s));
        if (loanId != null) {
          const loan = s.termLoans.find(l=>l.id===loanId);
          assert.equal(loan.paid,1);
          assert.ok(loan.balance<500 && loan.balance>0);
        }
      }
      milestones.push({day:(i+1)/day,cashK:+s.cash.toFixed(1),debtK:+s.debt.toFixed(1),coveragePct:+(100*covered/need).toFixed(2),hoursNegative:+(below*G.STEP).toFixed(2)});
    }
  }
  assert.ok(incidents>0 && stopped>0 && starts+automaticStarts>0,"incidents, contrôles et reprises observés");
  if (difficulty === "easy") {
    assert.equal(s.missionDone,1);
    assert.equal(s.failedMissions,1);
    assert.equal(s.termLoans.find(l=>l.id===loanId).paid,3);
  }
  return {difficulty,initial,automaticStarts,milestones,incidents,inspectionHours:+(stopped*G.STEP).toFixed(2),manualRestarts:starts,contracts:{delivered:s.missionDone,failed:s.failedMissions}};
}
function emergency() {
  let s = G.configure(G.campaign("normal","rivals"),"aix","realistic","producer",{guide:false});
  s.cash = 5; // trésorerie volontairement fragile, en k€
  if (s.marketOn) s = action(s,{type:"market"});
  for (const p of s.plants.filter(p=>p.on)) s = action(s,{type:"toggle",id:p.id});
  assert.ok(G.preview(s).shortage>0);
  for (let i=0; i<day; i++) G.tick(s);
  assert.ok(s.cash<0 && s.financeWarn,"découvert visible, sans gel silencieux");
  reconcile(s);
  const deficit = s.cash, before = s.t;
  const idle=G.enrich(asSaved(s));
  const outage=G.preview(s).shortage;
  s=action(s,{type:"market"});
  const importsOnly=G.preview(s).shortage;
  assert.ok(importsOnly<outage,"le spot recrée une fourniture partielle");
  for (const p of s.plants.filter(p=>!p.on)) s=action(s,{type:"toggle",id:p.id});
  near(G.preview(s).shortage,0,"reprise de la fourniture par production et import combinés");
  for (let i=0; i<day; i++) { G.tick(s); G.tick(idle); }
  assert.equal(s.t,before+day);
  assert.ok(s.sold>idle.sold,"la fourniture rétablie ne signifie pas forcément retour au bénéfice");
  reconcile(idle);
  reconcile(s);
  return {deficitK:+deficit.toFixed(1),cashAfterOneDayK:+s.cash.toFixed(1),shortageImportsOnlyMW:+importsOnly.toFixed(2),cashIfStillOffK:+idle.cash.toFixed(1)};
}
function arrears() {
  let s=G.configure(G.campaign("normal","rivals"),"aix","easy","producer",{guide:false});
  const offer=(state,bank)=>G.multiCreditView(state,G.preview(state)).offers.find(o=>o.id===bank&&o.amount===500);
  const sign=o=>({type:"externalCreditSign",k:o.id,amount:o.amount,quote:o.quote});
  const q=offer(s,"boreal");
  assert.ok(q?.ok,q?.reason);
  s=action(s,sign(q));
  for (let i=0; i<20; i++) s=action(s,{type:"cryptoBuy",k:"BTC",amount:200});
  const id=s.termLoans.at(-1).id, due=s.termLoans.at(-1).due;
  const readLoan=()=>s.termLoans.find(l=>l.id===id);
  // Avance sans action utilisateur ; n'injecte le choc de caisse qu'au voisinage de l'échéance.
  while (s.t<due-1) {
    if (s.t%12===0) for (const row of G.publicInspections(s).restart.filter(r=>r.canStart)) {
      s=action(s,{type:"inspectionRestart",id:row.id});
    }
    G.tick(s);
  }
  s.cash=-100; delete s.bankLedger; // ouvre un nouveau relevé fictif après le choc
  if (s.marketOn) s=action(s,{type:"market"});
  for (const p of s.plants.filter(p=>p.on)) s=action(s,{type:"toggle",id:p.id});
  const beforeDebt=s.debt;
  G.tick(s);
  assert.equal(readLoan().lateSince,due);
  assert.equal(readLoan().paid,0);
  near(s.debt,beforeDebt,"aucun amortissement de capital en cas d'impayé");
  assert.equal(G.creditDecision(s).available,0);
  const blocked=offer(s,"neon");
  assert.match(blocked.reason,/impayée/i);
  assert.equal(G.act(s,sign(blocked))[0],s,"l'offre impayée est refusée côté moteur");
  for (let i=0; i<=day; i++) G.tick(s);
  assert.equal(s.creditWatch.freeze.reason,"cash");
  const review=s.creditWatch.freeze.reviewAt;
  s=G.enrich(asSaved(s));
  assert.equal(readLoan().lateSince,due);
  s=action(s,{type:"fleetSell",k:"BTC"});
  s=action(s,{type:"market"});
  for (const p of s.plants.filter(p=>!p.on && !p.inspection)) s=action(s,{type:"toggle",id:p.id});
  G.tick(s);
  assert.equal(readLoan().lateSince,null);
  assert.equal(readLoan().paid,1);
  const entries=G.bankingView(s,true).bankStatement.rows.filter(r=>r.label.startsWith("Prêt #"+id+" ·"));
  assert.equal(entries.length,2,"capital et intérêts séparés, un seul prélèvement");
  const principal=entries.find(r=>r.label.includes("capital"));
  near(s.debt,beforeDebt+principal.amount,"le capital seul réduit la dette");
  assert.equal(G.creditDecision(s).available,0,"la suspension n'est pas levée par le seul paiement");
  while (s.t<review) G.tick(s);
  assert.equal(s.creditWatch.freeze,null);
  assert.ok(G.creditDecision(s).available>0,"ligne rétablie après revue du compte");
  assert.equal(readLoan().paid,1,"pas de double prélèvement après sauvegarde et reprise");
  reconcile(s);
  const again=offer(s,"neon");
  assert.equal(again.ok,false,"lever le gel ne garantit pas un nouvel emprunt");
  assert.ok(again.ratio<again.minimum);
  assert.match(again.reason,/revenus.*échéances/i);
  assert.ok(G.act(s,sign(again))[0]===s,"un devis externe reste refusé si les revenus sont insuffisants");
  return {lateAt:due,paymentCount:readLoan().paid,accountLineK:G.creditDecision(s).available,
    cashAtReviewK:+s.cash.toFixed(1),externalReason:again.reason};
}
const args=process.argv.slice(2);
const result=args.includes("--compare-restart")?{manual:run("easy"),automatic:run("easy",true)}:args.includes("--arrears")?{arrears:arrears()}:args.includes("--emergency")?{emergency:emergency()}:
  {emergency:emergency(),campaigns:["easy","medium","realistic"].map(run),arrears:arrears()};
console.log(JSON.stringify(result,null,2));
