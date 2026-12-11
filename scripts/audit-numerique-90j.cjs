"use strict";
// Partie isolée, moteur complet, aucun compte ni serveur de production.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.resolve(__dirname,".."),read=f=>fs.readFileSync(path.join(root,f),"utf8");
const inputs=[...read("scripts/build.py").split("\n").find(x=>x.startsWith("inputs=")).matchAll(/root\/'(engine\/[^']+)'/g)].map(x=>x[1]);
const {G,offers,resale}=vm.runInNewContext(inputs.map(read).join("\n")+"\n({G:GRID,offers:gpuOfferList,resale:mineResale})");
const day=Math.round(24/G.STEP), horizon=90*day, scenario=process.argv[2];
assert.ok(["gpu-daily-lease","gpu-third-lease","gpu-daily-buy","gpu-daily-lease-headroom","asic-buy","asic-lease"].includes(scenario),"Sélectionne un scénario.");
const gpu=scenario.startsWith("gpu"),deal=scenario.includes("lease")?"lease":"buy",pace=scenario.includes("third")?3:1;
const machine={type:"fleetOrder",asset:"BTC",machine:"pro",host:"sla",term:"long",plan:"margin",deal,settle:"sell",rigs:50,cooling:"air",profile:"normal"};
let s=G.configure(G.campaign("normal","solo"),"aix","easy","producer",{guide:false});
assert.equal(s.hq,"aix");
s.marketOn=true;s.geoSeed=41911;
if(scenario.endsWith("headroom"))s.exchange=100;
const start=s.t, min=(x,y)=>Math.min(x,y);
let expense=0,electricHours=0,charged=0,energy=0,minCash=s.cash,started=0,orders=0,attempts=0,prevented=0,last=0,days=[],shortHours=0,noSpaceHours=0,tooExpensiveHours=0,canRunHours=0;
const seen=new Map();
const a=(opts)=>{const [next,msg]=G.act(s,opts);assert.notEqual(next,s,opts.type+": "+msg);s=next;};
for(let t=0;t<horizon;t++){
 if(gpu){
  if(t%12===0){
   const p=G.preview(s);
   if(p.shortage>1e-8)shortHours++;
   else if(p.curtailed+p.spot>=.00624||p.importPrice<=250&&p.curtailed+p.spot+p.exchange-p.imported>=.00624)canRunHours++;
   else if(p.importPrice>250)tooExpensiveHours++;
   else noSpaceHours++;
  }
  let rack=s.compute?.racks.find(x=>x.end==null||x.end>s.t);
  if(!rack&&t<horizon-48*12){a({type:"gpuRack",k:"studio24",count:16,deal});orders++;rack=s.compute.racks.at(-1);}
  if(rack&&!rack.online&&rack.at<=s.t){a({type:"gpuCommission",id:rack.id});a({type:"gpuPower",id:rack.id,k:"market"});started++;}
  const d=Math.floor(t/day);
  if(d%pace===0&&t%day===15*12&&(rack?.end==null||rack.end>s.t+36*12)){
   const offer=offers(s).find(x=>x.vram===24);
   if(rack?.online&&offer&&!s.compute.jobs.some(j=>j.rack===rack.id&&j.status==="running")){
    const [next,msg]=G.act(s,{type:"gpuAccept",id:rack.id,offer:offer.id,acceptPowerRisk:true});
    if(next===s){assert.match(msg,/Signature bloquée/);prevented++;}
    else{s=next;attempts++;}
   }
  }
  if(t%12===0)for(const j of s.compute?.jobs??[])if(j.status!=="running")seen.set(j.id,{status:j.status,energy:j.energy,hours:j.progress});
 }else{
  let lot=s.mining.fleet.find(x=>x.end==null||x.end>s.t);
  if(!lot&&t<horizon-48*12){a(machine);orders++;lot=s.mining.fleet.at(-1);expense+=lot.cost;}
  if(lot?.paused&&lot.at<=s.t){a({type:"fleetPause",id:lot.id});started++;}
  const p=G.preview(s), live=p.fleetRows.find(x=>x.id===lot?.id);
  if(live?.mw>0){electricHours+=G.STEP;charged+=(live.runningCostPerHour+live.opportunityHour)*G.STEP/1000;energy+=live.mw*G.STEP;}
 }
 G.tick(s);minCash=min(minCash,s.cash);
 if((t+1)%(30*day)===0){
  const book=G.bankingView(s,true).bankStatement;
  assert.ok(Math.abs(book.opening+book.rows.reduce((v,r)=>v+r.amount,0)-s.cash)<1e-6,"Le relevé doit rejoindre la caisse.");
  assert.equal(s.t,start+t+1);
  if(gpu)for(const j of s.compute?.jobs??[])if(j.status!=="running")seen.set(j.id,{status:j.status,energy:j.energy,hours:j.progress});
  const b=s.compute??{}, paid=gpu?b.receipts??0:s.mining.fleetFiat, op=gpu?(b.direct??0)+(b.opportunity??0):charged;
  const entry=gpu?b.capex??0:expense, penalty=gpu?b.penalties??0:0;
  if(gpu){assert.equal(s.mining.fleet.length,0);assert.equal(s.mining.fleetFiat,0);}
  assert.ok(paid>=last,"les encaissements ne reculent pas");
  last=paid;
  const f=x=>Math.round(x*1000)/1000, active=gpu?[...seen.values()].reduce((a,j)=>a+j.hours,0)+(b.jobs??[]).filter(j=>j.status==="running").reduce((a,j)=>a+j.progress,0):electricHours;
  const mwh=gpu?[...seen.values()].reduce((a,j)=>a+j.energy,0)+(b.jobs??[]).filter(j=>j.status==="running").reduce((a,j)=>a+j.energy,0):energy;
  const residual=gpu?null:s.mining.fleet.filter(l=>l.deal==="buy").reduce((a,l)=>a+resale(l,s.t),0);
  days.push({day:(t+1)/day,residual,entry:f(entry),paid:f(paid),opex:f(op),penalties:f(penalty),net:f(paid-op-penalty-entry),energy:f(mwh),active:f(active),asOf:s.t,minCash:f(minCash),orders,started,...(gpu?{attempts,prevented,shortHours,noSpaceHours,tooExpensiveHours,canRunHours,paidJobs:[...seen.values()].filter(x=>x.status==="paid").length,late:[...seen.values()].filter(x=>x.status==="missed").length}:{})});
  s=G.enrich(JSON.parse(JSON.stringify(s)));
 }
}
console.log(JSON.stringify({scenario,unit:"k€ de jeu",days}));
