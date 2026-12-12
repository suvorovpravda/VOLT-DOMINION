import assert from "node:assert/strict";
import {createServer} from "node:http";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {createHmac,randomUUID} from "node:crypto";
import vm from "node:vm";
import {pathToFileURL} from "node:url";
import {resolve,sep} from "node:path";
const here=new URL("../../",import.meta.url);
const checkout=process.env.VOLT_QA_CHECKOUT?pathToFileURL(resolve(process.env.VOLT_QA_CHECKOUT)+sep):here;
const worker=(await import(new URL("dist/server/index.js",checkout))).default;
const src=readFileSync(new URL("dist/server/index.js",checkout),"utf8");
const G=vm.runInNewContext(src.slice(0,src.indexOf("const HTML="))+"\nGRID",{structuredClone});
const db=new DatabaseSync(":memory:");
db.exec(readFileSync(new URL("drizzle/0000_player.sql",checkout),"utf8"));
const DB={prepare(sql){return {bind(...args){const s=db.prepare(sql);return {first:async()=>s.get(...args)??null,run:async()=>s.run(...args),all:async()=>({results:s.all(...args)})}}}},
 async batch(q){db.exec("BEGIN");try{const r=[];for(const x of q)r.push(await x.run());db.exec("COMMIT");return r;}catch(e){db.exec("ROLLBACK");throw e;}}};
const env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
const origin="https://lot3cd.invalid";
const seed="GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
const digest=createHmac("sha1","12345678901234567890").update(counter).digest();
const code=String((digest.readUInt32BE(digest[19]&15)&0x7fffffff)%1000000).padStart(6,"0");
const invoke=(route,body,cookie)=>worker.fetch(new Request(origin+route,{method:"POST",
 headers:{Origin:origin,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)}),env);
const setup=await invoke("/api/setup",{pin:"FixtureAudit!42Plan",code,seed});
assert.equal(setup.status,200);
const cookie=setup.headers.get("set-cookie").split(";")[0];
const play=async body=>{
 const r=await invoke("/api/play",body,cookie);assert.equal(r.status,200);return r.json();
};
await play({op:"hq",view:"overview",hub:"aix",level:"easy",business:"producer",guide:false});
const row=()=>db.prepare("SELECT game,rev FROM mw_player WHERE id=1").get();
const save=s=>db.prepare("UPDATE mw_player SET game=?,rev=rev+1,speed=0,lease_until=0 WHERE id=1").run(JSON.stringify(s));
const game=()=>JSON.parse(row().game);
let state=game();state.owned=[0,1];state.cash=20000;save(state);
let r=await play({op:"action",view:"fuels",action:{type:"gasRent",k:"oilDepot",z:0}});assert.equal(r.rejected,false);
const depot=G.fuelChainDepot(game(),0,"oil");
const order=(await play({op:"gasMarketIssue",view:"fuels",id:depot.id,amount:350})).order;
const paid=(await play({op:"gasMarketConfirm",view:"fuels",id:order.id})).order;
assert.equal(paid.status,"completed");
state=game();while(state.t<paid.at)G.tick(state);save(state);
const depotState=structuredClone(game());
state=game();state.cash=20000;state.exchange=200;state.marketOn=true;save(state);
const beforeHardware=game().cash;
const hw=(await play({op:"hardwareIssue",view:"mining",purchase:{type:"chiaOrder",k:"one",site:0,settle:"store"}})).order;
assert.equal(hw.status,"issued");
const confirmed=(await play({op:"hardwareConfirm",view:"mining",id:hw.id})).order;
assert.equal(confirmed.status,"completed");
const debited=game().cash;
const repeat=(await play({op:"hardwareConfirm",view:"mining",id:hw.id})).order;
assert.equal(repeat.id,hw.id);assert.equal(game().cash,debited);
state=game();
while(state.t<150)G.tick(state);
save(state);
const chiaState=structuredClone(game());
const trade=(await play({op:"read",view:"cryptomarket"})).ui.assets.find(c=>c.ticker==="ORV"||c.label?.includes("Bitcon")).tickets.find(t=>t.side==="buy"&&t.selection===50);
assert.ok(trade?.token);
const beforeCrypto=game().cash, cryptoAction={type:"cryptoBuy",k:"BTC",quote:trade.token,amount:50,requestRef:randomUUID()};
const firstCrypto=await play({op:"action",view:"cryptomarket",action:cryptoAction});
assert.equal(firstCrypto.rejected,false);
const afterCrypto=game().cash;assert.ok(Math.abs(beforeCrypto-afterCrypto-50)<1e-8);
assert.equal(firstCrypto.marketReceipt.amountCents,-5_000_000);
assert.deepEqual((await play({op:"action",view:"cryptomarket",action:cryptoAction})).marketReceipt,firstCrypto.marketReceipt);
assert.equal(game().cash,afterCrypto);
save(structuredClone(chiaState));

