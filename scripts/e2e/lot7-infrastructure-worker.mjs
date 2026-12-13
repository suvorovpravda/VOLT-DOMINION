import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {createHmac,randomUUID} from "node:crypto";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";

const workerURL=process.env.VOLT_WORKER?pathToFileURL(process.env.VOLT_WORKER):new URL("../../dist/server/index.js",import.meta.url);
const {default:worker}=await import(workerURL);
const sqlite=new DatabaseSync(":memory:");
sqlite.exec(readFileSync(new URL("../../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const s=sqlite.prepare(sql);return {
 first:async()=>s.get(...args)??null,run:async()=>s.run(...args),all:async()=>({results:s.all(...args)})};}};},
 async batch(q){sqlite.exec("BEGIN");try{const r=[];for(const f of q)r.push(await f.run());sqlite.exec("COMMIT");return r;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const origin="https://lot7-civil-fixture.invalid",env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
let now=1796800000000;Date.now=()=>now;
const nonce=Buffer.alloc(8);nonce.writeBigUInt64BE(BigInt(Math.floor(now/30000)));
const otp=createHmac("sha1","12345678901234567890").update(nonce).digest();
const code=String((otp.readUInt32BE(otp.at(-1)&15)&0x7fffffff)%1000000).padStart(6,"0");
const call=(body,cookie,path="/api/play")=>worker.fetch(new Request(origin+path,{
 method:"POST",headers:{Origin:origin,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)
}),env);
const setup=await call({pin:"Quartz!9Roche&27",seed:"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",code},null,"/api/setup");
assert.equal(setup.status,200);
const cookie=setup.headers.get("set-cookie").split(";")[0];
const hq=await call({op:"hq",hub:"aix",view:"projects",level:"easy",business:"producer",guide:false,worldSeed:""},cookie);
assert.equal(hq.status,200);assert.equal((await hq.json()).game.hq,"aix");
const row=()=>sqlite.prepare("SELECT game,rev,speed FROM mw_player WHERE id=1").get();
const current=()=>JSON.parse(row().game);
const {default:vm}=await import("node:vm");
const src=readFileSync(workerURL,"utf8");
const G=vm.runInNewContext(src.slice(0,src.indexOf("const HTML="))+"\nGRID",{structuredClone});
const update=s=>sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));
const s=current(), cent=x=>Math.round(x*100000);
const plant=(id,k,z)=>({id,k,z,on:true,readyAt:0,wireAt:0,wear:0,repairUntil:0});
Object.assign(s,{cash:7_000_000,debt:0,t:240,marketOn:true,rule:"solo",owned:[0],linked:[0],exchange:200,
 done:G.goals.map(x=>x[0]),plants:[],bankLedger:{start:240,opening:7_000_000,clipped:false,rows:[]}});
