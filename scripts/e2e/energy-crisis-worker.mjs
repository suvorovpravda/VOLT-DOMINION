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
const origin="https://crisis-fixture.invalid",env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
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
const hq=await call({op:"hq",hub:"aix",view:"ops",level:"easy",business:"producer",guide:false,worldSeed:"AIX-2021"},cookie);
assert.equal(hq.status,200);assert.equal((await hq.json()).game.hq,"aix");
const row=()=>sqlite.prepare("SELECT game,rev,speed FROM mw_player WHERE id=1").get();
const current=()=>JSON.parse(row().game);
const update=(s)=>sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));
const get=async(body={})=>{const r=await call({op:"read",view:"ops",...body},cookie);return {status:r.status,j:await r.json()};};
const run=async body=>{const {status,j}=await get(body);assert.equal(status,200,JSON.stringify(j));assert.equal(j.ok,true);return j;};
const close=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,JSON.stringify({actual:a,expected:b}));
const fixture=s=>{const gameJson=JSON.stringify(s);return JSON.stringify({format:"volt-campaign-copy/v2",gameJson,bytes:Buffer.byteLength(gameJson),sha256:createHash("sha256").update(gameJson).digest("hex")});};
const ops=(body)=>run({view:"ops",...body});
const snapshot=async()=> (await ops()).ui.energyCrisis;
const q=(c,name)=>c.scenarios.find(x=>(x.target??x.k)===name);
const mk=(type,k,quote)=>({type,k,quote,requestRef:randomUUID()});
const take=async action=>(await ops({op:"action",action})).marketReceipt;
const tick=async n=>{
  const before=current().t;
  await ops({op:"speed",speed:16});
  now+=n*312.5;
  assert.equal((await ops()).game.t,before+n);
  await ops({op:"speed",speed:0});
};
const s=current();
s.cash=220000;s.t=2020;s.owned=[0];s.linked=[0];s.supplyHome=true;s.marketOn=true;s.exchange=160;s.exchangeReady=0;
s.plants=[{id:31,k:"battery",z:0,on:true,readyAt:0,wear:0,repairUntil:0},
 {id:32,k:"oil",z:0,on:false,readyAt:0,wear:0,repairUntil:0,fuelChain:true,fuelDepotId:61,fuelFeedAt:0}];
s.batteryBalances={31:9};s.storageMode="stop";s.storageArbitrage=true;
s.fuelInfrastructure=[{id:61,key:"oilDepot",z:0,on:true,at:0,stock:100,capacity:1000,incoming:[]}];
s.clockPolicy="notify";s.hedge={rate:84,mw:4,at:s.t+9000};
s.mining.chia={id:1,key:"sixteen",site:0,plots:100,progress:0,energyKWh:0,pendingKWh:0,pendingXCH:0,xch:0,mined:0,receiptsEUR:0,electricityEUR:0,costEUR:1100,paused:false,autoSell:false};
update(s);
const base=await snapshot();assert.equal(base.active,false);
const startAction=mk("crisisStart","reference",base.startToken);
assert.equal((await take(startAction)).status,"completed");
const started=row();assert.deepEqual(await take(startAction),await take(startAction));assert.deepEqual(row(),started);
assert.equal((await get({op:"action",action:{...startAction,k:"severe"}})).status,409);
const peak={...current(),t:s.t+168*12,energyCrisis:{...current().energyCrisis,history:[]}};update(peak);
// Five real hours populate the chart via GRID.tick (not hand-drawn).
for(let i=0;i<5;i++)await tick(12);
const caseState=current(), expected=await snapshot();
assert(expected.active&&expected.spotDeltaEURPerMWh>350&&expected.base.chiaPowerMW>0);
assert(expected.base.fixedImportPowerMW>0);
assert.deepEqual(expected,(await run({view:"mining"})).ui.energyCrisis);
const archived=JSON.stringify(caseState);
if(process.env.VD_CRISIS_FIXTURE)writeFileSync(process.env.VD_CRISIS_FIXTURE,fixture(caseState));
const evidence={peak:{gas:expected.gasEURPerMWhThermal,baseGas:expected.baseGasEURPerMWhThermal,thermal:expected.thermalEURPerMWh,
 spot:expected.spotEURPerMWh,gasSpotDelta:expected.spotDeltaEURPerMWh,aiEURPerMWh:expected.competitionEURPerMWh,
 cap:[expected.normalInterconnectPowerMW,expected.interconnectPowerMW],stock:[expected.base.gasStockMWhThermalPerHour,expected.base.oilStockBarrelsPerHour]}};
