import assert from "node:assert/strict";
import {createServer} from "node:http";
import {DatabaseSync} from "node:sqlite";
import {createHmac,randomUUID} from "node:crypto";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import vm from "node:vm";

const workerURL=process.env.VOLT_WORKER?pathToFileURL(process.env.VOLT_WORKER):new URL("../../dist/server/index.js",import.meta.url);
const {default:worker}=await import(workerURL);
const bundle=readFileSync(workerURL,"utf8");
const G=vm.runInNewContext(bundle.slice(0,bundle.indexOf("const HTML="))+"\nGRID",{structuredClone});
const sqlite=new DatabaseSync(":memory:");
sqlite.exec(readFileSync(new URL("../../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const s=sqlite.prepare(sql);return {
 first:async()=>s.get(...args)??null,run:async()=>s.run(...args),all:async()=>({results:s.all(...args)})};}};},
 async batch(q){sqlite.exec("BEGIN");try{const r=[];for(const f of q)r.push(await f.run());sqlite.exec("COMMIT");return r;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const origin="https://market-retry-fixture.invalid",env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
const now=1796800000000;Date.now=()=>now;
const nonce=Buffer.alloc(8);nonce.writeBigUInt64BE(BigInt(Math.floor(now/30000)));
const otp=createHmac("sha1","12345678901234567890").update(nonce).digest();
const code=String((otp.readUInt32BE(otp.at(-1)&15)&0x7fffffff)%1000000).padStart(6,"0");
const call=(body,cookie,path="/api/play")=>worker.fetch(new Request(origin+path,{
 method:"POST",headers:{Origin:origin,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)
}),env);
const setup=await call({pin:"Quartz!9Roche&27",seed:"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",code},null,"/api/setup");
assert.equal(setup.status,200);
const cookie=setup.headers.get("set-cookie").split(";")[0];
const hq=await call({op:"hq",hub:"aix",view:"rivals",level:"easy",business:"producer",guide:false,worldSeed:"AIX-2021"},cookie);
assert.equal(hq.status,200);assert.equal((await hq.json()).game.hq,"aix");
const row=()=>sqlite.prepare("SELECT game,rev,speed FROM mw_player WHERE id=1").get();
const current=()=>JSON.parse(row().game);
{
 const s=current();s.cash=1000000;s.carbon.bank=1000;s.carbon.auto=false;
 sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));
}
assert.equal(row().speed,0,"La fixture doit garder les cours au même tick.");
const target=current().rivals.find(r=>!r.acquired);
assert.ok(target);
const metric=s=>({cash:s.cash,stake:s.stakes[target.i]??0,known:s.stakeBook?.[target.i]?.known??0,co2:s.carbon.bank});
const data=(type,ref=randomUUID(),targetId=target.i)=>({op:"action",view:type.startsWith("carbon")?"carbon":"rivals",
 action:{type,...(type.startsWith("carbon")?{}:{id:targetId}),requestRef:ref}});
