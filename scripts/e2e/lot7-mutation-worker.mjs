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
const origin="https://lot7-mutation-fixture.invalid",env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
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
const state=current(), nowTick=365*288+12;
Object.assign(state,{cash:10_000_000,debt:0,t:nowTick,rule:"solo",owned:[0,1,2],linked:[0,1,2],exchange:380,supplyHome:true,
 plants:[{id:90,k:"nuclear",z:0,on:true,readyAt:0,wireAt:0,wear:0}],clockPolicy:"notify",inspectionAutoRestart:true,
 gridRoutes:{1:{voltage:"high",capacityMW:150},2:{voltage:"high",capacityMW:150}},done:G.goals.map(x=>x[0]),
 bankLedger:{start:nowTick,opening:10_000_000,clipped:false,rows:[]}});
state.compute??={racks:[],jobs:[],nextId:4};state.compute.racks=[1,2,3].map(id=>({id,model:"matrix80",count:16,deal:"buy",cost:100,at:0,end:null,online:true,mode:"market"}));
state.fuelInfrastructure=[{id:300,key:"depot",z:0,at:0,on:true,stock:0,capacity:25000}];
update(state);
const money=x=>Math.round(x*100000);
const api=async(op,quote,view,fields={},status=200)=>{
 const r=await call({op,quote,view,...fields},cookie),j=await r.json();
 assert.equal(r.status,status,JSON.stringify(j).slice(0,500));return j;
};
async function commit(q,group="mix7",view="projects"){
 const before=row(), x=await api(group+"Quote",q,view);
 assert.deepEqual(row(),before);
 const order={token:x.quote.token,requestRef:randomUUID(),scope:x.scope};
 const signed=await api(group+"Order",q,view,order);
 const after=row();assert.equal(after.rev,before.rev+1);
 assert.deepEqual((await api(group+"Order",q,view,order)).receipt,signed.receipt);
 assert.deepEqual(row(),after);return signed;
}
const noGrid=structuredClone(state);noGrid.linked=[];
const [denied,msg]=G.act(noGrid,{type:"gpuRack",k:"studio24",count:16,deal:"buy"});
assert.equal(denied,noGrid);assert.match(msg,/Raccorde/);
const result=await commit({kind:"file",asset:"biomass_chp",z:0});
let v=current();const p=v.mix7.projects[0];assert.equal(p.status,"review");assert(!v.mix7.assets.length);
v.t=p.dueTick;G.tick(v);update(v);
await commit({kind:"start",id:p.id});
v=current();v.t=v.mix7.projects[0].dueTick;G.tick(v);update(v);
assert.equal(current().mix7.projects[0].status,"online");
await commit({kind:"stock",id:p.id,mwh:8000},"mix7","plant");
const purchased=money(current().cash);
await commit({kind:"upgrade",rackId:1},"compute7","mining");
assert.equal(purchased-money(current().cash),120000);
for(const [rackId,lot] of [[1,"hpc"],[2,"zk"],[3,"depin"]])
 await commit({kind:"start",rackId,lot,link:"heat",durationTicks:36},"compute7","mining");
const unsigned=structuredClone(current());
assert(unsigned.fission7.obligationCents>0);
const eq=G.patrimonyView(unsigned,G.preview(unsigned)).ratios.netAssets;
await commit({kind:"wasteReserve",amountCents:100});
v=current();assert.equal(G.patrimonyView(v,G.preview(v)).ratios.netAssets,eq);
assert.equal(v.fission7.reserveCents,100);
await api("mix7Quote",{kind:"thoriumCredit",units:100},"projects",{},409);
await api("mix7Quote",{kind:"researchStart",asset:"osmosis",z:0},"projects",{},409);
await commit({kind:"researchStart",asset:"fusion",z:0});
await commit({kind:"researchStart",asset:"whiteH2",z:1});
const b=current(),white=b.research7.pilots.find(x=>x.k==="whiteH2");
assert.equal(white.stage,"research");assert.equal(white.whiteStockMWh,0);
await api("mix7Quote",{kind:"researchAction",id:white.id,action:"run"},"plant",{},409);
// Synthetic second fixture crosses the validated start boundary; it contains no save from the owner.
let c=current();
c.plants.push({id:91,k:"nuclear",model:"smr",z:0,on:true,readyAt:0,wireAt:0,wear:0,repairUntil:0,
 nuclearAdvanced:{fuelMWh:24000,targetPct:60,lastTick:c.t-1,lastMW:0}});