for(const name of ["sleep","battery","fuel"]){
 update(JSON.parse(archived));
 const before=await snapshot(), option=q(before,name);
 assert.equal(option.eligible,true,JSON.stringify(option));
 assert.equal(option.deltaMarginCentsPerHour,option.marginCentsPerHour-before.base.marginCentsPerHour);
 const action=mk("crisisApply",option.k,option.token);
 const review=row();
 const receipt=await take(action);
 assert.equal(receipt.status,"completed",JSON.stringify(receipt));assert.equal(receipt.amountCents,0);
 const accepted=row();
 assert.notEqual(accepted.rev,review.rev);assert.deepEqual(await take(action),receipt);assert.deepEqual(row(),accepted);
 const after=await snapshot();
 assert.equal(after.activePolicy,option.k);
 close(after.base.servedPowerMW,option.servedPowerMW);
 assert(after.base.servedPowerMW>=before.base.servedPowerMW-1e-7);
 assert.equal(after.base.marginCentsPerHour,option.marginCentsPerHour);
 assert.equal(after.base.spotImportCentsPerHour,option.spotImportCentsPerHour);
 const beforeTick=current();
 await tick(1);const next=current();
 if(name==="sleep"){
  assert.equal(beforeTick.mining.chia.pendingXCH,next.mining.chia.pendingXCH);
  assert.equal(after.base.chiaPowerMW,0);assert(option.lostCryptoCentsPerHour>0);
 }
 if(name==="battery")close(next.batteryBalances[31],beforeTick.batteryBalances[31]-after.base.batteryNetDepletionMWhPerHour/12);
 if(name==="fuel")close(next.fuelInfrastructure[0].stock,beforeTick.fuelInfrastructure[0].stock-after.base.oilStockBarrelsPerHour/12);
 await tick(11);assert.equal((await snapshot()).activePolicy,null);
 assert.equal(current().mining.chia.paused,false);assert.equal(current().plants.find(p=>p.id===32).on,false);
 assert.ok((await ops()).game.shortage<=1e-7);
 evidence[name]={deltaEURPerHour:option.deltaMarginCentsPerHour/100,cashBeforeEURPerHour:before.base.operatingCashCentsPerHour/100,cashAfterEURPerHour:after.base.operatingCashCentsPerHour/100,
  peakCoveredPowerMW:before.base.fixedImportPowerMW,prevServedPowerMW:before.base.servedPowerMW,afterServedPowerMW:after.base.servedPowerMW,
  prevChiaW:before.base.chiaPowerMW*1e6,afterChiaW:after.base.chiaPowerMW*1e6,batteryPowerMW:after.base.batteryDischargePowerMW,
  batteryEnergyMWh:[beforeTick.batteryBalances[31],next.batteryBalances[31]],oilStockBarrels:[beforeTick.fuelInfrastructure[0].stock,next.fuelInfrastructure[0].stock],
  stockUseBarrelsPerHour:after.base.oilStockBarrelsPerHour,idempotence:true};
}
update({...JSON.parse(archived),marketOn:false});
const noMarket=await snapshot();
// A new reservation revised since the player reviewed the screen must be re-confirmed, even on the same tick.
const oldBattery=q(expected,"battery");
assert.equal((await take(mk("crisisApply","storage",oldBattery.token))).status,"refused");
const market=q(noMarket,"market");assert(market.eligible&&market.servedPowerMW>noMarket.base.servedPowerMW);
const future=mk("crisisApply","market",market.token);
assert.equal((await take(future)).status,"completed");assert.equal((await snapshot()).base.fixedImportPowerMW,4);
evidence.market={beforeServiceMW:noMarket.base.servedPowerMW,afterServiceMW:(await snapshot()).base.servedPowerMW,spotEURPerHour:market.spotImportCentsPerHour/100,coveredEURPerHour:market.fixedImportCentsPerHour/100};
await tick(1);
assert.equal((await take(mk("crisisApply","market",market.token))).status,"refused");
{
 const test=JSON.parse(archived);
 test.marketOn=false;
 test.plants=[];
 test.fuelInfrastructure=[
  {id:71,key:"depot",z:0,on:true,at:0,stock:500,capacity:1000,incoming:[]},
  {id:72,key:"group",z:0,on:false,at:0,power:4,feedAt:0}];
 update(test);
 const request={type:"privateLinkBuild",sourceKey:"group:72",targetKey:"chia:1",capacityMW:.19};
 const {ui:{privateLinkQuote:line}}=await run({view:"connections",op:"privateLinkQuote",quote:request});
 assert(line.ok,JSON.stringify(line));
 const cable=(await run({view:"connections",op:"action",action:{...request,quote:line.token,requestRef:randomUUID()}})).marketReceipt;
 assert.equal(cable.status,"completed");
 const ready=current();ready.t=line.readyAt;ready.energyCrisis.startTick=ready.t-168*12;update(ready);
 const before=await snapshot(), candidate=q(before,"private");
 assert(candidate.eligible&&candidate.privateReceivedPowerMW>0&&before.base.deficitPowerMW>0,JSON.stringify(candidate));
 close(candidate.deficitPowerMW,before.base.deficitPowerMW);assert.equal(before.base.chiaPowerMW,0);
 const confirm=mk("crisisApply","storage",candidate.token);
 const receipt=await take(confirm);assert.equal(receipt.status,"completed");
 const once=row();assert.deepEqual(await take(confirm),receipt);assert.deepEqual(row(),once);
 const after=await snapshot(), readings=(await run({view:"connections"})).ui.privateLinks.links[0];
 const farm0=current().mining.chia.pendingXCH;
 close(readings.sentMW,readings.receivedMW+readings.lossMW);
 assert(readings.sentMW<=readings.capacityMW);
 await tick(1);const end=current();
 assert(end.mining.chia.pendingXCH>farm0);
 close(end.fuelInfrastructure[0].stock,ready.fuelInfrastructure[0].stock-after.base.gasStockMWhThermalPerHour/12);
 evidence.private={receivedW:after.base.privateReceivedPowerMW*1e6,sentW:readings.sentMW*1e6,
  deficitBeforePowerMW:before.base.deficitPowerMW,deficitAfterPowerMW:after.base.deficitPowerMW,
  stockGasMWhThermal:[ready.fuelInfrastructure[0].stock,end.fuelInfrastructure[0].stock],xchGain:end.mining.chia.pendingXCH-farm0};
}
assert.equal(sqlite.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
console.log(JSON.stringify(evidence));
sqlite.close();
