"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const js=[...fs.readFileSync("scripts/build.py","utf8").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(x=>fs.readFileSync(x[1],"utf8")).join("\n");
const {G,view,farmReport}=vm.runInNewContext(js+"\n;({G:GRID,view:chiaView,farmReport:chiaFarmReport})",{structuredClone});
const equal=(a,b,why)=>assert.ok(Math.abs(a-b)<1e-9,why??(a+" ≠ "+b));
const act=(s,a)=>{const [next,msg]=G.act(s,a);assert.ok(next!==s,msg);return next;};
const names=z=>z===0?"Aix":"Étang de Berre";
const sample=s=>{const p=G.preview(s),state=JSON.stringify(s),out=view(s,p.importPrice,p.chia,names,{priceCents:4321});assert.equal(JSON.stringify(s),state,"Projection en lecture seule");return {p,out};};
let s=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
s.owned=[0,1];s.linked=[0,1];s.gridRoutes={1:{capacityMW:100}};
s.t=60;s.marketOn=false;
s.plants=[0,1].flatMap(z=>[0,1].map(i=>({id:30+z*2+i,k:"nuclear",z,on:true,wear:0,readyAt:0,repairUntil:0})));
s.uid=35;
s=act(s,{type:"chiaOrder",k:"one",site:0,settle:"store"});
s=act(s,{type:"chiaOrder",k:"sixteen",site:1,settle:"store"});
s=act(s,{type:"chiaOrder",k:"four",site:1,settle:"store"});
const offered=G.chiaPlotServiceQuote(s,2);assert.ok(offered);
s=act(s,{type:"chiaPlotService",id:2,quote:offered.token});
let {p,out}=sample(s);
assert.deepEqual(Array.from(out.report.sites.map(x=>[x.site,x.farms,x.poweredFarms]),x=>Array.from(x)),[[0,1,1],[1,2,2]]);
assert.equal(out.report.stepMinutes,5);assert.equal(out.report.cashEUR,s.cash*1000);
assert.equal(out.price,43.21);assert.equal(out.farms[1].report.economics.breakEvenEURPerMWh,null,"Aucun seuil de production sans plot");
assert.equal(out.farms[1].report.queue.kind,"client");
assert.equal(out.farms[1].report.queue.remainingPlots,offered.plots);
assert.equal(out.farms[0].report.queue.kind,"farm");
assert.equal(out.farms[1].report.queue.status,"running");
equal(out.report.totals.powerW,p.chia.kw*1000);
equal(out.report.totals.energyKWh,p.chia.kw*G.STEP);
equal(out.report.totals.importEnergyKWh,p.chia.buy*1000*G.STEP);
equal(out.report.totals.importCostEUR,p.chia.buy*G.STEP*p.importPrice);
function advance(ticks,check){
 const acc={energy:0,importEUR:0};
 for(let i=0;i<ticks;i++){
  const {p,out}=sample(s);acc.energy+=out.report.totals.energyKWh;acc.importEUR+=out.report.totals.importCostEUR;
  const trace=G.energyCashTrace(s,p);
  equal(trace.loads.miningChia.energy*1000,out.report.totals.energyKWh);
  equal(trace.spotUsage.miningChia.amountEUR,out.report.totals.importCostEUR);
  if(check)check(out);
  const before=s.t;s=G.tick(s);assert.equal(s.t,before+1);
 }
 return acc;
}
const base=out.report.totals;
const acc=advance(36);
({p,out}=sample(s));
const powered=out.report.totals;
equal(powered.lifetimeKWh-base.lifetimeKWh,acc.energy);
equal(powered.lifetimeImportEUR-base.lifetimeImportEUR,acc.importEUR);
assert.ok(out.farms[2].plots>0);
const f=out.farms[2].report,m=f.economics;
assert.ok(m.breakEvenEURPerMWh>0);
equal(m.breakEvenEURPerMWh,m.nominalSaleEURPerDay*1000/m.nominalEnergyPerDayKWh,"EUR / MWh ; ne pas confondre kWh et MWh");
equal(m.nominalSaleEURPerDay,f.nominalXCHPerDay*43.21*.99);
assert.ok(out.farms[1].plotJob.done>0);
const before=out.farms.map(f=>({plots:f.plots,xch:f.xch,pending:f.pendingXCH,job:f.plotJob&&[f.plotJob.done,f.plotJob.progress]}));
for(const a of s.plants)a.on=false;
const cut=advance(24,out=>{
 assert.equal(out.report.totals.powerW,0);
 assert.equal(out.report.totals.activePlots,0);
 assert.equal(out.report.totals.projectedXCHPerDay,0);
 assert.equal(out.farms[1].report.queue.status,"waiting-power");
 assert.equal(out.farms[1].report.queue.reason,"network-first");
});
assert.deepEqual(sample(s).out.farms.map(f=>({plots:f.plots,xch:f.xch,pending:f.pendingXCH,job:f.plotJob&&[f.plotJob.done,f.plotJob.progress]})),before);
equal(cut.energy,0);equal(cut.importEUR,0);
const hypothetical=farmReport({site:0,siteName:"Aix",plotCount:10,targetPlots:20,computeProgressHours:1,plotHours:2,atTick:60,paused:false,
 dispatch:{kw:1,boughtKW:.25},operatingPowerKW:1,lifetimeKWh:1,lifetimeImportEUR:.25,paidXCH:0,pendingXCH:0,poolXCHPerPlotDay:.1,
 xchPriceCents:4000,spotEURPerMWh:100,stepHours:1/12,saleFeeRate:.01});
equal(hypothetical.importPowerW,250);equal(hypothetical.importEnergyKWh,.25/12);
equal(hypothetical.importCostEUR,.25/12*.1);equal(hypothetical.economics.breakEvenEURPerMWh,1650);
const ctx=vm.createContext({e:String,row:(a,b)=>a+": "+b,button:(k,b,attrs)=>"<button data-a="+k+" "+attrs+">"+b+"</button>",
 caseMoment:t=>"t="+t,hardwareOrderPanel:()=>"",unit:(x,u)=>x+" "+u});
const render=vm.runInContext(fs.readFileSync("web/atlas/compute-network.js","utf8")+"\nmineChiaScreen",ctx);
const html=render(out,{},{speed:1});
for(const label of ["Bilan","Étang de Berre","Plots actifs","Seuil électrique","Vendre ou programmer","data-a=xch-open-market"]){
 assert.ok(html.toLowerCase().includes(label.toLowerCase()),label);
}
assert.doesNotMatch(html,/data-k="(?:sell|auto)"/,"Le relevé ne propose plus d’ordre hors carnet");
console.log(JSON.stringify({sites:out.report.sites.map(x=>({z:x.site,farms:x.farms,powerW:x.powerW,energyKWh:x.energyKWh,activePlots:x.activePlots,queuedPlots:x.queuedPlots})),
 poweredSteps:36,cutSteps:24,energyConsumedKWh:acc.energy,cutEnergyKWh:cut.energy,breakEvenEURPerMWh:m.breakEvenEURPerMWh}));
console.log("PASS Chia : trois fermes sur deux sites, lecture pure, réconciliation de chaque pas, seuil en €/MWh et file client immobile sans courant.");
