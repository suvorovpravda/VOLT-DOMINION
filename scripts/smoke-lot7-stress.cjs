"use strict";
const fs=require("node:fs"),vm=require("node:vm"),a=require("node:assert/strict");
const js=fs.readFileSync("dist/server/index.js","utf8");
const [G,simulate]=vm.runInNewContext(js.slice(0,js.indexOf("const HTML="))+"\n[GRID,simulateSpotThresholds]",{structuredClone});
const base=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
const plant=(id,k,extra)=>({id,k,z:0,on:true,readyAt:0,wireAt:0,wear:0,repairUntil:0,...extra});
Object.assign(base,{t:240,cash:40000,debt:0,rule:"solo",marketOn:true,supplyHome:true,owned:[0],linked:[0],storageMode:"charge",
 storageArbitrage:true,exchange:180,inspectionAutoRestart:true,done:G.goals.map(x=>x[0]),bankLedger:{opening:40000,start:240,rows:[]},
 plants:[plant(102,"battery",{model:"stationary_10h"}),plant(101,"nuclear",{readyAt:252,wireAt:252})],
 batteryBalances:{102:36},batteryModes:{102:"charge"}});
const cents=x=>Math.round(100000*x), original=JSON.stringify(base), P=G.preview(base,true);
const projection=simulate(G,base,{candidates:[0,60,120],ticks:12});
a.equal(JSON.stringify(base),original);
const alt=projection.alternatives[0];
a.equal(projection.baseline.cashChangeCents,-3815);
a.equal(alt.cashChangeCents,115615);
a.equal(alt.cashDeltaCents,119430);
a.equal(alt.shedMWh.storage,18);
a.equal(P.importPrice,66.3);
a(alt.publicProtected&&alt.publicDeficitMWh<1e-8);
const reference=structuredClone(base), [protectedState]=G.act(base,{type:"dispatchPolicy",k:"automatic",spotCeil:0});
a.notEqual(protectedState,base);
const max={publicDeficitMW:0,priorityLossMW:0}, checks={limit:process.env.VD_LOT7_LONG==="1"?4096:288};
let hours=null;
for(let i=0;i<checks.limit;i++){
 const p=G.preview(reference,true),q=G.preview(protectedState,true);
 max.publicDeficitMW=Math.max(max.publicDeficitMW,q.shortage);
 for(const x of p.sectorTransport){
  const y=q.sectorTransport.find(v=>v.z===x.z);a(y);
  max.priorityLossMW=Math.max(max.priorityLossMW,...x.servedByPriority.map((v,j)=>v-y.servedByPriority[j]));
 }
 G.tick(reference);G.tick(protectedState);
 if(i===11){
  const r=G.diagnosticView(reference,G.preview(reference)), s=G.diagnosticView(protectedState,G.preview(protectedState));
  a.equal(cents(reference.cash),projection.baseline.cashClosingCents);
  a.equal(cents(protectedState.cash),alt.cashClosingCents);
  a.equal(r.lastHour.totals.cashDeltaCents,-3815);
  a.equal(s.lastHour.totals.cashDeltaCents,115615);
  a.equal(r.lastHour.totals.byFlowCents.storageSpotPurchase,-119430);
  a.equal(s.lastHour.totals.byFlowCents.storageSpotPurchase,0);
  a.equal(r.lastHour.totals.reconciliationCents,0);
  a(r.indicators.some(x=>x.id==="storageSpotNegativeAtCurrentSale"));
  a.equal(r.lastHour.totals.byFlowCents.unclassifiedCash,0);
  hours={cashReferenceCents:r.lastHour.totals.cashDeltaCents,cashProtectedCents:s.lastHour.totals.cashDeltaCents,
    benefitCents:alt.cashDeltaCents,sourceImportEURPerMWh:P.importPrice,rechargeSpotCents:r.lastHour.totals.byFlowCents.storageSpotPurchase,
    rechargeAvoidedMWh:alt.shedMWh.storage,publicMWh:alt.publicServedMWh};
 }
}
a(max.publicDeficitMW<1e-7&&max.priorityLossMW<1e-7,JSON.stringify(max));
const open=cents(base.cash),end=cents(protectedState.cash),baseline=cents(reference.cash);
a(end>open&&end>baseline,JSON.stringify({open,end,baseline}));
const report=G.diagnosticView(protectedState,G.preview(protectedState));
a.equal(report.lastDay.observedTicks,288);
a.equal(report.lastDay.totals.reconciliationCents,0);
a.equal(JSON.stringify(base),original);
console.log(JSON.stringify({hours,pairedTicks:checks.limit,openingCents:open,baselineClosingCents:baseline,protectedClosingCents:end,
 improvementCents:end-baseline,protectedGainCents:end-open,max,maxHistory:protectedState.diagnosticHistory.length}));
