"use strict";
// Genuine campaign exports are local inputs. This runner never contacts the live site.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),{createHash}=require("node:crypto");
const sha=b=>createHash("sha256").update(b).digest("hex");
const load=file=>{
 const src=fs.readFileSync(file,"utf8");
 return {hash:src.match(/const BUILD_VERSION="([a-f0-9]+)"/)?.[1]??null,
  G:vm.runInNewContext(src.slice(0,src.indexOf("const HTML="))+"\nGRID",{structuredClone})};
};
const input=process.env.VD_COPY,base=process.env.VD_BASE_WORKER;
if(!input||!base)throw Error("Export de campagne et Worker Lot 4 requis.");
const source=fs.readFileSync(input),envelope=JSON.parse(source),raw=envelope.gameJson;
assert.equal(envelope.format,"volt-campaign-copy/v2");
assert.equal(sha(raw),envelope.sha256);
assert.equal(Buffer.byteLength(raw),envelope.bytes);
const state=JSON.parse(raw),old=load(base),now=load("dist/server/index.js");
const original=()=>JSON.parse(raw);
const fields=["t","cash","debt","rep","owned","linked","plants","projects","mining","fuels","bankLedger","termLoans","rivals","offshoreProjects","privateLinks","upstream","batteryBalances","charge","rescue","insolvency"];
const keep=(s,k)=>JSON.stringify(s[k]);
const b=old.G.enrich(original()),s=now.G.enrich(original());
for(const field of fields){
 assert.equal(keep(s,field),keep(b,field),"Régression au chargement : "+field);
 if(Object.hasOwn(state,field)&&state[field]!==null)assert.equal(keep(s,field),keep(state,field),"Données source modifiées : "+field);
}
const p0=old.G.preview(b),p1=now.G.preview(s);
const compareFields=["net","demand","output","served","shortage","powerPrice","marginal","imported","exchange","sectorTransport","batteries","chia","fuelBreakdown","physicalFuelUse"];
for(const field of compareFields)assert.equal(keep(p0,field),keep(p1,field),"Différence physique/comptable au tick initial : "+field);
const a=now.G.campaignAgenda(s,now.G.cashRunway(s,p1,true).events), bank=now.G.multiCreditView(s,p1), help=now.G.projectAidDesk(s);
const clock={jour:p1.w.day,heure:p1.w.hourInt,minute:p1.w.minute};
console.log(JSON.stringify({preuve:"import sur copie réelle déjà exportée",clock,t:s.t,sourceRevision:envelope.revision,sourceBuild:envelope.version,baseline:old.hash,candidate:now.hash,
 fieldsConserved:fields.length,comparisons:compareFields.length,inventory:{plants:s.plants.length,projects:s.projects.length,loans:s.termLoans?.length??0,lots:s.mining.fleet.length},
 cashEUR:s.cash*1000,debtEUR:s.debt*1000,servedMW:p1.served,demandMW:p1.demand,deficitMW:p1.shortage,spot:p1.powerPrice,agenda:a.length,bank:bank.establishments.length,aidModels:help.catalog.length}));
