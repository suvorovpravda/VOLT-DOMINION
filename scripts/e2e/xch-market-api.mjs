import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {createHmac,randomUUID} from "node:crypto";
import {join} from "node:path";
import {tmpdir} from "node:os";

const worker=(await import(new URL("../../dist/server/index.js",import.meta.url))).default;
const dir=mkdtempSync(join(tmpdir(),"volt-lot4-xch-")),db=new DatabaseSync(join(dir,"fixture.sqlite"));
db.exec(readFileSync(new URL("../../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const q=db.prepare(sql);return {
 first:async()=>q.get(...args)??null,run:async()=>q.run(...args),all:async()=>({results:q.all(...args)})};}};},
 async batch(qs){db.exec("BEGIN");try{const out=[];for(const q of qs)out.push(await q.run());db.exec("COMMIT");return out;}catch(e){db.exec("ROLLBACK");throw e;}}};
const origin="https://xch-lot4-fixture.invalid",env={DB,MEGAWATT_AUTH_KEY:"a2".repeat(32)};
const old=Date.now;let now=old();Date.now=()=>now;let cookie;
const time=Buffer.alloc(8);time.writeBigUInt64BE(BigInt(Math.floor(now/30000)));
const h=createHmac("sha1","12345678901234567890").update(time).digest();
const call=async(path,body)=>{
 const r=await worker.fetch(new Request(origin+path,{method:"POST",headers:{Origin:origin,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)}),env);
 return {status:r.status,headers:r.headers,data:await r.json()};
};
const request=(op,extra={},view="xchmarket")=>call("/api/play",{op,view,...extra});
const pass=async(op,extra={},view="xchmarket")=>{const r=await request(op,extra,view);assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(r.data.ok,true);assert.notEqual(r.data.rejected,true,r.data.msg);return r.data;};
const state=()=>JSON.parse(db.prepare("SELECT game FROM mw_player WHERE id=1").get().game);
const fixture=fn=>{const s=state();fn(s);db.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));};
const farms=s=>[s.mining.chia,...(s.mining.chiaAdditional??[])];
const cents=s=>Math.round(s.cash*100000);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+" ≠ "+b);
try{
 const setup=await call("/api/setup",{seed:"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",pin:"Lot4Fixture!786",code:String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,"0")});
 assert.equal(setup.status,200,JSON.stringify(setup.data));
 cookie=setup.headers.get("set-cookie").split(";")[0];
 await pass("hq",{hub:"aix",level:"easy",business:"producer"});
 fixture(s=>{
  s.t=286;s.cash=30000;s.owned=[0,1];s.linked=[0,1];s.gridRoutes={1:{capacityMW:100}};s.marketOn=false;
  s.plants=[0,1].flatMap(z=>[0,1].map(i=>({id:30+z*2+i,k:"nuclear",z,on:true,wear:0,readyAt:0,repairUntil:0})));
  s.uid=35;s.clockPolicy="notify";delete s.safeFlag;
 });
 for(const site of [0,1]){
  const {order}=await pass("hardwareIssue",{purchase:{type:"chiaOrder",k:"one",site,settle:"store"}},"mining");
  assert.equal(order.status,"issued");
  const {order:confirmed}=await pass("hardwareConfirm",{id:order.id},"mining");
  assert.equal(confirmed.status,"completed");
 }
 const initial=await pass("read",{},"mining");
 assert.deepEqual(initial.ui.workshop.chia.report.sites.map(x=>[x.site,x.farms]),[[0,1],[1,1]]);
 fixture(s=>{farms(s)[0].xch=1.2;farms(s)[1].xch=.3;farms(s)[0].pendingXCH=.12;farms(s)[1].pendingXCH=.25;});
 const a={id:1,xchAtoms:10000000,limitPriceCents:0},b={id:2,xchAtoms:10000000,limitPriceCents:0};
 const beforeRead=await pass("read");
 const quote=async q=>(await pass("xchQuote",{quote:q})).ui.xchQuote;
 const first=await quote(a),stale=await quote(b);
 assert(first.ok&&stale.ok);
 await pass("speed",{speed:16});now+=312.5;await pass("read");await pass("speed",{speed:0});
 assert.equal(state().t,287);
 assert.equal((await quote(a)).token,first.token,"Un devis inchangé reste utilisable dans son heure simulée");
 const before=state(),requestRef=randomUUID();
 const action={type:"xchSell",...a,quote:first.token,requestRef,scope:beforeRead.game.marketOrderScope},act=action=>request("action",{action});
 const [r,replay]=await Promise.all([act(action),act(action)]);
 assert.equal(r.status,200);assert.equal(replay.status,200);
 const receipt=r.data.marketReceipt;
 assert.equal(receipt.status,"completed");assert.equal(receipt.amountCents,first.amountCents);assert.deepEqual(receipt,replay.data.marketReceipt);
 close(receipt.quantity,-.1);
 assert.equal(cents(state())-cents(before),receipt.amountCents);
 close(farms(before)[0].xch-farms(state())[0].xch,.1);
 close(farms(state())[1].xch,farms(before)[1].xch);
 const readReceipt=await call("/api/market-order/status",{id:requestRef,scope:beforeRead.game.marketOrderScope});
 assert.deepEqual(readReceipt.data.marketReceipt,receipt);
 assert.equal((await act({...action,xchAtoms:10000001})).status,409);
 const staleResult=await act({type:"xchSell",...b,quote:stale.token,requestRef:randomUUID()});
 assert.equal(staleResult.data.marketReceipt.status,"refused");
 assert.equal(staleResult.data.marketReceipt.amountCents,0);
 const afterRead=await pass("read");
 const depth=p=>p.ui.xchMarket.book.bids.reduce((sum,z)=>sum+z.xchAtoms,0);
 assert.equal(depth(beforeRead)-depth(afterRead),a.xchAtoms);
 const pending=(await pass("xchQuote",{quote:{id:2,xchAtoms:31000000,limitPriceCents:0}})).ui.xchQuote;
 assert.equal(pending.ok,false);assert.match(pending.reason,/attente/);
 for(const [id,limitPriceCents] of [[1,10000],[2,2500]])await pass("action",{action:{type:"xchSchedule",id,mode:"daily",limitPriceCents,xchAtoms:20000000}});
 await pass("speed",{speed:16});now+=312.5;await pass("read");
 const after=state(),proj=await pass("read");
 assert.equal(after.t,288);
 assert.equal(farms(after)[0].xchLastDaily.status,"unfilled");
 assert.equal(farms(after)[1].xchLastDaily.status,"completed");
 const daily=proj.ui.xchMarket.sales.find(q=>q.kind==="scheduled");
 assert.equal(daily.farmId,2);assert.equal(daily.xchAtoms,20000000);
 assert.equal(daily.amountCents,daily.grossCents-daily.feeCents);
 assert.equal(after.bankLedger.rows.filter(r=>r.ref===daily.ref).length,1);
 assert.equal(Math.round(after.bankLedger.rows.find(r=>r.ref===daily.ref).amount*100000),daily.amountCents);
 close(farms(after)[1].xch,.3+.25-.2+farms(after)[1].mined-.25);
 now+=312.5;await pass("read");
 assert.equal(state().mining.xchSales.filter(q=>q.kind==="scheduled").length,1);
 assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
 console.log(JSON.stringify({test:"Worker XCH isolé",ok:true,sites:initial.ui.workshop.chia.report.sites.map(x=>x.site),
  direct:{xchAtoms:a.xchAtoms,amountCents:receipt.amountCents,replaySecondDebitCents:0},staleRefused:true,
  pendingRefused:true,scheduled:{tick:daily.tick,farm:daily.farmId,xchAtoms:daily.xchAtoms,amountCents:daily.amountCents,
   refusedOtherFarm:true,ledgerRows:1}}));
}finally{Date.now=old;db.close();rmSync(dir,{recursive:true,force:true});}
