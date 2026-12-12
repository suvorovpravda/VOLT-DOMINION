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
const f=current();f.supplyHome=false;f.fuels.gas=0;f.plants=[{id:801,k:"battery",z:1,on:true,readyAt:0,wireAt:0,wear:0,repairUntil:0}];f.batteryBalances={801:0};f.storageMode="stop";update(f);
const u=(body={})=>run({view:"upstream",...body}), fuels=(body={})=>run({view:"fuels",...body});
const act=async action=>{const r=await fuels({op:"action",action});assert.equal(r.rejected,false,r.msg);};
const asset=key=>current().fuelInfrastructure.find(x=>x.z===1&&x.key===key),field=()=>current().upstream.sites[0];
const until=async t=>{const s=current();if(t>s.t){s.t=t-1;update(s);await tick(1);}};
await act({type:"gasRent",k:"depot",z:1});await act({type:"gasBuild",k:"group",z:1});await until(asset("group").at);
const id=asset("group").id;await act({type:"gasFeed",id});await act({type:"gasSurplusWire",id});await until(Math.max(asset("group").feedAt,asset("group").surplusWireAt));
await act({type:"gasToggle",id,k:"group"});await act({type:"gasSurplusPolicy",id,k:"store",battery:801,threshold:0});
const draft={type:"upstreamBuild",formation:"gas",z:1}, old=row(), q=(await u({op:"lot4Quote",quote:draft})).ui.lot4Quote;
assert.deepEqual(row(),old);assert.equal(q.capexCents,290000000);
const commit=async action=>{const req={...action,requestRef:randomUUID()};const r=(await u({op:"action",action:req})).marketReceipt;
assert.equal(r.status,"completed");const done=row();assert.deepEqual((await u({op:"action",action:req})).marketReceipt,r);assert.deepEqual(row(),done);return r;};
assert.equal((await commit({...draft,quote:q.token})).amountCents,-290000000);await until(field().readyAt);await commit({type:"upstreamActivate",id:field().id,on:true});
const market=current();market.history=[{price:300}];update(market);
const samples=[];
for(let i=0;i<4;i++){await tick(1);const s=current(),p=field(),v=p.totals;assert.equal(p.raw,v.extract-v.treated);assert.equal(p.product,v.produced-v.shipped);assert.equal(v.treated,v.produced+v.loss);assert.equal(s.fuels.gas,0);
const group=(await fuels()).ui.gasInfra.sites.find(x=>x.z===1).group;
samples.push({tick:s.t,raw:p.raw/1000,product:p.product/1000,loss:v.loss/1000,shipped:v.shipped/1000,stock:asset("depot").stock,battery:s.batteryBalances[801]??0,mw:group.surplus.storedMW});}
console.log(JSON.stringify(samples));close(samples[0].raw,18);close(samples[0].stock,0);close(samples[1].product,14.4);close(samples[1].loss,1.6);close(samples[1].stock,0);close(samples[2].stock,14.4);close(samples[2].battery,0);assert(samples[3].battery>0);assert(samples[3].shipped>samples[3].stock);
assert.equal(sqlite.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
console.log(JSON.stringify({gasConsumedPCI:samples[3].shipped-samples[3].stock,batteryMWh:samples[3].battery,capexEUR:2900000,replay:"build+activation",sqlite:"ok"}));
sqlite.close();
