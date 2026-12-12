// Uses the exact local campaign export, never a production endpoint or account.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const root=require('node:path').resolve(__dirname,'..');
const read=name=>fs.readFileSync(root+'/'+name,'utf8');
const G=require('./load-grid-for-aid.cjs');
const envelope=JSON.parse(fs.readFileSync(process.env.VD_COPY,'utf8'));
assert.equal(envelope.format,'volt-campaign-copy/v2');
assert.equal(Buffer.byteLength(envelope.gameJson),envelope.bytes);
assert.equal(createHash('sha256').update(envelope.gameJson).digest('hex'),envelope.sha256);
const baseline=G.enrich(JSON.parse(envelope.gameJson));
assert.equal(baseline.t,168902);
const e=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const {dossierAidCards}=vm.runInNewContext(read('web/atlas/project-dossier.js')+'\n({dossierAidCards})',{
 e, row:(label,value)=>'<div>'+label+' : '+value+'</div>',money:n=>n+' k€',button:(action,label,attrs)=>'<button data-a="'+action+'" '+attrs+'>'+label+'</button>',liveDisclosures:new Set()
});
const euro=n=>Math.round(n*100000)/100;
const [,veto]=G.act(baseline,{type:'build',k:'battery',z:0});
assert.match(veto,/trésorerie projetée sous 7 jours/);
const fixture=G.enrich(JSON.parse(envelope.gameJson));fixture.cash=30000; // Explicit isolated capital, no rule bypass.
const [copy,msg]=G.act(fixture,{type:'build',k:'battery',z:0});
assert.ok(copy!==fixture,msg);
const battery=copy.projects.at(-1);
const p=G.publicProjects(copy).projects.find(q=>q.seq===battery.seq);
const html=dossierAidCards(p,copy);
const ineligible=p.aidOptions.filter(o=>!o.eligible);
assert.ok(ineligible.length);
for(const o of ineligible){
 assert.ok(html.includes(e(o.reason)),o.key);
 assert.equal(html.includes('data-k="'+o.key+'"'),false,o.key);
}
const blocked=G.publicProjects(baseline).projects.find(q=>q.seq===8&&q.stage==='done');
assert.ok(blocked);
assert.match(dossierAidCards(blocked,baseline),/Les nouvelles demandes se déposent au montage financier, avant le permis/);
const empty={...p,aidOptions:ineligible};
assert.doesNotMatch(dossierAidCards(empty,copy),/<details/);
assert.match(dossierAidCards(empty,copy),/Aucun dépôt possible maintenant/);
console.log(JSON.stringify({test:'eligibilite-aides',tick:baseline.t,dossier:p.seq,eligibles:p.aidOptions.filter(a=>a.eligible).map(a=>a.key),motifs:ineligible.map(a=>[a.key,a.reason]),historique:{id:blocked.seq,motif:blocked.aidBlocker},vetoSansApport:veto,tresorerieTestEUR:euro(fixture.cash)}));
// First lifecycle: granted municipal aid is a reduction, not a receipt.
const [solarBuild]=G.act(fixture,{type:'build',k:'solar',z:0});
assert.ok(solarBuild!==fixture);
const seq=solarBuild.projects.at(-1).seq;
const [sol,aidMessage]=G.act(solarBuild,{type:'projectAidRequest',id:seq,k:'municipal'});
assert.ok(sol!==solarBuild,aidMessage);
const q=sol.projects.at(-1), offer=q.aids.municipal;
assert.equal(offer.status,'pending');
assert.equal(sol.cash,solarBuild.cash,'Submitting a request is not an incoming payment');
const start=sol.t, until=offer.at;
while(sol.t<until)G.tick(sol);
assert.equal(offer.status,'approved');
assert.equal(q.stage,'permit');
assert.equal(q.funded,q.budget-q.deposit-offer.amount);
assert.equal(q.reward,0);
assert.equal(q.rewardPaid,undefined);
assert.equal(sol.municipalPaid[0],fixture.municipalPaid[0]);
assert.match(offer.reason,/pas de versement/);
console.log(JSON.stringify({test:'accord-affectation',dossier:seq,depotTick:start,accordTick:offer.decided,aideEUR:euro(offer.amount),budgetEUR:euro(q.budget),acompteEUR:euro(q.deposit),reserveEUR:euro(q.funded),encaissementEUR:0}));

// Second lifecycle: municipal commissioning bonus actually posts to cash.
const [hydro,hydroMessage]=G.act(fixture,{type:'build',k:'hydro',z:0});
assert.ok(hydro!==fixture,hydroMessage);
const h=hydro.projects.at(-1);
assert.ok(h.reward>0);
assert.equal(h.rewardPaid,undefined);
const through=(s,at)=>{assert.ok(at>=s.t&&at-s.t<7*288);while(s.t<at)G.tick(s);};
through(hydro,h.at);
assert.equal(h.stage,'permit');
through(hydro,h.at);
assert.equal(h.stage,'approved');
const [works,startMessage]=G.act(hydro,{type:'projectStart',id:h.seq});
assert.ok(works!==hydro,startMessage);
const w=works.projects.at(-1);
through(works,w.at);
assert.equal(w.stage,'done');
const [connected,connectionMessage]=G.act(works,{type:'wirePlant',id:w.asset});
assert.ok(connected!==works,connectionMessage);
through(connected,connected.plants.find(a=>a.id===w.asset).wireAt);
const [online,onlineMessage]=G.act(connected,{type:'toggle',id:w.asset});
assert.ok(online!==connected,onlineMessage);
const commission=online.projects.at(-1);
assert.equal(commission.rewardPaid,true);
assert.equal(commission.rewardPaidAt,online.t);
assert.equal(euro(online.cash-connected.cash),euro(commission.reward));
assert.equal(online.municipalPaid[0],online.t);
assert.equal(online.bankLedger.rows.at(-1).label,'Prime municipale · Mise en service');
const [offline]=G.act(online,{type:'toggle',id:w.asset});
const [again]=G.act(offline,{type:'toggle',id:w.asset});
assert.equal(again.cash,offline.cash,'A commissioning bonus cannot repeat');
console.log(JSON.stringify({test:'prime-municipale-distincte',dossier:commission.seq,t:commission.rewardPaidAt,encaissementEUR:euro(commission.reward),caisseAvantEUR:euro(connected.cash),caisseApresEUR:euro(online.cash),rejeuEUR:0}));
