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
const s=current();
s.owned=[0,1];s.linked=[0,1];s.gridRoutes={1:{capacityMW:1,voltage:"high"}};
s.supplyHome=true;s.flex=false;s.clockPolicy="notify";
s.plants=[{id:401,k:"nuclear",z:1,on:true,readyAt:0,wear:0,repairUntil:0}];
s.mining.chia={id:1,key:"sixteen",site:0,plots:0,progress:0,energyKWh:0,pendingKWh:0,pendingXCH:0,xch:0,mined:0,receiptsEUR:0,electricityEUR:0,costEUR:1100,paused:false,autoSell:false};
update(s);
const links=(body={})=>run({view:"connections",...body}), ops=()=>run({view:"ops"}), farm=async()=> (await run({view:"mining"})).ui.workshop.chia.farms[0];
const beforeFarm=await farm();assert.equal(beforeFarm.kw,0);assert.equal(beforeFarm.why,"network-first");
const fixture=s=>{const gameJson=JSON.stringify(s);return JSON.stringify({format:"volt-campaign-copy/v2",gameJson,bytes:Buffer.byteLength(gameJson),sha256:createHash("sha256").update(gameJson).digest("hex")});};
if(process.env.VD_CABLE_SEED)writeFileSync(process.env.VD_CABLE_SEED,fixture(current()));
const action={type:"privateLinkBuild",sourceKey:"plant:401",targetKey:"chia:1",capacityMW:.19};
const pristine=row();const {ui:{privateLinkQuote:q}}=await links({op:"privateLinkQuote",quote:action});
assert.deepEqual(row(),pristine);assert.equal(q.ok,true,JSON.stringify(q));
const requestRef=randomUUID(),confirm={...action,quote:q.token,requestRef};
const paid=(await links({op:"action",action:confirm})).marketReceipt;
assert.equal(paid.status,"completed");assert.equal(paid.amountCents,-q.amountCents);
assert.equal(cents(current().cash-s.cash),-q.amountCents);
const paidRow=row();assert.deepEqual((await links({op:"action",action:confirm})).marketReceipt,paid);assert.deepEqual(row(),paidRow);
assert.equal((await get({view:"connections",op:"action",action:{...confirm,capacityMW:.2}})).status,409);
let step=current();step.t=q.readyAt-1;update(step);
assert.equal((await links()).ui.privateLinks.links[0].sentMW,0);
await tick(1);
const online=current(), fast=(await links()).ui.privateLinks.links[0], powered=await farm(), base=await ops();
assert(fast.active);assert.equal(powered.kw,.18);assert.equal(powered.privateKW,.18);assert.equal(powered.why,null);
close(fast.sentMW,fast.receivedMW+fast.lossMW);assert(fast.sentMW<=fast.capacityMW);close(fast.receivedMW,.00018);
const without={...online,privateLinks:[]};update(without);
const old=await ops();assert(old.game.shortage>1);
close(old.game.shortage,base.game.shortage);assert.deepEqual(old.ui.client,base.ui.client);
close(old.ui.sectorTransport.find(x=>x.z===1).netExportPowerMW,base.ui.sectorTransport.find(x=>x.z===1).netExportPowerMW);
close(base.game.output-old.game.output,fast.sentMW);
update(online);
const t0=current().t;
for(let i=0;i<24;i++){
 await tick(12);
 const state=current(), wired=await ops(), drawn=(await links()).ui.privateLinks.links[0];
 update({...state,privateLinks:[]});const disconnected=await ops();update(state);
 assert.deepEqual(wired.ui.client,disconnected.ui.client);
 close(wired.ui.sectorTransport[1].netExportPowerMW,disconnected.ui.sectorTransport[1].netExportPowerMW);
 assert(drawn.sentMW<=drawn.capacityMW);close(drawn.sentMW,drawn.receivedMW+drawn.lossMW);
}
const final=current(), end=await farm();assert.equal(final.t-t0,288);assert(end.plots>0&&end.xch>0&&end.energyKWh>0);
assert.equal(end.gridImportEUR,0);
if(process.env.VD_CABLE_ONLINE)writeFileSync(process.env.VD_CABLE_ONLINE,fixture(final));
assert.equal(sqlite.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
console.log(JSON.stringify({ticks:final.t-t0,pairedPublicChecks:25,distanceKm:q.distanceKm,amountCents:q.amountCents,capacityMW:fast.capacityMW,sentMW:fast.sentMW,receivedMW:fast.receivedMW,lossMW:fast.lossMW,
 beforeKW:beforeFarm.kw,privateKW:powered.privateKW,criticalMW:base.ui.client.critical.served,
 domesticMW:base.ui.client.domestic.served,deficitMW:base.game.shortage,publicFlowMW:base.ui.sectorTransport.find(x=>x.z===1).netExportPowerMW,
 plots:end.plots,xch:end.xch,pendingXCH:end.pendingXCH,kWh:end.energyKWh,importEUR:end.gridImportEUR,sqlite:"ok",idempotence:"ok"}));
sqlite.close();
