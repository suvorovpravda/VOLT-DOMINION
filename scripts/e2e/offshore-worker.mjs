import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {createHash,createHmac,randomUUID} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";

const workerURL=process.env.VOLT_WORKER?pathToFileURL(process.env.VOLT_WORKER):new URL("../../dist/server/index.js",import.meta.url);
const {default:worker}=await import(workerURL);
const sqlite=new DatabaseSync(":memory:");
sqlite.exec(readFileSync(new URL("../../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const s=sqlite.prepare(sql);return {
 first:async()=>s.get(...args)??null,run:async()=>s.run(...args),all:async()=>({results:s.all(...args)})};}};},
 async batch(q){sqlite.exec("BEGIN");try{const r=[];for(const f of q)r.push(await f.run());sqlite.exec("COMMIT");return r;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const origin="https://offshore-fixture.invalid",env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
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
const hq=await call({op:"hq",hub:"aix",view:"offshore",level:"easy",business:"producer",guide:false,worldSeed:"AIX-2021"},cookie);
assert.equal(hq.status,200);assert.equal((await hq.json()).game.hq,"aix");
const row=()=>sqlite.prepare("SELECT game,rev,speed FROM mw_player WHERE id=1").get();
const current=()=>JSON.parse(row().game);
{
 const s=current();s.cash=220000;s.t=101;
 s.owned=[0,1,3];s.linked=[0,1,3];s.plants=[];s.marketOn=false;s.gridRoutes={3:{capacityMW:1,voltage:"standard"}};
 s.bankLedger={start:s.t,opening:s.cash,clipped:false,rows:[]};
 sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));
}
const update=(s)=>sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));
const get=async(body={})=>{const r=await call({op:"read",view:"offshore",...body},cookie);return {status:r.status,j:await r.json()};};
const run=async body=>{const {status,j}=await get(body);assert.equal(status,200,JSON.stringify(j));assert.equal(j.ok,true);return j;};
const close=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,JSON.stringify({actual:a,expected:b}));
const cents=x=>Math.round(x*100000);
const quote=async (data)=>{const snapshot=row(),j=await run({op:"lot4Quote",quote:data});assert.deepEqual(row(),snapshot,"Un devis ne doit rien écrire");return j.ui.lot4Quote;};
const action=(action)=>run({op:"action",action});
const supply=(j)=>j.ui.offshore.power.find(x=>x.site==="var");
const maintenance=s=>s.bankLedger.rows.filter(r=>/entretien portuaire et naval/.test(r.label));
const quiet=async()=>{const j=await run();assert.equal(j.game.speed,0);return j;};
const tick=async n=>{
 const before=current().t;
 assert.equal((await run({op:"speed",speed:16})).game.speed,16);
 now+=n*312.5; const j=await run();
 assert.equal(j.game.t,before+n);
 await run({op:"speed",speed:0});
 return quiet();
};
const noRef=await get({op:"action",action:{type:"offshoreApply",site:"var",foundation:"floating",units:5,quote:"invalid"}});
assert.equal(noRef.status,400);
assert.equal((await quote({type:"offshoreApply",site:"var",foundation:"fixed",units:5})).ok,false);
const steps=["award","port","windfarm","cable","commission"], orders=[];
let monetary=0,due, beforeOnline, online;
const initial=await quiet();
assert.equal(supply(initial),undefined);assert.equal(initial.game.output,0);
for(const [i,step] of steps.entries()){
 const data=i?{type:"offshoreAdvance",site:"var",step}:{type:"offshoreApply",site:"var",foundation:"floating",units:5};
 if(i){
  assert.equal((await quote(data)).ok,false,"Le prochain lot ne doit pas être achetable avant échéance");
  // Fixture fast-forwards only the calendar; completion must pass through a real Worker tick.
  const s=current();s.t=due-1;update(s);
  const pre=await quiet();assert.equal(supply(pre).offeredMW,0);
  await tick(1);assert.equal(current().t,due);
 }
 const q=await quote(data);
 assert.equal(q.ok,true);assert.equal(q.current.id,step);assert(q.token);
 const requestRef=randomUUID(), a={...data,requestRef,quote:q.token};
 const before=current(), signed=await action(a);
 assert.equal(signed.marketReceipt.id,requestRef);
 assert.equal(signed.marketReceipt.status,"completed");
 assert.equal(signed.marketReceipt.amountCents,-q.current.costCents);
 assert.equal(cents(current().cash-before.cash),-q.current.costCents);
 assert.equal(current().bankLedger.rows.filter(x=>x.ref===requestRef).length,1);
 const after=row(),retry=await action(a);
 assert.deepEqual(retry.marketReceipt,signed.marketReceipt);assert.deepEqual(row(),after,"Rejeu idempotent : état et révision inchangés");
 const collision=await get({op:"action",action:{...a,quote:q.token+":change"}});
 assert.equal(collision.status,409);assert.deepEqual(row(),after);
 const fresh=await action({...a,requestRef:randomUUID()});
 assert.equal(fresh.marketReceipt.status,"refused");assert.equal(fresh.marketReceipt.amountCents,0);
 assert.equal(cents(current().cash-before.cash),-q.current.costCents);
 assert.equal(supply(signed).offeredMW,0);
 assert.equal(maintenance(current()).length,0);
 due=current().offshoreProjects.var.journal.at(-1).due;
 monetary+=q.current.costCents;
 orders.push({step,costCents:q.current.costCents,tickDue:due});
}
const s=current();s.t=due-1;update(s);
beforeOnline=await quiet();
assert.equal(supply(beforeOnline).offeredMW,0);
online=await tick(1);
assert.equal(supply(online).stage,"online");
assert(supply(online).offeredMW>0);
assert.equal(current().offshoreProjects.var.journal.length,5);
assert.equal(maintenance(current()).length,0);
const active=supply(online);
console.log(JSON.stringify({phase:"commissioned",debits:orders.length,totalCents:monetary,beforeMW:supply(beforeOnline).offeredMW,afterMW:active.offeredMW}));
const endpoint=await run({view:"map"});
assert.deepEqual(supply(endpoint),active,"L’Atlas doit exposer la même injection que le poste offshore");
const shore=endpoint.ui.storageLines.find(x=>x.z===3);
assert(shore);
assert.equal(shore.capacity,1);
assert(Math.abs(shore.netMW)<=shore.capacity+1e-8);
assert(active.lossMW>0);assert(active.offeredMW<=active.cableLimitMW);
close(active.grossMW,active.lossMW+active.curtailedMW+active.offeredMW);
close(active.offeredMW,active.deliveredMW+active.publicCurtailmentMW);
close(online.game.output,active.deliveredMW);
const afterActive=current(), priorGenerated=afterActive.generated;
await tick(1);
close(current().generated-priorGenerated,active.deliveredMW/12);
const prior=current(), untilHour=12-prior.t%12;
await tick(untilHour);
const fee=maintenance(current());
assert.equal(fee.length,1);
assert.equal(cents(fee[0].amount),-active.maintenanceCentsPerHour);
assert.equal(fee[0].at%12,0);
await quiet();await quiet();assert.equal(maintenance(current()).length,1);
const joined=current();joined.linked=[0,1];update(joined);
const cut=supply(await quiet());
assert.equal(cut.stage,"online");assert.equal(cut.shoreConnected,false);assert.equal(cut.offeredMW,0);assert.equal(cut.deliveredMW,0);
assert(cut.disconnectedMW>0);
assert.equal(sqlite.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
console.log(JSON.stringify({before:{offeredMW:supply(beforeOnline).offeredMW},orders,totalCents:monetary,
 active:{grossMW:active.grossMW,lossMW:active.lossMW,cableCurtailmentMW:active.curtailedMW,cableLimitMW:active.cableLimitMW,
 offeredMW:active.offeredMW,publicCurtailmentMW:active.publicCurtailmentMW,deliveredMW:active.deliveredMW,shoreNetMW:shore.netMW,shoreLimitMW:shore.capacity,
 generationMWhPerTick:active.deliveredMW/12},maintenanceCents:-cents(fee[0].amount),disconnected:{offeredMW:cut.offeredMW,disconnectedMW:cut.disconnectedMW},
 idempotence:"5/5",sqlite:"ok"}));
// Separate coastal oil fixture; only the readiness calendar is advanced by hand.
const fixture=current(); fixture.plants=[{id:801,k:"oil",z:1,on:true,readyAt:0,wear:0,repairUntil:0,fuelChain:true,fuelDepotId:42,fuelFeedAt:0}];
fixture.fuelInfrastructure=[{id:42,key:"oilDepot",z:1,on:true,at:0,stock:0,capacity:5000,kind:"leased",leaseEnd:fixture.t+10000,incoming:[]}];
fixture.fuels.oil=0; update(fixture);
const askOil={type:"upstreamBuild",formation:"oil",z:1};
const upstream=body=>run({view:"upstream",...body});
const bid=(await upstream({op:"lot4Quote",quote:askOil})).ui.lot4Quote;
assert.equal(bid.ok,true);assert.equal(bid.capexCents,360000000);
const buy={...askOil,quote:bid.token,requestRef:randomUUID()};
const beforeBuy=current().cash, receipt=(await upstream({op:"action",action:buy})).marketReceipt;
assert.equal(receipt.status,"completed");assert.equal(cents(current().cash-beforeBuy),-bid.capexCents);
const signed=row();assert.deepEqual((await upstream({op:"action",action:buy})).marketReceipt,receipt);
assert.deepEqual(signed,row());
const oil=()=>current().upstream.sites[0];
const waitReady=current();waitReady.t=oil().readyAt-1;update(waitReady);await tick(1);
const enable={type:"upstreamActivate",id:oil().id,on:true,requestRef:randomUUID()};
const on=(await upstream({op:"action",action:enable})).marketReceipt;assert.equal(on.status,"completed");
const onRow=row();assert.deepEqual((await upstream({op:"action",action:enable})).marketReceipt,on);assert.deepEqual(onRow,row());
const rows=[];
const generated0=current().generated;
for(let i=0;i<4;i++){
 await tick(1);
 const a=oil(),s=current(),d=s.fuelInfrastructure[0], t=a.totals;
 assert.equal(a.raw,t.extract-t.treated);assert.equal(a.product,t.produced-t.shipped);
 assert.equal(t.treated,t.produced+t.loss);assert.equal(s.fuels.oil,0);
 rows.push({tick:s.t,raw:a.raw/1000,product:a.product/1000,refinedShipped:t.shipped/1000,refinedInDepot:d.stock,thermalGeneratedMWh:s.generated-generated0});
}
close(rows[0].raw,4.8);close(rows[0].refinedInDepot,0);close(rows[1].product,3.2);
close(rows[1].refinedInDepot,0);close(rows[2].refinedInDepot,3.2);
close(rows[2].thermalGeneratedMWh,0);assert(rows[3].thermalGeneratedMWh>0);
close(rows[3].refinedShipped-rows[3].refinedInDepot,3.2);
assert.equal(sqlite.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
console.log(JSON.stringify({upstreamRows:rows,idempotence:"2/2",stockBalance:"ok",sqlite:"ok"}));
if(process.env.VD_EXPORT_SYNTHETIC){
 const state=current();state.linked=[0,1,3];state.cash=160000;const gameJson=JSON.stringify(state);
 writeFileSync(process.env.VD_EXPORT_SYNTHETIC,JSON.stringify({format:"volt-campaign-copy/v2",gameJson,bytes:Buffer.byteLength(gameJson),sha256:createHash("sha256").update(gameJson).digest("hex")}));
}
// Validate an independent market shipment into the same depot after stopping amont/thermal.
const fd=current();fd.plants=[];fd.upstream.sites[0].on=false;update(fd);
const previous=current(), fuel=body=>run({view:"fuels",...body});
const offer=(await fuel({op:"gasMarketIssue",id:42,amount:350})).order;
assert.equal(offer.status,"issued");assert.equal(offer.quantity,350);
close(current().cash,previous.cash);
const purchased=(await fuel({op:"gasMarketConfirm",id:offer.id})).order;
assert.equal(purchased.status,"completed");
close(previous.cash-current().cash,offer.cost);
const purchasedRow=row();const replay=(await fuel({op:"gasMarketConfirm",id:offer.id})).order;
assert.deepEqual(replay,purchased);assert.deepEqual(row(),purchasedRow);
const had=previous.fuelInfrastructure[0].stock;
close(current().fuelInfrastructure[0].stock,had);
const arriving=current();arriving.t=purchased.at-1;update(arriving);await tick(1);
close(current().fuelInfrastructure[0].stock,had+350);
assert.deepEqual(current().upstream.sites[0].totals,previous.upstream.sites[0].totals);
console.log(JSON.stringify({downstreamOrderBarrels:350,priceEUR:offer.cost*1000,before:had,after:current().fuelInfrastructure[0].stock,amontUnchanged:true,idempotence:"pass"}));
sqlite.close();
