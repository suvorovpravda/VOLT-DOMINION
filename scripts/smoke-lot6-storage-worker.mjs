import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {createHmac} from "node:crypto";
import worker from "../dist/server/index.js";

const sqlite=new DatabaseSync(":memory:");
sqlite.exec(readFileSync(new URL("../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const st=sqlite.prepare(sql);return {first:async()=>st.get(...args)??null,run:async()=>st.run(...args),all:async()=>({results:st.all(...args)})};}};},
 async batch(fns){sqlite.exec("BEGIN");try{const r=[];for(const x of fns)r.push(await x.run());sqlite.exec("COMMIT");return r;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
const ms=1796800000000;Date.now=()=>ms;
const origin="https://test.invalid";
let cookie;
async function call(path,body){
 const headers={"Content-Type":"application/json",Origin:origin,...(cookie?{Cookie:cookie}:{})};
 const r=await worker.fetch(new Request(origin+path,{method:"POST",headers,body:JSON.stringify(body)}),env);
 return {status:r.status,j:await r.json(),headers:r.headers};
}
const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(Math.floor(ms/30000)));
const h=createHmac("sha1","12345678901234567890").update(b).digest();
const code=String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,"0");
const setup=await call("/api/setup",{pin:"Quartz!9Roche&27",code,seed:"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"});
assert.equal(setup.status,200);cookie=setup.headers.get("Set-Cookie").split(";")[0];
const play=(x,view="plant")=>call("/api/play",{view,...x});
assert.equal((await play({op:"hq",hub:"aix",level:"easy",business:"producer"})).status,200);
const load=()=>JSON.parse(sqlite.prepare("SELECT game FROM mw_player WHERE id=1").get().game);
const initial=load(),p={id:991,k:"battery",model:"stationary_10h",z:0,on:false,readyAt:initial.t,wireAt:initial.t,wear:0,repairUntil:0};
initial.plants.push(p);
sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(initial));
const action=async(type,k)=>(await play({op:"action",action:{type,id:p.id,...(k===undefined?{}:{k})}})).j;
const invalid=await action("batteryPower","30");assert.notEqual(invalid.ok,true);
const on=await action("plantOnline");assert.equal(on.rejected,false,JSON.stringify(on.message));
assert.equal(load().plants.find(x=>x.id===p.id).on,true);
const repeat=await action("plantOnline");assert.equal(repeat.rejected,true);assert.equal(repeat.game.cash,on.game.cash);
const cap=await action("batteryPower","50");assert.equal(cap.rejected,false);
const read=(await play({op:"read"})).j;
assert.equal(read.game.cash,on.game.cash);
const storage=read.ui.batteries.find(b=>b.id===p.id);
assert.equal(storage.capacity,180);assert.equal(storage.maxMW,9);assert.equal(storage.nominalMW,18);assert.equal(storage.rte,.8);
const again=await action("batteryPower","50");assert.equal(again.rejected,true);
assert.equal(sqlite.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
console.log("PASS : Worker authentifié / SQLite isolée / mise en service et réglage idempotents / relevé 180 MWh et 9 MW nets de consigne.");
