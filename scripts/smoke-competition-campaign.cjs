"use strict";
const assert=require("node:assert/strict"), fs=require("node:fs"), vm=require("node:vm");
const inputs=[...fs.readFileSync("scripts/build.py","utf8").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(m=>m[1]);
const G=vm.runInNewContext(inputs.map(x=>fs.readFileSync(x,"utf8")).join("\n")+"\nGRID",{structuredClone});
const s=G.fresh();s.rule="rivals";s.cash=2e6;s.marketOn=false;s.owned=[0,1];s.linked=[0,1];
const counts={offshore:0,concession:0,"marché public":0,offre:0}, seen=new Set(), price=[];
const time0=s.t;
for(let i=0;i<28*288;i++){
 G.tick(s);
 for(const e of s.competition?.journal??[])if(!seen.has(e.id)){
  seen.add(e.id);counts[e.kind]=(counts[e.kind]??0)+1;
 }
 if(i%72===0){
  const p=G.preview(s),c=G.competitionView(s,p);
  if(c.zones[0].deltaEURPerMWh<0)price.push(c.zones[0].deltaEURPerMWh);
  assert(c.entries.length<=42&&(s.competition?.journal.length??0)<=128);
  assert(s.rivals.every(r=>r.cash>=0));
  assert(k0(p.output)&&k0(p.demand)&&Number.isFinite(s.cash));
 }
}
function k0(x){return Number.isFinite(x)&&x>=0;}
assert.equal(s.t-time0,28*288);
assert(counts.offshore>4&&counts["marché public"]>4&&counts.offre>1&&price.length>8);
assert(!(s.bankLedger?.rows??[]).some(x=>x.label.includes('partenariat concurrent')),"Aucune offre non signée ne doit toucher la caisse.");
assert.equal(s.competition.pacts.length,0);
console.log(JSON.stringify({ticks:s.t-time0,days:28,counts,journalBound:128,observedEvents:seen.size,hubPressureSamples:price.length,minimumEURPerMWh:Math.min(...price),unapprovedTransfers:0}));
