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
const origin="https://ppa-dispatch-fixture.invalid",env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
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
const {default:vm}=await import("node:vm");
const src=readFileSync(workerURL,"utf8");
const G=vm.runInNewContext(src.slice(0,src.indexOf("const HTML="))+"\nGRID",{structuredClone});
const update=s=>sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));
const run=async(body={})=>{
 const r=await call({op:"read",view:"arena",...body},cookie),j=await r.json();assert.equal(r.status,200,JSON.stringify(j));return j;
};
const pass=j=>assert.notEqual(j.rejected,true,JSON.stringify({msg:j.msg,error:j.error}));
const close=(x,y,t=1e-6)=>assert.ok(Math.abs(x-y)<t,JSON.stringify({actual:x,expected:y}));
const s=current();
const plant=(id,k,z,more={})=>({id,k,z,on:true,readyAt:0,wireAt:0,wear:0,repairUntil:0,...more});
s.cash=280000;s.t=4096;s.owned=[0,1];s.linked=[0,1];s.supplyHome=false;s.marketOn=true;s.exchange=120;
s.gridRoutes={1:{voltage:"hvdc",capacityMW:150,lossRate:.01243,distanceKm:23.89}};
s.rule="rivals";s.clockPolicy="notify";s.inspectionAutoRestart=true;s.bankLedger={start:s.t,opening:s.cash,clipped:false,rows:[]};
s.plants=[plant(100,"nuclear",0),plant(101,"nuclear",0),plant(102,"nuclear",0),plant(103,"battery",1,{model:"stationary_10h"})];
s.batteryBalances={103:72};s.batteryModes={103:"charge"};update(s);
const input={z:1,kind:"industrial",mw:2,days:30,rate:100};
const before=row(), reply=await run({op:"ppaQuote",quote:input});
const q=reply.ppaQuote??reply.ui?.ppaQuote;
assert.ok(q&&q.ok&&q.token,JSON.stringify(q));assert.deepEqual(row(),before);
const sign={type:"ppaSign",...input,quote:q.token,requestRef:randomUUID()};
const a=await run({op:"action",action:sign});pass(a);
const signed=row();const again=await run({op:"action",action:sign});
assert.deepEqual(again.ppaReceipt,a.ppaReceipt);assert.ok(a.ppaReceipt);
assert.deepEqual(row(),signed);
const ceiling=Math.max(0,Math.ceil(G.preview(current()).importPrice+8));
const settings={type:"dispatchPolicy",k:"local",spotCeil:ceiling};
pass(await run({op:"action",view:"plant",action:settings}));
const policyRow=row();await run({op:"action",view:"plant",action:settings});assert.deepEqual(row(),policyRow);
const policyState=current();assert.equal(policyState.dispatchPolicy.profile,"local");assert.equal(policyState.dispatchPolicy.spotCeil,ceiling);
const read=(v)=>G.preview(v);
// Compare against the signed campaign before a market spike, at the same tick.
const base=read(policyState);
close(base.ppa.deliveredMW,2);
assert(base.charged>0);
const high=structuredClone(policyState);high.energyCrisis={profile:"reference",startTick:high.t-2016,lastPhase:"Pic"};
const peak=read(high);assert(peak.importPrice>ceiling);assert.equal(peak.ppa.deliveredMW,0);assert.equal(peak.charged,0);
assert.deepEqual(peak.client,read({...high,dispatchPolicy:{...high.dispatchPolicy,spotCeil:null}}).client);
const protectedBuy=read({...high,plants:[],exchange:200});
assert(protectedBuy.imported>0&&protectedBuy.served>0);assert.equal(protectedBuy.ppa.deliveredMW,0);
const outage=structuredClone(policyState);
outage.marketOn=false;outage.plants=outage.plants.filter(p=>p.id===103);outage.batteryModes[103]="discharge";
const weak=read(outage);
assert(weak.shortage>0&&weak.served>0);assert.equal(weak.ppa.deliveredMW,0);assert(weak.ppa.penaltyCents>0);
const publicOnly=read({...outage,ppaContracts:[]});
assert.deepEqual(weak.client,publicOnly.client);
const therm=structuredClone(policyState);
therm.plants=[plant(150,"ccgt",0,{fuelDepotId:152,fuelFeedAt:0,fuelChain:true}),plant(151,"gas",0)];
therm.fuelInfrastructure=[{id:152,key:"depot",z:0,at:0,on:true,capacity:6000,stock:6000}];
const merit=read(therm);assert(merit.powers[150]>0);close(merit.powers[151],0);assert.equal(merit.imported,0);
const isolated=structuredClone(policyState), phases={normal:0,peak:0,outage:0,reprise:0};
isolated.rule="solo";
let cashbook=0,revenues=0,penalties=0,delivered=0,losses=0,live=0,paused=0;
for(let i=0;i<4096;i++){
 if(i===1024)isolated.energyCrisis={profile:"reference",startTick:isolated.t-2016,lastPhase:"Pic"};
 if(i===2048){isolated.energyCrisis=null;isolated.marketOn=false;isolated.plants.filter(p=>p.k!=="battery").forEach(p=>p.on=false);}
 if(i===3072){isolated.marketOn=true;isolated.plants.filter(p=>p.k!=="battery").forEach(p=>p.on=true);}
 const label=i<1024?"normal":i<2048?"peak":i<3072?"outage":"reprise";
 const p=read(isolated),q=p.ppa,trace=G.energyCashTrace(isolated,p);
 close(trace.cash.delta,0);close(trace.cash.fuelDelta,0);
 const sum=key=>p.sectorTransport.reduce((a,x)=>a+(x[key]??0),0);
 close(sum("injectionPowerMW"),p.served+p.spot+p.lineLossPowerMW+sum("curtailedPowerMW"));
 close(p.output+p.imported+p.discharged,p.served+p.spot+q.deliveredMW+p.charged+p.lineLossPowerMW);
 if(p.shortage>1e-7){assert.equal(q.deliveredMW,0);paused++;}
 if(q.deliveredMW>0)live++;
 revenues+=q.revenueCents;penalties+=q.penaltyCents;delivered+=q.deliveredMW*G.STEP;losses+=p.lineLossPowerMW*G.STEP;
 const cash=isolated.cash,seq=isolated.bankLedger?.next??0;
 G.tick(isolated);
 const events=isolated.bankLedger.rows.filter(r=>r.id>seq&&!r.flows).reduce((sum,r)=>sum+r.amount,0);
 close(isolated.cash-cash,p.net+events);cashbook+=p.net+events;
 phases[label]++;
}
assert(live>500&&paused>=1024&&revenues>0&&penalties>0);
close(isolated.cash-policyState.cash,cashbook);
assert.equal(sqlite.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
console.log(JSON.stringify({ticks:4096,phases,revenuesEUR:revenues/100,penaltiesEUR:penalties/100,deliveredMWh:delivered,lossMWh:losses,cashChangeEUR:cashbook*1000,
 ceiling,peakImportPrice:peak.importPrice,outagePublicMW:weak.served,outageShortageMW:weak.shortage,ccgtPowerMW:merit.powers[150],turbinePowerMW:merit.powers[151],receiptReplay:true,sqlite:"ok"}));
sqlite.close();
