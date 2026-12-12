"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),crypto=require("node:crypto");
const [exportPath,workerPath]=process.argv.slice(2);
if(!exportPath||!workerPath)throw Error("Usage : node player-storage-chia.cjs <export JSON> <bundle Worker exact>");
const raw=fs.readFileSync(exportPath,"utf8"), env=JSON.parse(raw), worker=fs.readFileSync(process.env.VD_WORKER??workerPath,"utf8");
const version=JSON.parse(worker.match(/^const BUILD_VERSION=(.+);$/m)[1]);
if(!process.env.VD_WORKER)assert.equal(version,env.version,"Bundle identique à l’export");
const sha=value=>crypto.createHash("sha256").update(value).digest("hex");
assert.equal(sha(env.gameJson),env.sha256,"Intégrité de l’export");
const {G,ledger}=vm.runInNewContext(worker.slice(0,worker.indexOf("const HTML="))+"\n;({G:GRID,ledger:mineLedgerView});",{structuredClone});
const start=G.enrich(JSON.parse(env.gameJson));
const farms=s=>[s.mining.chia,...(s.mining.chiaAdditional??[])].filter(Boolean);
const n=(value,d=9)=>Number(value.toFixed(d));
const asset=(id,k,z)=>({id,k,z,on:true,readyAt:0,wear:0,repairUntil:0});
const sample=s=>{
 const p=G.preview(s),x=ledger(s,p.w).assets.find(x=>x.id==="XCH");
 return {tick:s.t,shortageMW:n(p.shortage),berreMW:n(p.sectorTransport[1].netExportPowerMW),capMW:p.sectorTransport[1].capacityPowerMW,
  berDeficitMW:n(p.sectorTransport[1].deficitPowerMW),purchaseMW:n(p.imported),curtailedMW:n(p.curtailed),
  batteryCount:p.batteries.length, batteries:p.batteries.map(b=>({id:b.id,z:b.z,available:b.available,mode:b.effective,
   storedMWh:n(b.stored),nextMWh:n(p.batteryBalances[b.id]??0),capacityMWh:n(b.capacity),eta:b.eta,chargeMW:n(b.charging),dischargeMW:n(b.discharging),floorMWh:n(b.floorMWh),ceilingMWh:n(b.ceilingMWh)})),
  chiaW:n(p.chia.kw*1000),xchPaid:n(x.balance),xchPending:n(x.pending),xchProduced:n(x.produced),xchPriceEUR:x.price,
  farms:farms(s).map((f,i)=>{const r=p.chia.rows[i],id=f.id??i+1;return {id,z:r.site,w:n(r.kw*1000),boughtW:n(r.boughtKW*1000),reason:r.reason,plots:f.plots,progressH:n(f.progress),paid:n(f.xch),pending:n(f.pendingXCH),kWh:n(f.energyKWh),gridImportEUR:n(f.gridImportEUR??0),autoSell:!!f.autoSell};})};
};
const snap=(name,s)=>{const v=sample(s);console.log(JSON.stringify({name,...v}));return v;};
const run=(s,ticks)=>{for(let i=0;i<ticks;i++)G.tick(s);return s;};
const report=(name,a,b)=>{const r={name,ticks:b.tick-a.tick,xchCredit:n(b.xchPaid-a.xchPaid),xchStillPending:b.xchPending,kWh:n(b.farms.reduce((t,f,i)=>t+f.kWh-a.farms[i].kWh,0)),powered:b.farms.filter(f=>f.w>0).length,
  plots:b.farms.map((f,i)=>({id:f.id,newPlots:f.plots-a.farms[i].plots,progressH:f.progressH}))};console.log(JSON.stringify(r));return r;};
const localAdd=(s,kind,z)=>{const id=s.uid++;s.plants.push(asset(id,kind,z));return id;};
const q8=start.projects.find(q=>q.seq===8);
const baseline=snap("copie exacte initiale",start);
console.log(JSON.stringify({version,exportVersion:env.version,candidate:!!process.env.VD_WORKER,revision:env.revision,sourceTick:start.t,project8:{asset:q8?.asset,disposed:q8?.disposed,storedAtDisposalMWh:q8?.disposedEnergyMWh,onlineTick:q8?.caseRecord?.online},assets:start.plants.length,storedKeys:Object.keys(start.batteryBalances??{})}));
assert.equal(baseline.batteryCount,0);assert.equal(baseline.farms.length,6);
const midnight=288-(start.t%288), control=structuredClone(start);
const controlEnd=snap("témoin inchangé · à la prochaine clôture",run(control,midnight));
report("témoin",baseline,controlEnd);

const resupply=structuredClone(start);
localAdd(resupply,"nuclear",1);
const resupply0=snap("apport contrôlé : générateur standard ajouté à Berre",resupply);
assert.equal(resupply0.shortageMW,0);assert.equal(resupply0.farms.filter(f=>f.w>0).length,6);
const resupplyBefore=snap("apport contrôlé : avant la clôture quotidienne",run(resupply,midnight-1));
assert.ok(resupplyBefore.xchPending>0);assert.equal(resupplyBefore.xchPaid,baseline.xchPaid);
const resupplyAfter=snap("apport contrôlé : après la clôture quotidienne",run(resupply,1));
assert.equal(resupplyAfter.xchPending,0);
assert.ok(Math.abs(resupplyAfter.xchPaid-baseline.xchPaid-(resupplyAfter.xchProduced-baseline.xchProduced))<2e-9);
report("apport contrôlé tous sites",resupply0,resupplyAfter);