update(s);
const api=async(op,quote,more={},status=200)=>{
 const r=await call({op,view:"projects",quote,...more},cookie),x=await r.json();
 assert.equal(r.status,status,JSON.stringify(x).slice(0,500));return x;
};
async function commit(quote,view="projects"){
 const before=row(), q=await api("infraQuote",quote,{view});
 assert.deepEqual(row(),before,"devis sans écriture");
 const ref=randomUUID(), order={view,token:q.quote.token,scope:q.scope,requestRef:ref};
 await api("infraOrder",quote,{...order,token:"false"},409);assert.deepEqual(row(),before);
 const a=await api("infraOrder",quote,order), after=row();
 assert.equal(after.rev,before.rev+1);
 assert.deepEqual((await api("infraOrder",quote,order)).receipt,a.receipt);
 assert.deepEqual(row(),after,"rejeu sans deuxième mouvement");
 return {receipt:a.receipt,quote:q.quote,order};
}
const scoped={kind:"file",asset:"cavern",z:0};
assert.equal((await call({op:"infraQuote",view:"projects",quote:scoped})).status,401);
await api("infraQuote",{...scoped,z:1},{},409);
const all=["electrolyser","cavern","reconverter","smr","base_tranche"], files=[];
for(const asset of all)files.push(await commit({kind:"file",asset,z:0}));
const beforeWork=current(), fees=files.reduce((n,x)=>n+x.receipt.costCents,0);
assert.equal(cent(s.cash)-cent(beforeWork.cash),fees);
assert(!beforeWork.greenH2Hubs&&!beforeWork.plants.length);
function reach(id){
 const now=current(), p=now.lot7Infra.projects.find(x=>x.id===id);
 now.t=p.dueTick-1; G.tick(now);update(now);return current();
}
for(const f of [...files].sort((a,b)=>a.quote.dueTick-b.quote.dueTick)){
 const now=reach(f.receipt.projectId);
 assert.equal(now.lot7Infra.projects.find(p=>p.id===f.receipt.projectId).status,"permitted");
}
const funds=[];
for(const f of files){
 const id=f.receipt.projectId, bank=f.quote.asset==="smr";
 if(bank){
  const fixture=current();
  fixture.history=Array.from({length:12},(_,i)=>({t:fixture.t-12*i,m:1}));
  update(fixture);
 }
 const start=await commit({kind:"start",id,...(bank?{funding:"bank"}:{})});
 if(bank){
  assert(start.quote.loan.principalCents>0);
  assert.equal(cent(current().debt),start.quote.loan.principalCents);
  assert.equal(current().termLoans.find(l=>l.infraProjectId===id).paid,0);
  funds.push(start.quote.loan.principalCents);
 }
}
const deadlines=current().lot7Infra.projects.map(({id,dueTick})=>({id,dueTick}));
for(const f of deadlines.sort((a,b)=>a.dueTick-b.dueTick)){
 const cashBefore=cent(current().cash), now=reach(f.id);
 const q=now.lot7Infra.projects.find(p=>p.id===f.id);
 assert.equal(q.status,"online"); assert(q.grantCents>0);
 const p=G.preview(now,true);
 for(const x of now.lot7Infra.projects.filter(x=>x.status==="online"&&["smr","base_tranche"].includes(x.kind)))assert.equal(p.powers[x.assetId],0,"aucun crédit-cycle gratuit");
 const rows=now.bankLedger.rows.filter(x=>x.label.startsWith("Lot 7 · aide encaissée")&&x.at===now.t);
 assert.equal(rows.reduce((a,x)=>a+cent(x.amount),0),q.grantCents);
 assert(cent(now.cash)>cashBefore);
}
const constructed=current(),hub=constructed.greenH2Hubs.find(x=>x.z===0);
assert.deepEqual(hub.units,{electrolyser:1,cavern:1,reconverter:1});
const priceBefore=G.preview(constructed).prices.h2;
const startWorth=G.patrimonyView(constructed,G.preview(constructed));
assert.equal(startWorth.assets.stockLines.find(r=>r.key==="h2").downstreamQuantity,0);
const smr=constructed.plants.find(a=>a.model==="smr"), base=constructed.plants.find(a=>a.model==="base_tranche");
assert(smr&&base);
const reload=await commit({kind:"nuclearReload",id:smr.id},"plant");
await commit({kind:"nuclearPolicy",id:smr.id,targetPct:60},"plant");
await commit({kind:"nuclearService",id:base.id},"plant");
const agenda=G.campaignAgenda(current());
assert(JSON.stringify(agenda).includes("Arrêt programmé"));
assert(JSON.stringify(agenda).includes("Reprise prévue"));
assert(JSON.stringify(agenda).includes("maintenance civile"));
assert(reload.quote.dueTick>current().t);
const beforeCycle=current(), cycle=structuredClone(beforeCycle);
cycle.t=reload.quote.dueTick-1;
assert.equal(G.preview(cycle).powers[smr.id],0);
G.tick(cycle);
const n0=G.preview(cycle,true);
assert(n0.powers[smr.id]>0&&n0.powers[smr.id]<3);
const startCycleTick=cycle.t, history=[];
const serviceCase=structuredClone(cycle);
G.tick(serviceCase);G.tick(serviceCase);
const running=G.preview(serviceCase).powers[smr.id];
const unit=serviceCase.plants.find(a=>a.id===smr.id);
unit.lot7Maintenance={startAt:serviceCase.t,readyAt:serviceCase.t+2};
const stopped=G.preview(serviceCase);
assert(running>0&&stopped.powers[smr.id]===0&&stopped.nuclearAdvanced[smr.id].status==="maintenance");
G.tick(serviceCase);G.tick(serviceCase);
assert(G.preview(serviceCase).powers[smr.id]<=2.250001);

