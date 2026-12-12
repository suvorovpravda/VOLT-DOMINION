import assert from "node:assert/strict";
import {createServer} from "node:http";
import {once} from "node:events";
import {readFileSync} from "node:fs";
import {createHmac,randomUUID} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {runInNewContext} from "node:vm";
import worker from "../dist/server/index.js";

const db=new DatabaseSync(":memory:");
db.exec(readFileSync(new URL("../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const s=db.prepare(sql);return {first:async()=>s.get(...args)??null,run:async()=>s.run(...args),all:async()=>({results:s.all(...args)})}}}},async batch(q){db.exec("BEGIN");try{const r=[];for(const x of q)r.push(await x.run());db.exec("COMMIT");return r;}catch(e){db.exec("ROLLBACK");throw e;}}};
const env={DB,MEGAWATT_AUTH_KEY:"abcdef0123456789".repeat(4)};
const snapshot=()=>{const r=db.prepare("SELECT game,rev,speed FROM mw_player WHERE id=1").get(),g=JSON.parse(r.game);return {cash:g.cash,t:g.t,rev:r.rev,speed:r.speed,projects:g.projects.map(p=>({id:p.seq,ref:p.requestRef,deposit:p.deposit}))};};
let lost=null,drop=false;
const BEFORE=process.env.BEFORE_COMMIT_LOSS==="1";
const server=createServer(async(req,res)=>{
 try{
  const raw=[];for await(const c of req)raw.push(c);
  const body=raw.length?Buffer.concat(raw).toString():undefined;
  const input=body?JSON.parse(body):null;
  if(BEFORE&&drop&&input?.action?.type==="build"){
   lost={ref:input.action.requestRef,state:snapshot()};drop=false;req.socket.destroy();return;
  }
  const response=await worker.fetch(new Request(origin+req.url,{method:req.method,headers:req.headers,body}),env);
  if(drop&&input?.action?.type==="build"&&response.status===200){
   const j=await response.json();
   assert.ok(j.ok&&(!j.rejected||j.msg?.includes("déjà été enregistré")),j.msg);
   lost={ref:input.action.requestRef,state:snapshot()};
   drop=false;req.socket.destroy();return;
  }
  res.writeHead(response.status,Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
 }catch(e){console.error(e);res.writeHead(500);res.end("fixture error");}
}).listen(0,"127.0.0.1");
await once(server,"listening");const origin="http://127.0.0.1:"+server.address().port;
let cookie="";
async function post(path,input){
 const r=await fetch(origin+path,{method:"POST",headers:{Origin:origin,Cookie:cookie,"Content-Type":"application/json"},body:JSON.stringify(input)});
 if(r.headers.get("set-cookie"))cookie=r.headers.get("set-cookie").split(";")[0];
 return {status:r.status,j:await r.json()};
}
const play=(x,view="projects")=>post("/api/play",{view,...x});
const read=async(view)=>{const r=await play({op:"read"},view);assert.equal(r.status,200);return r.j;};
const source=readFileSync(new URL("../web/client.js",import.meta.url),"utf8");
const start=source.indexOf(' if(type==="project-budget-confirm"){');
const end=source.indexOf(' if(type==="crypto-sweep-toggle")',start);
assert.ok(start>0&&end>start);
const handler=source.slice(start,end);
const details=readFileSync(new URL("../web/atlas/project-dossier.js",import.meta.url),"utf8");
const helpers=details.slice(details.indexOf("function projectDepositIntent("),details.indexOf("function openProjectBudget("));
assert.ok(helpers.length>300);
const store=new Map(), refs=[], notices=[], resultList=[];
async function uiConfirm(j,action){
 const dialog={open:true,querySelectorAll:()=>[],querySelector:()=>null,close(){this.open=false;}};
 const ctx={
 busy:false,type:"project-budget-confirm",a:action,snapshot:j,crypto:{randomUUID},
 catalogueKey:(x,key,model)=>x.k===key&&(!model||x.model===model),
 localStorage:{get length(){return store.size;},key:i=>[...store.keys()][i]??null,getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
 $:()=>dialog,toast:m=>notices.push(m),
 command:async payload=>{refs.push(payload.action.requestRef);try{const a=await play(payload);resultList.push(a.j);return a.j;}catch(e){assert.equal(e.cause?.code,"UND_ERR_SOCKET");notices.push("Réponse coupée");}}
 };
 await runInNewContext(helpers+"\n(async()=>{"+handler+"})()",ctx);
 return dialog.open;
}
try{
 const version=await (await fetch(origin+"/api/version")).json();
 assert.match(version.version,/^[a-f0-9]{16}$/);
 if(process.env.EXPECTED_BUILD)assert.equal(version.version,process.env.EXPECTED_BUILD);
 const cnt=Buffer.alloc(8);cnt.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const h=createHmac("sha1","12345678901234567890").update(cnt).digest();
 const code=String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,"0");
 assert.equal((await post("/api/setup",{pin:"Banc!P0Jeu42Recette",seed:"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",code})).status,200);
 assert.equal((await play({op:"hq",hub:"aix",level:"easy",business:"producer"})).j.ok,true);
 const before=snapshot(), initial=await read("plant");
 const q=initial.ui.catalog.find(a=>a.k==="solar").quotes[0],action={k:"solar",z:"0",quote:q.materials.token};
 assert.ok(q.allowed!==false&&q.deposit>0);
 drop=true;
 assert.equal(await uiConfirm(initial,action),true);
 assert.ok(lost);assert.equal(lost.ref,refs[0]);assert.equal(store.size,1);
 assert.equal(lost.state.cash,before.cash-(BEFORE?0:q.deposit));
 assert.equal(lost.state.projects.length,before.projects.length+(BEFORE?0:1));
 assert.equal(lost.state.rev,before.rev+(BEFORE?0:1));assert.equal(lost.state.t,before.t);
 if(process.env.LEGACY_STORAGE==="1"){store.clear();store.set("volt.project.intent."+action.quote+".",lost.ref);}

 // La fixture avance uniquement l'horodatage à la semaine 1 : cotation recalculée par le moteur réel.
 const previousRow=db.prepare("SELECT game FROM mw_player WHERE id=1").get(), moved=JSON.parse(previousRow.game);
 moved.t=7*288;
 db.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(moved));
 const reloaded=await read("plant"), newer=reloaded.ui.catalog.find(a=>a.k==="solar").quotes[0];
 assert.notEqual(newer.materials.token,action.quote);
 assert.ok(newer.allowed!==false);
 const preRetry=snapshot();
 const retryAction={...action,quote:newer.materials.token};
 if(process.env.TWICE_LOST==="1"){
  drop=true;
  assert.equal(await uiConfirm(reloaded,retryAction),true);
  assert.deepEqual(snapshot(),preRetry);
 }
 assert.equal(await uiConfirm(reloaded,retryAction),false);
 const result=snapshot();
 const fixed=process.env.EXPECT_FIXED!=="0";
 if(BEFORE){
  assert.deepEqual(result,preRetry,"Un devis expiré dont l’ordre n’est jamais arrivé ne doit pas être signé au nouveau prix.");
  assert.equal(refs[1],lost.ref);
  assert.match(resultList[0].msg,/devis acier.cuivre a changé/);
  assert.equal(store.size,0);
  assert.equal(await uiConfirm(reloaded,retryAction),false);
  assert.notEqual(refs.at(-1),lost.ref);
  assert.equal(snapshot().projects.length,1);
  assert.equal(snapshot().cash,result.cash-newer.deposit);
 }else if(fixed){
  assert.equal(result.cash,preRetry.cash,"aucun deuxième acompte");
  assert.equal(result.projects.length,1);
  assert.equal(refs[1],lost.ref);
  assert.match(resultList[0].msg,/déjà été enregistré/);
  assert.equal(store.size,0);
  if(process.env.NEW_ORDER==="1"){
   assert.equal(await uiConfirm(reloaded,retryAction),false);
   assert.notEqual(refs.at(-1),lost.ref);
   assert.equal(snapshot().projects.length,2);
   assert.equal(snapshot().cash,result.cash-newer.deposit);
  }
 } else {
  assert.notEqual(refs[1],lost.ref);
  assert.equal(result.projects.length,2);
  assert.equal(result.cash,preRetry.cash-newer.deposit);
 }
 console.log(JSON.stringify({verdict:fixed?"patch : reprise du même ordre":"V179 : deuxième ordre créé",version:version.version,
   premiereCotation:action.quote,secondeCotation:retryAction.quote,premierDebitEUR:(BEFORE?0:q.deposit*1000),
   debitApresRepriseEUR:(preRetry.cash-result.cash)*1000,dossiers:result.projects.map(x=>x.id),
   referenceStable:refs[1]===lost.ref,cashEUR:[before.cash,lost.state.cash,result.cash].map(x=>x*1000),
   message:resultList[0]?.msg??null},null,2));

} finally{server.closeAllConnections();await new Promise(r=>server.close(r));db.close();}
