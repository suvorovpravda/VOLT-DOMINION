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
const origin="https://forwards-fixture.invalid",env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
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
const s=current();
const plant=(id,k,z,more={})=>({id,k,z,on:true,readyAt:0,wireAt:0,wear:0,repairUntil:0,...more});
Object.assign(s,{cash:40000,debt:0,t:240,marketOn:true,supplyHome:true,owned:[0,1],linked:[0,1],exchange:180,gridRoutes:{1:{voltage:"hvdc",capacityMW:150,lossRate:.01243,distanceKm:23.89}},
 rule:"solo",inspectionAutoRestart:true,dispatchPolicy:{profile:"local",spotCeil:null},done:G.goals.map(x=>x[0]),
 bankLedger:{start:240,opening:40000,rows:[]},plants:[plant(100,"gas",0)]});
update(s);
const opening=row(), spot0=G.preview(current()), c=x=>Math.round(x*100000);
const api=async(input,status=200)=>{
 const r=await call({view:"arena",...input},cookie);const j=await r.json();
 assert.equal(r.status,status,JSON.stringify({error:j.error,msg:j.msg,input}));return j;
};
const electric={product:"electricity",side:"buy",powerMW:8,delayDays:1,durationDays:12};
const gas={product:"gas",side:"buy",powerMW:12,delayDays:1,durationDays:12};
assert.equal((await call({op:"forwardsRead",view:"arena"})).status,401);
const none=await api({op:"forwardsRead"});
assert.equal(none.forwards.contracts.length,0);
const viewQuote=async quote=>api({op:"forwardQuote",quote});
const e=await viewQuote(electric);
assert(e.quote.fixedPriceCents>0&&e.quote.marginCents>0);
assert.deepEqual(row(),opening);
await api({op:"forwardQuote",quote:{...electric,powerMW:1000}},409);
await api({op:"forwardQuote",quote:{...gas,side:"sell"}},400);
const openE={op:"forwardOpen",quote:electric,token:e.quote.token,requestRef:randomUUID(),scope:e.scope};
await api({...openE,token:"fw:wrong"},409);
assert.deepEqual(row(),opening);
const re=await api(openE),afterE=row();
assert.deepEqual((await api(openE)).receipt,re.receipt);
assert.deepEqual(row(),afterE);
await api({...openE,quote:{...electric,powerMW:9}},409);
const g=await viewQuote(gas);assert(g.quote.marginCents>0);
const openG={op:"forwardOpen",quote:gas,token:g.quote.token,requestRef:randomUUID(),scope:g.scope};
const rg=await api(openG),afterG=row(), state=current();
const margin=e.quote.marginCents+g.quote.marginCents;
assert.equal(c(state.cash),c(s.cash)-margin);
assert.equal(state.forwards.contracts.length,2);
assert.equal(G.preview(state).demand,spot0.demand);assert.equal(G.preview(state).imported,spot0.imported);
assert.equal(G.preview(state).powers[100],spot0.powers[100]);
assert.deepEqual((await api(openG)).receipt,rg.receipt);assert.deepEqual(row(),afterG);
const beforeMark=G.patrimonyView(state,G.preview(state));
assert.equal(Math.round(beforeMark.assets.forwardMargin*100),margin);
assert.equal(beforeMark.assets.cashRestricted,beforeMark.assets.forwardMargin);
const control=structuredClone(s); const paired=structuredClone(state);
for(const x of [control,paired])x.energyCrisis={profile:"reference",startTick:x.t+288-2016,lastPhase:"Pic"};
const shocked=G.patrimonyView(paired,G.preview(paired));
const naked=G.patrimonyView(control,G.preview(control));
assert.equal(Math.round((shocked.assets.total-naked.assets.total)*100),Math.round(shocked.assets.forwardAsset*100));
assert.equal(Math.round((shocked.ratios.netAssets-naked.ratios.netAssets)*100),Math.round(shocked.forwards.markEUR*100));
assert.equal(beforeMark.assets.forwardAsset,0);
assert.equal(beforeMark.liabilities.forwardLiability,(8+12)*12*24);
assert(shocked.assets.forwardAsset>0);assert.equal(shocked.assets.forwardMargin,margin/100);
const preClose=structuredClone(paired);
update(preClose);
const close=await api({op:"forwardCloseQuote",id:re.receipt.id});
assert(close.quote.settlementCents>0);
const order={op:"forwardClose",id:re.receipt.id,token:close.quote.token,requestRef:randomUUID(),scope:close.scope};
const rclose=await api(order),end=row();
assert.deepEqual((await api(order)).receipt,rclose.receipt);
assert.deepEqual(row(),end);
assert.equal(c(current().cash)-c(preClose.cash),close.quote.cashDeltaCents);
assert.equal(current().forwards.contracts.find(x=>x.id===re.receipt.id).status,"closed");
assert.deepEqual((await api(openE)).receipt,re.receipt,"ne recrée pas la position dénouée");
assert.deepEqual(row(),end);
const N=process.env.VD_LOT7_FORWARD_LONG==="1"?4096:720;
const round=(n,d)=>Math.sign(n)*Math.floor((Math.abs(n)+d/2)/d);
const expected={electricity:0,gas:0}, mark={electricity:0,gas:0}, positions=structuredClone(paired.forwards.contracts);
let publicLoss=0,baselineDeficit=0,activeIntervals=0,withElectricExposure=0,withGasExposure=0;
for(let i=0;i<N;i++){
 const p=G.preview(paired,true), q=G.preview(control,true);
 publicLoss=Math.max(publicLoss,Math.abs(p.shortage-q.shortage));
 baselineDeficit=Math.max(baselineDeficit,q.shortage);
 assert(Math.abs(p.imported-q.imported)<1e-7&&Math.abs(p.served-q.served)<1e-7);
 for(const x of positions)if(paired.t>=x.startTick&&paired.t<x.endTick){
  const price=Math.round((x.product==="electricity"?p.importPrice:p.prices.gas)*100);
  expected[x.product]+=(price-x.fixedPriceCents)*x.powerKW;
  if(x.product==="electricity"){activeIntervals++;if(p.imported-p.fixedMW>=x.powerKW/1000)withElectricExposure++;}
  else if(G.forwardMarketContext(paired,p).capacityKW.gasBuy>=x.powerKW)withGasExposure++;
 }
 G.tick(paired);G.tick(control);
 if(i===700){
  const nowBook=G.diagnosticView(paired,G.preview(paired));
  assert(nowBook.lastHour.totals.byFlowCents.forwardElectricitySettlement>0&&nowBook.lastHour.totals.byFlowCents.forwardGasSettlement>0);
  assert.equal(nowBook.lastHour.totals.reconciliationCents,0);
 }
}
for(const x of paired.forwards.contracts){
 mark[x.product]=round(expected[x.product],12000);
 assert.equal(x.settledCents,mark[x.product]);
 assert(x.settledCents>0);
 if(N===4096){assert.equal(x.status,"expired");assert(x.marginReleased);}
}
assert(publicLoss<1e-8);
const tail=G.diagnosticView(paired,G.preview(paired));
assert.equal(tail.lastDay.totals.reconciliationCents,0);
assert(paired.bankLedger.rows.some(x=>x.flows?.forwardElectricitySettlement||x.flows?.forwardGasSettlement));
const endBook=G.patrimonyView(paired,G.preview(paired));
if(N===4096){
 assert.equal(endBook.assets.forwardMargin,0);
 assert.equal(endBook.assets.forwardAsset,0);
 assert.equal(endBook.liabilities.forwardLiability,0);
 assert.equal(c(paired.cash)-c(control.cash),mark.electricity+mark.gas);
}
const selling=structuredClone(s);selling.plants=[plant(200,"nuclear",0),plant(201,"nuclear",0)];update(selling);
const sellQuote=await viewQuote({...electric,side:"sell",powerMW:3,durationDays:2});
const sold=await api({op:"forwardOpen",quote:{...electric,side:"sell",powerMW:3,durationDays:2},token:sellQuote.quote.token,requestRef:randomUUID(),scope:sellQuote.scope});
assert.equal(sold.receipt.side,"sell");
assert.equal(sqlite.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
console.log(JSON.stringify({ticks:N,phase:"pointe 2022",activeIntervals,marginCents:margin,
 electricLock:e.quote.fixedPriceCents,gasLock:g.quote.fixedPriceCents,settledCents:mark,
 currentCashBenefitCents:c(paired.cash)-c(control.cash),publicLoss,baselineDeficitMW:baselineDeficit,withElectricExposure,withGasExposure,latentAtShockEUR:shocked.assets.forwardAsset,
 afterExpiryMarginEUR:endBook.assets.forwardMargin,earlyCloseCents:rclose.receipt.settlementCents,validDurableReplay:true,sqlite:"ok"}));
sqlite.close();