for(const mode of ["charge","discharge"]){
 const s=structuredClone(start);s.marketOn=false;
 const id=localAdd(s,"battery",1);s.batteryBalances[id]=mode==="charge"?2:8;
 s.batteryModes={...s.batteryModes,[id]:mode};
 const added=mode==="charge"?[localAdd(s,"nuclear",0),localAdd(s,"nuclear",1),localAdd(s,"nuclear",1)]:[];
 const a=snap("batterie témoin "+mode+" · avant",s),b=snap("batterie témoin "+mode+" · 24 pas simulés",run(s,24));
 const station=a.batteries[0],end=b.batteries[0];
 assert.equal(station.available,true);
 if(mode==="charge"){assert.ok(station.chargeMW>0);assert.ok(end.storedMWh>station.storedMWh);}
 else{assert.ok(station.dischargeMW>0);assert.ok(end.storedMWh<station.storedMWh);}
 const expected=station.storedMWh+(station.chargeMW*station.eta-station.dischargeMW/station.eta)*G.STEP;
 assert.ok(Math.abs(expected-station.nextMWh)<1e-8);
 console.log(JSON.stringify({mode,fixture:{battery:id,site:1,stockInitialMWh:station.storedMWh,addedGenerators:added,marketOn:false,wear:0,readyAt:0},
  chargeInitialMW:station.chargeMW,dischargeInitialMW:station.dischargeMW,endMWh:end.storedMWh,deltaMWh:n(end.storedMWh-station.storedMWh),thresholdMWh:mode==="charge"?station.ceilingMWh:station.floorMWh}));
}

function newBattery(s){
 const quote=G.buildQuote(s,"battery",0),seq=s.projectSeq,cash=s.cash;
 const [next,note]=G.act(s,{type:"build",k:"battery",z:0,aid:[],finance:"cash",quote:quote.materials.token,requestRef:"00000000-0000-4000-8000-000000000001"});
 const item=()=>next.projects.find(p=>p.seq===seq);
 const entry={seq,budgetEUR:quote.cost*1000,projectedDepositEUR:Math.min(1500,Math.round(quote.cost*.06))*1000,note};
 if(next===s){assert.equal(next.cash,cash);assert.equal(item(),undefined);return {next,entry:{...entry,refused:true,depositEUR:0},item};}
 return {next,entry:{...entry,refused:false,depositEUR:item().deposit*1000,stage:item().stage,cashEUR:n(next.cash*1000,2),due:item().at},item};
}
const finance=newBattery(structuredClone(start));
assert.equal(finance.entry.refused,true);
assert.match(finance.entry.note,/trésorerie projetée.*7 jours/);
console.log(JSON.stringify({name:"nouveau dossier batterie · aucun apport, ni passe-droit",...finance.entry}));
if(process.argv.includes("--chantier-finance")){
 const funded=structuredClone(start);funded.cash+=20000; // hypothèse de financement d'essai, pas une opération du jeu
 let w=newBattery(funded);
 assert.equal(w.entry.refused,false,w.entry.note);let s=w.next;
 const record=()=>s.projects.find(p=>p.seq===w.entry.seq), phases=[];
 const advance=()=>{const q=record();assert.ok(q.at>s.t);run(s,q.at-s.t+1);phases.push({t:s.t,stage:record().stage});};
 const apply=action=>{const [next,msg]=G.act(s,action);assert.ok(next!==s,msg);s=next;return msg;};
 advance();assert.equal(record().stage,"permit");
 advance();assert.equal(record().stage,"approved");
 apply({type:"projectStart",id:w.entry.seq});
 advance();assert.equal(record().stage,"done");
 const id=record().asset;
 apply({type:"wirePlant",id});
 const a=()=>s.plants.find(p=>p.id===id);
 run(s,a().wireAt-s.t+1);
 apply({type:"toggle",id});
 assert.ok(G.preview(s).batteries.find(b=>b.id===id)?.available);
 console.log(JSON.stringify({name:"parcours conditionnel avec apport fictif",hypotheseApportEUR:20000000,seq:w.entry.seq,asset:id,started:true,phases,raccordement:a().wireAt,tick:s.t}));
 // Generation and market switch set the environment. Stock and battery metrics are never injected.
 const added=[localAdd(s,"nuclear",0),localAdd(s,"nuclear",0),localAdd(s,"nuclear",1),localAdd(s,"nuclear",1)];
 s.marketOn=false;apply({type:"batteryMode",id,k:"charge"});
 const before=snap("batterie construite · charge avant",s);
 const charged=snap("batterie construite · charge après 24 pas",run(s,24));
 for(const p of s.plants)if(added.includes(p.id))p.on=false;
 apply({type:"batteryMode",id,k:"discharge"});
 const deficit=snap("batterie construite · déficit avant",s);
 const discharged=snap("batterie construite · décharge après 24 pas",run(s,24));
 const meter=x=>x.batteries.find(b=>b.id===id);
 const b=meter(before),c=meter(charged),d=meter(deficit),e=meter(discharged);
 assert.ok(b.chargeMW>0&&c.storedMWh>b.storedMWh);
 assert.equal(c.storedMWh,d.storedMWh);
 assert.ok(deficit.shortageMW>0&&d.dischargeMW>0&&e.storedMWh<d.storedMWh);
 console.log(JSON.stringify({name:"mesure sur la batterie effectivement construite",asset:id,mode:"charge/décharge",addedGenerators:added,marketOn:false,
  startMWh:b.storedMWh,chargeMW:b.chargeMW,chargedMWh:c.storedMWh,dischargeMW:d.dischargeMW,endMWh:e.storedMWh}));

}
assert.equal(sha(fs.readFileSync(exportPath,"utf8")),sha(raw),"L’export doit rester inchangé");
console.log("PASS copie jetable, cycle batterie, six fermes Chia et caisse inchangée dans la source.");