c.mix7.assets.push({id:50,kind:"biomethane",z:0,onlineAt:c.t,stockMWh:4200,costCents:32500e5});
c.mix7.assets.push({id:51,kind:"geothermal",z:2,onlineAt:c.t,stockMWh:0,costCents:71000e5});
c.mix7.assets.push({id:52,kind:"geo_power",z:2,onlineAt:c.t,stockMWh:0,costCents:92000e5});
c.mix7.assets.push({id:53,kind:"thalasso",z:1,onlineAt:c.t,stockMWh:0,costCents:41000e5});
c.mix7.assets.push({id:54,kind:"tidal",z:1,onlineAt:c.t,stockMWh:0,costCents:214000e5});
c.mix7.assets.push({id:55,kind:"hydrokinetic",z:2,onlineAt:c.t,stockMWh:0,costCents:37500e5});
Object.assign(c.research7.pilots.find(x=>x.k==="whiteH2"),{stage:"running",whiteRemainingMWh:550,runRemainingHours:60});
c.mix7.projects.push({id:80,kind:"thorium",z:0,status:"online",onlineAt:c.t-31*288,costCents:42e9,paidCents:42e9});
update(c);
await commit({kind:"thoriumCredit",units:4000});
await commit({kind:"thoriumRun",id:80});
const x=current(), N=process.env.VD_LOT7_MUTATION_LONG==="1"?4096:240, aggregate={inputMWh:0,outputMWh:0,mixHeatMWh:0,biomassDebitMWh:0,gasInjectedMWh:0,uraniumMWh:0,thoriumMWh:0,zk:0,depin:0,c7HpcCents:0,c7PenaltyCents:0,maxPowerError:0,maxCashError:0};
const fuel0=x.fission7.creditMicroUnits, uranium0=x.plants.find(a=>a.id===91).nuclearAdvanced.fuelMWh;
for(let t=0;t<N;t++){
 // A single one-step island for SLA proof; then restore the same network.
 if(t===1)x.linked=[];
 if(t===2)x.linked=[0,1,2];
 const p=G.preview(x,true), start=x.cash,prevId=x.bankLedger.next??0;
 aggregate.maxPowerError=Math.max(aggregate.maxPowerError,Math.abs(p.output+p.imported+p.discharged-p.served-p.spot-p.ppa.deliveredMW-p.charged-p.h2AdvancedChargeMW-p.mix7Input-p.lineLossPowerMW-p.sectorTransport.reduce((a,r)=>a+r.curtailedPowerMW,0)));
 aggregate.mixtureProduction=(aggregate.mixtureProduction??0)+p.mix7Output*G.STEP;
 aggregate.inputMWh+=p.mix7Input*G.STEP;
 aggregate.outputMWh+=p.mix7Output*G.STEP;
 aggregate.mixHeatMWh+=p.mix7Heat;
 aggregate.gasInjectedMWh+=p.mix7Gas;
 aggregate.biomassDebitMWh+=p.mix7Rows.reduce((a,r)=>a+r.usedStockMWh,0);
 aggregate.uraniumMWh+=(p.powers[91]??0)*G.STEP;
 aggregate.thoriumMWh+=p.thoriumMW*G.STEP;
 G.tick(x);
 const h=x.bankLedger.rows.at(-1);
 const events=x.bankLedger.rows.filter(r=>r.id>prevId&&!r.flows).reduce((a,r)=>a+r.amount,0);
 let c4=0;
 for(const r of x.compute7.lastRows??[]){
  c4+=(r.rewardCents-r.penaltyCents)/100000;
  aggregate.c7HpcCents+=r.rewardCents;aggregate.c7PenaltyCents+=r.penaltyCents;
  if(r.lot==="zk"||r.lot==="depin")aggregate[r.lot]+=r.mintedMicrotokens;
 }
 c4+=Math.round(p.mix7Heat*38*100)/100000;
 aggregate.maxCashError=Math.max(aggregate.maxCashError,Math.abs(x.cash-start-events-p.net-c4));
}
assert(aggregate.gasInjectedMWh>0&&aggregate.biomassDebitMWh>0&&aggregate.mixHeatMWh>0);
assert(aggregate.c7HpcCents>0&&aggregate.c7PenaltyCents>0&&aggregate.zk>0&&aggregate.depin>0);
assert(aggregate.maxPowerError<1e-6&&aggregate.maxCashError<1e-7,JSON.stringify(aggregate));
assert(Math.abs((fuel0-x.fission7.creditMicroUnits)/1e6-aggregate.thoriumMWh)<.001);
const end=G.preview(x), bank=G.patrimonyView(x,end);
const uraniumLeft=G.mutationView(x,end).mix7.fission.uraniumCreditCycleMWh;
assert(aggregate.uraniumMWh>0);
assert(Math.abs(uranium0-uraniumLeft-aggregate.uraniumMWh)<1e-7,JSON.stringify({uranium0,uraniumLeft,used:aggregate.uraniumMWh}));
const whiteEnd=x.research7.pilots.find(a=>a.k==="whiteH2");
assert(whiteEnd.whiteStockMWh>0);assert.equal(whiteEnd.whiteProducedMWh,whiteEnd.whiteStockMWh);
assert(Math.abs(whiteEnd.auxMWh*4-whiteEnd.whiteStockMWh)<1e-7);
assert(x.research7.pilots.filter(a=>a.k==="fusion").every(a=>a.outputMWh===0));
assert.equal(bank.assets.stockLines.find(a=>a.key==="h2").downstreamQuantity,0,"pas de double stock blanc + vert");
assert(bank.assets.whiteValue>0);
assert.equal(bank.liabilities.wasteProvision,x.fission7.obligationCents/100);
assert.equal(bank.assets.wasteReserve,1);
assert.equal(sqlite.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
console.log(JSON.stringify({ticks:N,aggregate,uraniumOpeningMWh:uranium0,uraniumClosingMWh:uraniumLeft,whiteMWhPCI:whiteEnd.whiteStockMWh,whiteAuxMWh:whiteEnd.auxMWh,
  provisionEUR:bank.liabilities.wasteProvision,reserveEUR:bank.assets.wasteReserve,biomassInStockEUR:bank.assets.biomassValue,
  tokenBookEUR:bank.assets.tokenValue,sqlite:"ok",idempotent:true}));
sqlite.close();