for(let i=0;i<(process.env.VD_LOT7_INFRA_LONG==="1"?4096:720);i++){
 const p=G.preview(cycle,true); history.push(p.powers[smr.id]);
 const currentFuel=p.nuclearAdvanced[smr.id].fuelMWh;
 G.tick(cycle);
 const left=cycle.plants.find(a=>a.id===smr.id).nuclearAdvanced.fuelMWh;
 assert(Math.abs(currentFuel-left-(p.powers[smr.id]??0)*G.STEP)<1e-7);
}
assert(Math.max(...history)<=108.001&&Math.max(...history)>20);
const htest=current(); htest.plants=Array.from({length:18},(_,i)=>plant(600+i,"hydro",0));
htest.t=240;htest.bankLedger={start:240,opening:htest.cash,rows:[]};htest.termLoans=[];htest.debt=0;
htest.incident=null;htest.clockPolicy="notify";htest.safeFlag=null;htest.inspectionAutoRestart=true;update(htest);
await commit({kind:"h2Policy",z:0,chargeMode:"surplus",dischargeMode:"off",buyMaxEUR:0,sellMinEUR:140,reservePct:0},"fuels");
const caseH=current();assert.equal(caseH.greenH2Hubs[0].greenMWh,0);
const n=process.env.VD_LOT7_INFRA_LONG==="1"?4096:360; let maxEnergyError=0,maxCashError=0,goodGreen=0,goodOther=0,goodBackup=0,stockProof=null;
for(let i=0;i<n;i++){
 if(i===Math.floor(n/3)){caseH.plants=[];Object.assign(caseH.greenH2Hubs[0],{chargeMode:"market",buyMaxEUR:3000});}
 if(i===Math.floor(n*2/3)){
  const c=structuredClone(caseH);c.fuels.h2=330;
  const p=G.preview(c),line=G.patrimonyView(c,p).assets.stockLines.find(x=>x.key==="h2");
  const h=c.greenH2Hubs[0], kg=330+(h.greenMWh+h.otherMWh)*30;
  assert(kg>330);
  assert(Math.abs(line.downstreamQuantity-kg)<1e-6);
  assert(Math.abs(line.valueEUR-Math.round(kg*p.prices.h2*100)/100)<.011);
  stockProof={kg,legacyKg:330,advancedKg:kg-330,bookEUR:line.valueEUR,priceEURperKg:p.prices.h2};
  caseH.marketOn=false;Object.assign(caseH.greenH2Hubs[0],{chargeMode:"off",dischargeMode:"backup"});}
 const p=G.preview(caseH,true),f=p.h2Advanced[0].flow, before=caseH.cash, id=caseH.bankLedger?.next??0;
 maxEnergyError=Math.max(maxEnergyError,Math.abs(p.output+p.imported+p.discharged-p.served-p.spot-p.ppa.deliveredMW-p.charged-p.h2AdvancedChargeMW-p.lineLossPowerMW-
  p.sectorTransport.reduce((s,r)=>s+r.curtailedPowerMW,0)));
 goodGreen+=f.greenProducedMWh;goodOther+=f.otherProducedMWh;goodBackup+=f.outputMWh;
 G.tick(caseH);
 const adjustments=caseH.bankLedger.rows.filter(r=>r.id>id&&!r.flows).reduce((v,r)=>v+r.amount,0);
 maxCashError=Math.max(maxCashError,Math.abs(caseH.cash-before-p.net-adjustments));
}
const stock=caseH.greenH2Hubs[0],m=stock.metrics;
assert(goodGreen>0&&goodOther>0&&goodBackup>0);
assert(maxEnergyError<1e-6&&maxCashError<1e-7,JSON.stringify({maxEnergyError,maxCashError}));
assert(Math.abs(m.producedMWh-m.leakedMWh-m.usedMWh-stock.greenMWh-stock.otherMWh)<1e-6);
const pEnd=G.preview(caseH), endWorth=G.patrimonyView(caseH,pEnd), item=endWorth.assets.stockLines.find(r=>r.key==="h2");
assert(Math.abs(item.downstreamQuantity-(stock.greenMWh+stock.otherMWh)*30)<1e-6);
assert.equal(item.valueEUR,Math.round(item.downstreamQuantity*pEnd.prices.h2*100)/100);
assert.equal(sqlite.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
console.log(JSON.stringify({ticks:n,projects:all,feeCents:fees,bankPrincipalCents:funds[0],capexCents:constructed.lot7Infra.projects.reduce((a,x)=>a+x.costCents,0),protectedReplay:true,
 nuclear:{reloadCents:reload.receipt.costCents,reloadAt:reload.quote.startTick,onlineTick:startCycleTick,initialMW:n0.powers[smr.id],maxMW:Math.max(...history)},
 hydrogen:{...m,greenStockMWh:stock.greenMWh,otherStockMWh:stock.otherMWh,stockKg:item.downstreamQuantity,bookEUR:item.valueEUR},
 stockProof,maxEnergyError,maxCashError,sqlite:"ok"}));
sqlite.close();
