"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync("dist/server/index.js","utf8");
const engine="engine/spot-simulator.js";
const prefix=src.slice(0,src.indexOf("const HTML="));
const extra=fs.existsSync(engine)&&!prefix.includes("function simulateSpotThresholds(")?fs.readFileSync(engine,"utf8"):"";
const [G,simulate]=vm.runInNewContext(prefix+"\n"+extra+"\n[GRID,typeof simulateSpotThresholds==='function'?simulateSpotThresholds:null]",{structuredClone});
assert.equal(typeof simulate,"function","simulateur apparié de seuil disponible");
const fixture=()=>{
 const s=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
 Object.assign(s,{cash:600000,rule:"solo",marketOn:true,supplyHome:true,owned:[0],linked:[0],storageMode:"charge",storageArbitrage:true,dispatchPolicy:{profile:"local",spotCeil:null}});
 s.plants=[{id:101,k:"nuclear",z:0,on:true,readyAt:0,wireAt:0,wear:0},{id:102,k:"battery",z:0,model:"stationary_10h",on:true,readyAt:0,wireAt:0,wear:0}];
 s.batteryBalances={102:60};
 return s;
};
const s=fixture(), prior=JSON.stringify(s), out=simulate(G,s,{candidates:[null,0,3000],ticks:12});
assert.equal(out.ok,true,JSON.stringify(out));
assert.equal(out.profile,"local");assert.equal(out.ticks,12);assert.equal(out.currentCeiling,null);
assert.equal(out.alternatives.length,3);assert.equal(JSON.stringify(s),prior,"aucune mutation ni commande dans la campagne");
const [same,cut,high]=out.alternatives;
assert.equal(same.cashDeltaCents,0);assert.equal(high.cashDeltaCents,0);
assert.equal(cut.publicProtected,true);assert.equal(cut.worstSectorPriorityLossMW,0);
assert.ok(cut.shedMWh.storage>1);assert.equal(cut.shedMWh.localMining,0);
assert.equal(cut.cashDeltaCents,cut.cashClosingCents-out.baseline.cashClosingCents);
assert.ok(Number.isSafeInteger(cut.cashDeltaCents));
assert.equal(cut.ppaPenaltyCents,0);assert.equal(cut.ppaShortageMWh,0);
for(const bad of [{candidates:[]},{candidates:[1,2,3,4,5]},{candidates:[null,null]},{candidates:[-1]},{candidates:["100"]},{candidates:[1.1]},{candidates:[3001]},{candidates:[10],ticks:13},{candidates:[10],ticks:0}]){
 assert.equal(simulate(G,s,bad).ok,false);
}
console.log(JSON.stringify({profile:out.profile,ticks:out.ticks,baseline:out.baseline,alternative:cut}));
const signed=fixture(), terms={kind:"industrial",z:0,mw:4,rate:115,days:30};
const quote=G.ppaQuote(signed,terms);
assert.equal(quote.ok,true,quote.reason);
const [ppa]=G.act(signed,{type:"ppaSign",...terms,quote:quote.token,requestRef:"b1be8d8b-42ae-4b07-8f93-e8ca2849a200"});
assert.notEqual(ppa,signed);
const contract=simulate(G,ppa,{candidates:[0]}), only=contract.alternatives[0];
assert.equal(only.publicProtected,true);
assert.equal(only.ppaMWh,0);
assert.ok(Math.abs(only.ppaShortageMWh-4)<1e-8&&Math.abs(only.shedMWh.ppa-4)<1e-8);
assert.ok(only.ppaPenaltyCents>0&&contract.baseline.ppaRevenueCents>0);
// A locally harmful option is never "protected" just because its national
// service and cash look fine. This controlled adapter isolates the comparator.
const testGuard={
 STEP:G.STEP,enrich:s=>s,tick:s=>{s.t++;return s;},
 act:(s,a)=>[{...s,ceiling:a.spotCeil},""],
 preview:s=>{
  const changed=s.ceiling===0&&s.t>11;
  return {spotProtection:{profile:"automatic",spotCeil:s.ceiling??null,publicSpotMW:0,paused:changed},
   sectorTransport:[{z:0,servedPowerMW:2,servedByPriority:changed?[0,2,0]:[1,1,0],deficitPowerMW:0},
    {z:1,servedPowerMW:2,servedByPriority:changed?[2,0,0]:[1,1,0],deficitPowerMW:0}],
   client:{critical:{served:2,unserved:0}},shortage:0,served:4,charged:0,mineMW:0,fleetIsolated:0,chia:{kw:0},imported:0,demand:4};
 }
};
const poor=simulate(testGuard,{hq:"fixture",t:11,cash:40},{candidates:[0],ticks:2}).alternatives[0];
assert.equal(poor.publicProtected,false);
assert.equal(poor.firstPublicDeteriorationTick,12);
assert.equal(poor.worstSectorPriorityLossMW,1);
assert.equal(poor.worstCriticalLossMW,0);
if(process.env.VD_SPOT_LONG==="1"){
 const N=4096,base=fixture();base.cash=40_000;
 base.exchange=160;
 const [trial]=G.act(base,{type:"dispatchPolicy",k:"local",spotCeil:0});
 const reference=structuredClone(base);
 let maxDeficit=0,maxDeterioration=0,minCash=trial.cash,shedStorage=0,cutTicks=0;
 let opTrial=0,opBase=0;
 for(let i=0;i<N;i++){
  const baseline=G.preview(reference,true),protectedNow=G.preview(trial,true);
  maxDeficit=Math.max(maxDeficit,protectedNow.shortage);
  for(const a of baseline.sectorTransport){
   const b=protectedNow.sectorTransport.find(x=>x.z===a.z);
   assert(b);maxDeterioration=Math.max(maxDeterioration,b.deficitPowerMW-a.deficitPowerMW,...a.servedByPriority.map((v,j)=>v-b.servedByPriority[j]));
  }
  maxDeterioration=Math.max(maxDeterioration,protectedNow.client.critical.unserved-baseline.client.critical.unserved);
  if(protectedNow.spotProtection.paused)cutTicks++;
  shedStorage+=Math.max(0,baseline.charged-protectedNow.charged)*G.STEP;
  opTrial+=protectedNow.net;opBase+=baseline.net;
  G.tick(reference);G.tick(trial);minCash=Math.min(minCash,trial.cash);
 }
 const cents=k=>Math.round(k*100000),close=cents(trial.cash),refClose=cents(reference.cash),start=cents(base.cash);
 assert.equal(trial.t-base.t,N);assert.equal(reference.t-base.t,N);
 assert.ok(maxDeficit<1e-7&&maxDeterioration<1e-7,JSON.stringify({maxDeficit,maxDeterioration}));
 assert.ok(minCash>0&&close>start&&close>refClose&&opTrial>opBase,JSON.stringify({minCash,close,start,refClose,opTrial,opBase}));
 assert.ok(cutTicks>0&&shedStorage>0);
 console.log(JSON.stringify({pairedTicks:N,openingCents:start,baselineCashCents:refClose,protectedCashCents:close,cashBenefitCents:close-refClose,
 protectedAbsoluteGainCents:close-start,minProtectedCashCents:cents(minCash),operatingBenefitCents:cents(opTrial-opBase),
 cutoffTicks:cutTicks,rechargeShedMWh:shedStorage,maxPublicDeficitMW:maxDeficit,maxPriorityDeteriorationMW:maxDeterioration}));
}