const ok=(body,status)=>{assert.equal(status,200,JSON.stringify(body));assert.equal(body.ok,true,JSON.stringify(body));assert.notEqual(body.rejected,true,JSON.stringify(body));};
let dropRef=null,dropped=null;
const server=createServer(async(req,res)=>{
 try{
  assert.equal(req.url,"/api/play");assert.equal(req.method,"POST");
  const chunks=[];for await(const c of req)chunks.push(c);
  const body=JSON.parse(Buffer.concat(chunks)),r=await call(body,cookie),out=await r.json();
  if(dropRef!==null&&body.action?.requestRef===dropRef){
   ok(out,r.status);dropRef=null;dropped={json:out,after:row()};req.socket.destroy();return;
  }
  res.writeHead(r.status,{"Content-Type":"application/json"});res.end(JSON.stringify(out));
 }catch(e){res.writeHead(500,{"Content-Type":"application/json"});res.end(JSON.stringify({testError:String(e)}));}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const end=()=>new Promise(r=>{server.close(r);server.closeAllConnections();});
const request=async body=>{
 const r=await fetch("http://127.0.0.1:"+server.address().port+"/api/play",{
  method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(5000)
 });
 return {status:r.status,json:await r.json()};
};
const checkDelta=(before,after,type)=>{
 const q=G.quote(before,before.rivals.find(r=>r.i===target.i)),
       co2=G.preview(before).prices.co2,b=metric(before),n=metric(after);
 const expected=type==="block"?[-q.block,5,50000,0]:type==="blockSell"?[q.blockSale,-5,-50000,0]:
  type==="carbonBuy"?[-co2*500*1.025/1000,0,0,500]:[co2*500*.975/1000,0,0,-500];
 const actual=[n.cash-b.cash,n.stake-b.stake,n.known-b.known,n.co2-b.co2];
 assert.ok(Math.abs(actual[0]-expected[0])<1e-7,type+" caisse : "+JSON.stringify({actual,expected}));
 assert.deepEqual(actual.slice(1),expected.slice(1),type+" titres/quotas");
 assert.equal(after.t,before.t);
 return {...n,deltaEUR:Math.round(actual[0]*100000)/100};
};
const collision=async requestBody=>{
 const before=row(),r=await request(requestBody);
 assert.ok(r.status>=400&&r.status<500||r.json.rejected===true,"Collision de référence non refusée : "+JSON.stringify(r));
 const after=row();assert.equal(after.rev,before.rev,"Une collision ne doit pas changer la révision");assert.ok(after.game===before.game,"Une collision ne doit rien écrire");
};
try{
 const noReference=data("block");delete noReference.action.requestRef;
 const initialRow=row();
 assert.equal((await request(noReference)).status,400);
 assert.deepEqual(row(),initialRow);
 const absent=await call({id:randomUUID(),scope:"legacy"},cookie,"/api/market-order/status");
 assert.equal(absent.status,200);
 assert.equal((await absent.json()).marketReceipt,null);
 assert.deepEqual(row(),initialRow);
 for(const type of ["block","blockSell","carbonBuy","carbonSell"]){
  const b=data(type),before=current(),old=row();dropRef=b.action.requestRef;dropped=null;
  await assert.rejects(request(b),e=>e.cause?.code==="UND_ERR_SOCKET","La réponse doit être coupée après commit réel");
  assert.ok(dropped);assert.equal(dropped.after.rev,old.rev+1,"Une écriture après la coupure");
  const delta=checkDelta(before,current(),type);
  const looked=await call({id:b.action.requestRef,scope:"legacy"},cookie,"/api/market-order/status");
  assert.equal(looked.status,200);
  const original=(await looked.json()).marketReceipt;
  assert.deepEqual(original,dropped.json.marketReceipt);
  assert.equal(original.amountCents,Math.round(delta.deltaEUR*100));
  assert.equal(original.quantity,type==="block"?50000:type==="blockSell"?-50000:type==="carbonBuy"?500:-500);
  assert.deepEqual(row(),dropped.after,"La lecture du reçu ne modifie pas la campagne.");
  const p=await request(b);ok(p.json,p.status);assert.deepEqual(p.json.marketReceipt,original);
  const replayState=row();
  assert.equal(replayState.rev,dropped.after.rev,type+" : aucune nouvelle révision au rejeu, "+
   JSON.stringify({commit:metric(JSON.parse(dropped.after.game)),afterReplay:metric(JSON.parse(replayState.game))}));
  assert.ok(replayState.game===dropped.after.game,type+" : ni nouvel état, ni écriture supplémentaire");
  const sameFamilyOther=type==="block"?"blockSell":type==="blockSell"?"block":type==="carbonBuy"?"carbonSell":"carbonBuy";
  await collision(data(sameFamilyOther,b.action.requestRef));
  await collision(data(type.startsWith("carbon")?"block":"carbonBuy",b.action.requestRef));
  if(!type.startsWith("carbon")){
   const other=current().rivals.find(r=>r.i!==target.i&&!r.acquired);
   assert.ok(other);await collision(data(type,b.action.requestRef,other.i));
  }
  console.log(JSON.stringify({test:type,socketPerdue:"après commit",revision:dropped.after.rev,rejeu:"aucune écriture",collision:"refusée",...delta}));
 }
 for(const type of ["block","carbonBuy"]){
  const b=data(type),old=row(),before=current();
  const responses=await Promise.all([request(b),request(b)]);
  for(const p of responses)ok(p.json,p.status);
  assert.equal(row().rev,old.rev+1,"Un seul commit pour deux sockets simultanés");
  console.log(JSON.stringify({test:type,simultanes:responses.length,commits:row().rev-old.rev,...checkDelta(before,current(),type)}));
 }
 const incompatible=data("carbonBuy");incompatible.action.scope=randomUUID();
 await collision(incompatible);
 console.log("PASS Worker Actions/CO₂ : réponses perdues, rejeux et collisions, deux sockets concurrentes, caisse/titres/quotas exacts.");
}finally{await end();sqlite.close();}
