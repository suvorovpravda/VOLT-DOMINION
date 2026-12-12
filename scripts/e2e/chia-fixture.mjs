// Loopback campaign for the socket-loss test. No network or production credentials.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {createHmac} from "node:crypto";
import worker from "../../dist/server/index.js";

const sqlite=new DatabaseSync(":memory:");
sqlite.exec(readFileSync(new URL("../../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const s=sqlite.prepare(sql);return {
 first:async()=>s.get(...args)??null,run:async()=>s.run(...args),all:async()=>({results:s.all(...args)})};}};},
 async batch(q){sqlite.exec("BEGIN");try{const r=[];for(const f of q)r.push(await f.run());sqlite.exec("COMMIT");return r;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)},origin="https://chia-fixture.invalid";
const data=Buffer.alloc(8);data.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
const h=createHmac("sha1","12345678901234567890").update(data).digest();
const code=String((h.readUInt32BE(h.at(-1)&15)&0x7fffffff)%1000000).padStart(6,"0");
const call=(path,body,cookie)=>worker.fetch(new Request(origin+path,{method:"POST",headers:{Origin:origin,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)}),env);
const setup=await call("/api/setup",{pin:"Quartz!9Roche&27",seed:"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",code});
assert.equal(setup.status,200);
const cookie=setup.headers.get("set-cookie").split(";")[0];
const initial=await call("/api/play",{op:"hq",view:"mining",hub:"aix",level:"realistic",business:"producer",worldSeed:"AIX-2021",guide:false},cookie);
assert.equal(initial.status,200);assert.equal((await initial.json()).game.hq,"aix");
let lose=process.env.QA_DROP_CHIA_RESPONSE==="1";
createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,origin).pathname;
  if(req.method!=="POST"||!["/api/play","/api/hardware/status"].includes(path)){res.writeHead(404);res.end();return;}
  const chunks=[];for await(const c of req)chunks.push(c);
  const body=JSON.parse(Buffer.concat(chunks));
  if(path==="/api/play"&&!["read","hardwareIssue","hardwareConfirm"].includes(body.op)){res.writeHead(403);res.end();return;}
  const r=await call(path,body,cookie);
  const text=await r.text();
  if(lose&&path==="/api/play"&&body.op==="hardwareConfirm"&&JSON.parse(text).order?.status==="completed"){
   lose=false;req.socket.destroy();return;
  }
  res.writeHead(r.status,{"Content-Type":"application/json"});res.end(text);
 }catch(e){console.error(e);res.writeHead(500);res.end();}
}).listen(Number(process.env.PORT??0),"127.0.0.1",function(){console.log("FIXTURE_PORT="+this.address().port);});
