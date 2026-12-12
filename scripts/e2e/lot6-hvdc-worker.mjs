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
const origin="https://hvdc-fixture.invalid",env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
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
const hq=await call({op:"hq",hub:"aix",view:"projects",level:"easy",business:"producer",guide:false,worldSeed:"AIX-2021"},cookie);
assert.equal(hq.status,200);assert.equal((await hq.json()).game.hq,"aix");
const row=()=>sqlite.prepare("SELECT game,rev,speed FROM mw_player WHERE id=1").get();
const current=()=>JSON.parse(row().game);
const update=s=>sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));
const run=async(body={})=>{const r=await call({op:"read",view:"projects",...body},cookie);assert.equal(r.status,200,await r.clone().text());return r.json();};
const work=async(action,view="projects")=>run({op:"action",action,view});
const assertOkay=j=>assert.equal(j.rejected,false,j.msg);
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,JSON.stringify({a,b}));
const s=current();s.cash=400000;s.owned=[0,1];s.linked=[0,1];s.gridRoutes={1:{voltage:"high",capacityMW:52}};
s.bankLedger={start:s.t,opening:s.cash,clipped:false,rows:[]};s.supplyHome=true;s.clockPolicy="notify";update(s);
const before=row();
const d=(await run()).ui.projectAidDesk;
assert.deepEqual(row(),before);
const h=d.catalog.find(x=>x.k==="hvdc");assert(h);
const terms=h.quotes["1"], grant=d.aidKeys.indexOf("region");
assert(terms[13][grant][1]>0);
const build={type:"build",k:"hvdc",z:1,model:"",aid:["region"],quote:terms[3],requestRef:randomUUID()};
assertOkay(await work(build));
const opened=row(), q0=current().projects[0];
assert.equal(q0.stage,"finance");assert.equal(q0.aids.region.status,"pending");
close(s.cash-current().cash,q0.deposit);
await work(build);assert.deepEqual(row(),opened);
assert.equal((await work({type:"projectStart",id:q0.seq})).rejected,true);
assert.equal((await work({...build,requestRef:randomUUID()})).rejected,true);
const step=async()=>{assert.equal((await run({op:"speed",speed:16})).game.speed,16);now+=312.5;await run();await run({op:"speed",speed:0});};
const next=async(stage)=>{
 const x=current(),q=x.projects[0];assert(q.at>x.t);
 // Fixture compresses the wait only: the Worker executes the boundary tick.
 x.t=q.at-1;update(x);await step();assert.equal(current().projects[0].stage,stage);
};
await next("permit");await next("approved");
const q=current().projects[0];
assert.equal(q.funded+q.deposit+(q.aids.region.status==="approved"?q.aids.region.amount:0),q.budget);
assertOkay(await work({type:"projectStart",id:q.seq}));
assert.equal((await work({type:"projectStart",id:q.seq})).rejected,true);
assert.equal(current().gridRoutes[1].capacityMW,52);
const preWorks=current();assert.equal(preWorks.projects[0].at-preWorks.t,540*288);
await next("done");
const final=current(),rows=final.bankLedger.rows;
assert.equal(final.gridRoutes[1].voltage,"hvdc");assert.equal(final.gridRoutes[1].capacityMW,150);
assert.equal(final.projects[0].caseRecord.online,final.t);assert.equal(final.plants.length,s.plants.length,"une liaison n'est pas une centrale");
assert.equal(final.gridRoutes[1].project,q.seq);
const telemetry=(await run({view:"ops"})).ui.sectorTransport.find(r=>r.z===1);
assert.equal(telemetry.voltage,"hvdc");close(telemetry.lineSentPowerMW,telemetry.lineReceivedPowerMW+telemetry.lineLossPowerMW);
assert(telemetry.lineLossPowerMW>0);
await step();assert.equal(current().projects[0].caseRecord.online,final.t);
assert.equal(current().gridRoutes[1].project,q.seq);
assert.equal(sqlite.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
if(process.env.VD_HVDC_FIXTURE){
 const gameJson=row().game;writeFileSync(process.env.VD_HVDC_FIXTURE,JSON.stringify({format:"volt-campaign-copy/v2",gameJson,bytes:Buffer.byteLength(gameJson),sha256:createHash("sha256").update(gameJson).digest("hex")}));
}
console.log(JSON.stringify({capacityBeforeMW:52,capacityAfterMW:150,km:final.gridRoutes[1].distanceKm,lossRate:final.gridRoutes[1].lossRate,budgetEUR:q.budget*1000,depositEUR:q.deposit*1000,aidStatus:q.aids.region.status,permitting:true,worksDays:540,replay:"OK",tick:final.t,transit:telemetry,sqlite:"ok"}));
sqlite.close();