const epsilon=1e-7, close=(a,b)=>assert(Math.abs(a-b)<epsilon,JSON.stringify({a,b})), ticks=Number(process.env.VD_REAL_TICKS??576);
let moves=0,cashMin=s.cash,maxDeficit=0;
for(let i=0;i<ticks;i++){
 now.G.tick(s);
 assert(Number.isFinite(s.cash)&&Number.isFinite(s.debt));
 if(i%12===0){
  const p=now.G.preview(s),c=now.G.competitionView(s,p);
  const sectors=p.sectorTransport;
  for(const x of sectors){
   close(x.injectionPowerMW-x.servedPowerMW,x.netExportPowerMW+x.curtailedPowerMW);
   assert(x.capacityPowerMW===null||Math.abs(x.netExportPowerMW)<=x.capacityPowerMW+epsilon);
  }
  moves=Math.max(moves,c.entries.length);maxDeficit=Math.max(maxDeficit,p.shortage);cashMin=Math.min(cashMin,s.cash);
 }
}
assert.equal(s.t-state.t,ticks);
console.log(JSON.stringify({preuve:"exploitation sans ordre sur copie",ticks,moves,maxDeficitMW:maxDeficit,cashMinimumEUR:cashMin*1000,cashEndEUR:s.cash*1000}));
const c=now.G.enrich(original()), before=now.G.preview(c);
const [challenged,note]=now.G.act(c,{type:"crisisStart",k:"reference",quote:"ec1:start:"+c.t});
if(challenged===c){
 console.log(JSON.stringify({preuve:"arbitrage",status:"scénario bloqué par règle de cette partie",note}));
}else{
 let capped=0,peak=0;
 const shockTicks=Number(process.env.VD_CRISIS_TICKS??288);
 for(let step=0;step<shockTicks;step++){
  const p=now.G.preview(challenged), no=now.G.preview({...challenged,energyCrisis:null});
  close(p.crisis.spotDeltaEURPerMWh,p.powerPrice-no.powerPrice);
  close(p.crisis.gasDeltaEURPerMWhThermal,p.prices.gas-no.prices.gas);
  if(p.imported>=p.exchange-epsilon)capped++;
  peak=Math.max(peak,p.crisis.spotDeltaEURPerMWh);
  now.G.tick(challenged);
 }
 const p=now.G.preview(challenged), panel=now.G.crisisView(challenged,p,true);
 const usable=panel.scenarios.find(x=>x.eligible);
 let executed=null;
 if(usable){
  const [n,m]=now.G.act(challenged,{type:"crisisApply",k:usable.k,quote:usable.token});
  assert.notEqual(challenged,n,m);const next=now.G.preview(n);
  close(next.served,usable.servedPowerMW);
  for(let i=0;i<p.sectorTransport.length;i++)
   assert(next.sectorTransport[i].servedByPriority.every((n,j)=>n>=p.sectorTransport[i].servedByPriority[j]-epsilon));
  executed={k:usable.k,kind:usable.target,servedBeforeMW:p.served,servedAfterMW:next.served,deltaEURPerHour:usable.deltaMarginCentsPerHour/100};
 }
 console.log(JSON.stringify({preuve:"choc sur copie indépendante",ticks:shockTicks,gazInitial:before.prices.gas,gaz:panel.gasEURPerMWhThermal,peakSpotDelta:peak,importSaturatedTicks:capped,scenarios:panel.scenarios.map(x=>({key:x.target??x.k,eligible:x.eligible,deltaEURPerHour:x.deltaMarginCentsPerHour/100})),executed}));
 // If the campaign naturally has no available action, test reactivation of
 // market purchases on a third clone, not by modifying the source export.
 if(!executed&&challenged.marketOn){
  const [off,offNote]=now.G.act(challenged,{type:"market"});
  if(off!==challenged&&!off.marketOn){
   const idle=now.G.preview(off), options=now.G.crisisView(off,idle,true);
   const q=options.scenarios.find(x=>x.k==="market"&&x.eligible);
   if(q){
    const [restored,m]=now.G.act(off,{type:"crisisApply",k:"market",quote:q.token});
    assert.notEqual(restored,off,m);
    const effect=now.G.preview(restored);close(effect.served,q.servedPowerMW);
    assert(effect.served>=idle.served-epsilon);assert.equal(restored.cash,off.cash);
    console.log(JSON.stringify({preuve:"comparatif forcé sur troisième copie : marché coupé puis réactivé",
     servedBeforeMW:idle.served,servedAfterMW:effect.served,importBeforeMW:idle.imported,importAfterMW:effect.imported,
     deltaEURPerHour:q.deltaMarginCentsPerHour/100,immediateDebitEUR:0,until:restored.crisisPolicy.until}));
   }
  }else console.log(JSON.stringify({preuve:"comparatif forcé non applicable",offNote}));
 }
}
assert.equal(sha(fs.readFileSync(input)),sha(source));