const asset=(id,k,z)=>({id,k,z,on:true,readyAt:0,wear:0,repairUntil:0});
const berthCase=(mode,withBattery)=>{
 const s=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
 Object.assign(s,{t:48,plants:[asset(1,"nuclear",mode==="deficit"?0:1),...(withBattery?[asset(4,"battery",1)]:[])],
 linked:[0,1],owned:[0,1],gridRoutes:{1:{capacityMW:3}},batteryBalances:withBattery?{4:8}:{},marketOn:false,flex:false});
 s.mining.mode="off";
 return withBattery?G.act(s,{type:"storageMode",k:mode==="deficit"?"discharge":"charge"})[0]:s;
};
const adminState=()=>{
 let s=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
 s.cash=90000;
 [s]=G.act(s,{type:"build",k:"hydro",z:0,aid:["municipal"]});
 assert.ok(s.projects.length);
 // Jump only by real simulated ticks for the dated decision. The receipt metadata
 // below is an independent synthetic fixture; never uses a live campaign.
 const q=s.projects[0], deadline=q.aids?.municipal?.at;
 assert.ok(Number.isSafeInteger(deadline));
 while(s.t<deadline)G.tick(s);
 assert.ok(s.projects[0].aids?.municipal?.decided!=null);
 return s;
};
const fixture=readFileSync(new URL("scripts/e2e/ui-lot3cd-probe.js",here),"utf8");
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let mutations=0;
const port=Number(process.env.PORT??3000);
createServer(async (req,res)=>{
 try{
  const url=new URL(req.url,origin);
  const json=(obj,status=200)=>{res.writeHead(status,{"content-type":"application/json","cache-control":"no-store"});res.end(JSON.stringify(obj));};
  if(url.pathname==="/__qa/probe.js"){res.writeHead(200,{"content-type":"text/javascript","cache-control":"no-store"});res.end(fixture);return;}
  if(url.pathname==="/__qa/status")return json({t:game().t,mutations,order:order.id,hwDebitEUR:Math.round((beforeHardware-debited)*1000),hardwareSameRef:hw.id===repeat.id,hardwareSecondDebitEUR:0,cryptoDebitEUR:Math.round((beforeCrypto-afterCrypto)*1000),cryptoSecondDebitEUR:0});
  if(url.pathname==="/__qa/scenario"&&req.method==="POST"){
   const c=url.searchParams.get("case");
   const configs={
    "surplus-charge":()=>berthCase("surplus",true),"surplus-empty":()=>berthCase("surplus",false),
    "deficit-discharge":()=>berthCase("deficit",true),"deficit-empty":()=>berthCase("deficit",false),
    "admin":adminState,"depot":()=>structuredClone(depotState),"chia":()=>structuredClone(chiaState)
   };
   if(!Object.hasOwn(configs,c))return json({error:"fixture inconnue"},404);
   save(configs[c]());return json({t:game().t});
  }
  if(url.pathname==="/__qa/step"&&req.method==="POST"){
   const s=game();G.tick(s);save(s);return json({t:s.t});
  }
  const headers=new Headers(req.headers);headers.set("Origin",origin);headers.set("Cookie",cookie);
  let body;
  if(req.method!=="GET"&&req.method!=="HEAD"){
   const chunks=[];for await(const chunk of req)chunks.push(chunk);body=Buffer.concat(chunks);
   const input=JSON.parse(body);
   if(url.pathname==="/api/play"&&!["read","presence"].includes(input.op)){mutations++;return json({ok:false,error:"Écriture exclue du banc de recette"},403);}
   if(url.pathname!=="/api/play"&&!/^\/api\/(?:gas-market|line|supply|hedge|hardware|gpu)\/status$/.test(url.pathname))return json({ok:false,error:"Hors banc"},403);
  }
  const response=await worker.fetch(new Request(url,{method:req.method,headers,body}),env);
  if(url.pathname==="/api/gas-market/status")await sleep(450);
  const out=Object.fromEntries(response.headers);delete out["set-cookie"];out["cache-control"]="no-store";
  if(url.pathname==="/"&&url.searchParams.has("recette")){
   const html=(await response.text()).replace("</body>","<script src=/__qa/probe.js defer></script></body>");
   delete out["content-length"];res.writeHead(response.status,out);res.end(html);
  }else{res.writeHead(response.status,out);res.end(Buffer.from(await response.arrayBuffer()));}
 }catch(err){res.writeHead(500);res.end(String(err));}
}).listen(port,"127.0.0.1",function(){console.log("FIXTURE_PORT="+this.address().port);});
