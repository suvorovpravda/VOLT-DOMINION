import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import vm from "node:vm";
import {createHmac} from "node:crypto";
const worker=(await import(process.env.VOLT_WORKER?pathToFileURL(process.env.VOLT_WORKER):new URL("../../dist/server/index.js",import.meta.url))).default;
const sqlite=new DatabaseSync(":memory:");
sqlite.exec(readFileSync(new URL("../../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const st=sqlite.prepare(sql);return {first:async()=>st.get(...args)??null,run:async()=>st.run(...args),all:async()=>({results:st.all(...args)})}}}},async batch(q){sqlite.exec("BEGIN");try{const r=[];for(const x of q)r.push(await x.run());sqlite.exec("COMMIT");return r;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const env={DB,MEGAWATT_AUTH_KEY:"abcdef1234567890".repeat(4)};
const origin="https://qa.invalid";
let now=1796800000000;
Date.now=()=>now;
const cnt=Buffer.alloc(8);cnt.writeBigUInt64BE(BigInt(Math.floor(now/30000)));
const h=createHmac("sha1","12345678901234567890").update(cnt).digest();
const secret=String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,"0");
let cookie="";
async function req(path,data){
 const r=await worker.fetch(new Request(origin+path,{
  method:data===undefined?"GET":"POST",
  headers:{Origin:origin,Cookie:cookie,...(data===undefined?{}:{"Content-Type":"application/json"})},
  body:data===undefined?undefined:JSON.stringify(data)
 }),env);
 const body=await r.text();
 return {status:r.status,headers:r.headers,body,json:r.headers.get("Content-Type")?.includes("application/json")?JSON.parse(body):null};
}
assert.equal((await req("/api/play",{op:"read",view:"overview"})).status,401);
const setup=await req("/api/setup",{pin:"FixtureAudit!42Plan",code:secret,seed:"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"});
assert.equal(setup.status,200,setup.body);cookie=setup.headers.get("set-cookie").split(";")[0];
const before=await req("/api/play",{op:"read",view:"overview"});
assert.equal(before.json.game.hq,null);
const play=(input)=>req("/api/play",input);
const saved=()=>sqlite.prepare("SELECT game,rev,speed,clock_at,lease_until FROM mw_player WHERE id=1").get();
const game=()=>JSON.parse(saved().game);
const replace=(s,row=saved())=>sqlite.prepare("UPDATE mw_player SET game=?,rev=?,speed=0,clock_at=?,lease_until=0 WHERE id=1").run(JSON.stringify(s),row.rev,now);
const read=(view,extra={})=>play({op:"read",view,...extra});
const start=await play({op:"hq",view:"connections",hub:"aix",level:"realistic",business:"producer",guide:false});
assert.equal(start.status,200,start.body);
const f=game();f.cash=20000;f.owned=[0,1,2];
const solar=f.plants.find(x=>x.k==="solar");
Object.assign(solar,{readyAt:0,wireAt:null,on:false});
f.plants.push({...solar,id:702},{...solar,id:703,z:2});
const view=async()=> (await read("connections")).json.ui;
replace(f);
const u=await view(), cost=u.assets.find(x=>x.id===solar.id).wireCost;
assert.ok(cost>0);assert.equal(cost,u.assets.find(x=>x.id===702).wireCost);
const ledger=f.bankLedger??={start:f.t,opening:f.cash,clipped:false,rows:[]};
ledger.rows=Array.from({length:400},(_,i)=>({id:i+1,at:f.t,amount:i===399?-cost:-1,balance:f.cash+399-i,
 label:i===399?"Raccordement commandé. Essais de réseau pendant 6 h simulées.":"Historique de test"}));
ledger.next=400;replace(f);
const route={z:1,voltage:"standard",points:[]};
const lineQuote=(await play({op:"lineQuote",view:"connections",route})).json.ui.lineQuote;
assert.equal(lineQuote.valid,true,lineQuote.reason);
const turnkey=(await view()).assets.find(x=>x.id===703).turnkey;
assert.equal(turnkey.needsSector,true);
const requests=[
 ["cableIssue",{id:solar.id},cost,"cable",solar.id,0],
 ["cableIssue",{id:702},cost,"cable",702,0],
 ["lineIssue",{route},lineQuote.cost,"line",1,1],
 ["turnkeyIssue",{id:703},turnkey.total,"turnkey",703,2],
];
const orders=[];
const confirm=id=>play({op:"lineConfirm",view:"connections",id});
for(const [op,extra,expectedCost,family,asset,z] of requests){
 const draft=(await play({op,view:"connections",expectedCost,...extra})).json.order;
 assert.equal(draft.status,"issued",JSON.stringify(draft));
 const res=await confirm(draft.id);
 assert.equal(res.json?.order?.status,"completed",res.body);
 const q=res.json.order;assert.equal(q.family,family);assert.equal(q.assetId,asset);assert.equal(q.z,z);
 orders.push(q);
}
assert.equal(new Set(orders.map(q=>q.id)).size,4);
const state=game(), raw=state.bankLedger.rows.slice(-4);
assert.ok(state.bankLedger.clipped);
assert.equal(state.bankLedger.rows.length,400);
assert.deepEqual(raw.map(x=>x.ref),orders.map(x=>x.id),"les 4 débits doivent porter leur propre reçu, même lorsque le relevé est plein");
assert.deepEqual(raw.map(x=>x.amount),orders.map(x=>-x.cost));
assert.ok(raw.every(x=>x.at===f.t));
assert.equal(state.cash,f.cash-orders.reduce((n,x)=>n+x.cost,0));
const beforeReads=saved();
const rows=(await read("market")).json.ui.bankStatement.rows;
for(const q of orders){
 const entries=rows.filter(x=>x.lineReceiptRef===q.id);assert.equal(entries.length,1);
 const [r]=entries;assert.equal(r.lineReceiptFamily,q.family);assert.equal(r.lineReceiptZone,q.z);
 assert.equal(r.lineReceiptAssetId,q.family==="line"?null:q.assetId);
 assert.deepEqual((await req("/api/line/status",{id:q.id})).json.order,q);
 assert.deepEqual((await confirm(q.id)).json.order,q);
}
assert.equal(rows.find(x=>x.id===400).lineReceiptRef,undefined);
assert.deepEqual(saved(),beforeReads);
const calls=[], dialogs=[];
const ctx=vm.createContext({
 snapshot:{ui:{bankStatement:{rows}}},tab:"market",
 e:x=>String(x),row:(k,v)=>k+": "+v,button:(id,label,attrs="")=>`<button data-a="${id}" ${attrs}>${label}</button>`,caseMoment:t=>"J "+t,
 modal:html=>dialogs.push(html),toast:msg=>assert.fail(msg),
 voltBeginDialogIntent:()=>({}),voltDialogIsCurrent:()=>true,voltUseDialogIntent:(_intent,render)=>render(),
 api:async(path,input)=>{calls.push(path);return (await req(path,input)).json;}
});
vm.runInContext(readFileSync(new URL("../../web/atlas/bank-portal.js",import.meta.url),"utf8"),ctx);
for(const q of orders){
 const r=rows.find(x=>x.lineReceiptRef===q.id);
 await ctx.vdBankLineReceipt(r.id,r.lineReceiptRef);
 assert.ok(dialogs.at(-1).includes(q.id));
 assert.ok(dialogs.at(-1).includes(r.lineReceiptSector));
 const dialog=dialogs.at(-1);
 if(q.family!=="line"){
  assert.ok(dialog.includes("nº "+q.assetId));
  assert.doesNotMatch(dialog,/data-a="line-dossier-open"/);
 }else{
  assert.ok(dialog.includes(`data-a="line-dossier-open" data-z="${q.z}" data-at="${q.at}" data-from="bank"`));
 }
}
await ctx.vdBankLineReceipt(400,orders[0].id);
assert.equal(dialogs.length,4);assert.deepEqual(calls,orders.map(()=>"/api/line/status"));
assert.deepEqual(saved(),beforeReads);
console.log("PASS : 2 câbles homonymes, liaison et forfait, relevé de 400 lignes, 4 reçus exacts, historique sans lien, relectures et rejeux sans écriture.");
