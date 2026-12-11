// Recette d'un redémarrage de processus, sur une base SQLite temporaire.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHmac} from "node:crypto";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {DatabaseSync} from "node:sqlite";

const script=fileURLToPath(import.meta.url);
const [stage,dbPath,prior]=process.argv.slice(2);
const origin="https://test.invalid";
const startTime=1796800000000;
if (!stage) {
 const dir=mkdtempSync(join(tmpdir(),"vd-cold-restart-"));
 try {
  const file=join(dir,"fixture.sqlite");
  const invoke=(step,previous)=>JSON.parse(execFileSync(process.execPath,[script,step,file,...(previous?[JSON.stringify(previous)]:[])],{encoding:"utf8"}));
  const first=invoke("create"), second=invoke("reload",first);
  assert.notEqual(first.pid,second.pid,"la reprise doit utiliser un nouveau processus");
  const third=invoke("check",second);
  assert.notEqual(second.pid,third.pid);
  const running=invoke("start-clock",second), resumed=invoke("resume-clock",running);
  assert.notEqual(running.pid,resumed.pid);
  console.log("PASS : cinq processus séparés, session et pause conservées, emprunt et remboursement uniques, relevé rapproché, reprise unique de l’horloge active.");
 } finally { rmSync(dir,{recursive:true,force:true}); }
} else {
 const {default:worker}=await import("../dist/server/index.js");
 const db=new DatabaseSync(dbPath);
 const DB={prepare(sql){return {bind(...args){const st=db.prepare(sql);return {first:async()=>st.get(...args)??null,
  run:async()=>st.run(...args),all:async()=>({results:st.all(...args)})}}}},async batch(fns){
  db.exec("BEGIN");try{const rows=[];for(const f of fns)rows.push(await f.run());db.exec("COMMIT");return rows;}
  catch(error){db.exec("ROLLBACK");throw error;}
 }};
 const env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
 const now=startTime+(stage==="create"?0:stage==="reload"?15:stage==="check"?30:45)*60000+(stage==="resume-clock"?2000:0);
 Date.now=()=>now;
 const old=prior?JSON.parse(prior):null;
 let cookie=old?.cookie;
 const call=async(path,data)=>{
  const headers={"Content-Type":"application/json",Origin:origin};
  if(cookie)headers.Cookie=cookie;
  const r=await worker.fetch(new Request(origin+path,{method:"POST",headers,body:JSON.stringify(data)}),env);
  const j=await r.json();
  assert.equal(r.status,200,j.error??j.msg);
  assert.ok(j.ok&&!j.rejected,j.error??j.msg);
  return {j,headers:r.headers};
 };
 const play=async payload=>(await call("/api/play",{view:"market",...payload})).j;
 const read=async()=>play({op:"read"});
 const value=x=>({cash:x.game.cash,debt:x.ui.debt,t:x.game.t,speed:x.game.speed,checkpoint:x.game.checkpointAt,
  rows:x.ui.bankStatement.rows.map(({id,amount,balance,label})=>({id,amount,balance,label}))});
 try {
  if(stage==="create"){
   db.exec(readFileSync(new URL("../drizzle/0000_player.sql",import.meta.url),"utf8"));
   const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(Math.floor(now/30000)));
   const digest=createHmac("sha1","12345678901234567890").update(b).digest();
   const code=String((digest.readUInt32BE(digest[19]&15)&0x7fffffff)%1000000).padStart(6,"0");
   const {headers}=await call("/api/setup",{pin:"Quartz!9Roche&27",code,seed:"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"});
   cookie=headers.get("set-cookie").split(";")[0];
   const base=await play({op:"hq",hub:"aix",level:"easy",business:"producer",guide:false});
   const after=await play({op:"action",action:{type:"loan",amount:500}});
   assert.equal(after.game.cash,base.game.cash+500);
   assert.equal(after.ui.debt,base.ui.debt+500);
   const saved=await play({op:"checkpoint"});
   assert.equal(saved.game.checkpointAt,now);
   assert.equal(saved.ui.bankStatement.rows.reduce((v,r)=>v+r.amount,saved.ui.bankStatement.opening),saved.game.cash);
   console.log(JSON.stringify({pid:process.pid,cookie,state:value(saved)}));
  } else {
   const readback=await read();
   if(stage==="resume-clock"){
    assert.equal(readback.game.speed,16);
    assert.equal(readback.game.t,old.state.t+6);
    assert.equal((await read()).game.t,readback.game.t,"aucune seconde avance au même instant");
    assert.equal(readback.ui.debt,old.state.debt);
    console.log(JSON.stringify({pid:process.pid}));

   }else assert.deepEqual(value(readback),old.state,"pas de pas d'horloge ni de mouvement ajouté pendant la pause");
   if(stage==="start-clock"){
    const running=await play({op:"speed",speed:16});
    assert.equal(running.game.t,readback.game.t);
    console.log(JSON.stringify({pid:process.pid,cookie,state:value(running)}));
   }else if(stage==="reload"){
    const after=await play({op:"action",action:{type:"repay"}});
    assert.equal(after.game.cash,old.state.cash-10000);
    assert.equal(after.ui.debt,old.state.debt-10000);
    assert.equal(after.ui.bankStatement.rows.length,old.state.rows.length+1);
    console.log(JSON.stringify({pid:process.pid,cookie,state:value(after)}));
   } else if(stage==="check"){
    assert.equal(readback.ui.bankStatement.rows.reduce((v,r)=>v+r.amount,readback.ui.bankStatement.opening),readback.game.cash);
    console.log(JSON.stringify({pid:process.pid}));
   }
  }
 } finally{db.close();}
}
