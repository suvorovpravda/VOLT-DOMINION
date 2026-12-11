import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {createHmac} from "node:crypto";
import worker from "../dist/server/index.js";
const restarting=process.argv[2]==="read-after-restart";
const dir=restarting?null:mkdtempSync(join(tmpdir(),"vd-gpu-receipts-"));
const database=restarting?process.argv[3]:join(dir,"sandbox.sqlite");
const sqlite=new DatabaseSync(database);
if(!restarting){sqlite.exec(readFileSync(new URL("../drizzle/0000_player.sql",import.meta.url),"utf8"));
 process.on("exit",()=>{sqlite.close();rmSync(dir,{recursive:true,force:true});});}
const DB={prepare(sql){return {bind(...args){const st=sqlite.prepare(sql);return {first:async()=>st.get(...args)??null,run:async()=>st.run(...args),all:async()=>({results:st.all(...args)})}}}},async batch(fns){sqlite.exec("BEGIN");try{const result=[];for(const x of fns)result.push(await x.run());sqlite.exec("COMMIT");return result;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
let ms=1796800000000;Date.now=()=>ms;
const origin="https://test.invalid";
const seed="GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", pin="Quartz!9Roche&27";
function otp(key="12345678901234567890"){const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(Math.floor(ms/30000)));const h=createHmac("sha1",key).update(b).digest();return String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,"0");}
async function call(path,body,cookie,src=origin){const headers={};if(body!==undefined){headers["Content-Type"]="application/json";headers.Origin=src;}if(cookie)headers.Cookie=cookie;const r=await worker.fetch(new Request(origin+path,{method:body===undefined?"GET":"POST",headers,body:body===undefined?undefined:JSON.stringify(body)}),env);const text=await r.text();return {status:r.status,text,j:r.headers.get("content-type").startsWith("application/json")?JSON.parse(text):null,headers:r.headers};}
if(restarting){
 const [cookie,id]=process.argv.slice(4);
 const before=sqlite.prepare("SELECT game,rev,clock_at,speed,lease_until FROM mw_player WHERE id=1").get();
 const seen=await call("/api/gpu/status",{id},cookie);
 assert.equal(seen.status,200,seen.text);
 assert.deepEqual(sqlite.prepare("SELECT game,rev,clock_at,speed,lease_until FROM mw_player WHERE id=1").get(),before);
 console.log(JSON.stringify({pid:process.pid,order:seen.j.order}));
 sqlite.close();process.exit(0);
}
const setup=await call("/api/setup",{pin,code:otp(),seed});
assert.equal(setup.status,200,setup.text);
const token=setup.headers.get("set-cookie").split(";")[0];
const play=x=>call("/api/play",{view:"mining",...x},token);
const loaded=await play({op:"hq",hub:"aix",level:"easy",business:"producer"});
assert.equal(loaded.status,200,loaded.text);
const row=()=>sqlite.prepare("SELECT game,rev FROM mw_player WHERE id=1").get();
const mutate=f=>{const s=JSON.parse(row().game);f(s);sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));};
const act=a=>play({op:"action",action:a});
const state=()=>JSON.parse(row().game);
mutate(s=>{s.t=9000;s.cash=-3200;s.debt=10200;s.supplyHome=true;});
const old=state().cash;
const market=(await play({view:"market",op:"read"})).j.ui.restructuring;
assert.ok(market?.offers?.some(q=>q.kind==="public"));
const chosen=market.offers.find(q=>q.kind==="public");
const answers=await Promise.all([1,2].map(()=>act({type:"rescueAccept",quote:chosen.id})));
assert.equal(answers.filter(x=>x.j?.ok&&!x.j.rejected).length,1,JSON.stringify(answers.map(x=>[x.status,x.j?.error,x.j?.msg])));
assert.equal(state().cash,old+chosen.amount/1000);
assert.equal(state().bankLedger.rows.filter(x=>x.label.startsWith("Apport public")).length,1);
mutate(s=>{
 delete s.rescue;s.cash=-10000;s.t=9100;s.insolvency={phase:"hearing",since:5000,openedAt:9100,uncovered:10900000,continuityEUR:150000};
 s.safeFlag={heading:"Audience",detail:"Choisir",tab:"market"};
});
assert.equal((await play({op:"speed",speed:16})).status,409);
assert.equal((await act({type:"rescueRestart",id:9101})).j.rejected,true);
const frozen=state();
const started=await act({type:"rescueRestart",id:9100});
assert.equal(started.status,200,started.text);
assert.equal(state().hq,null);
assert.equal(state().rescueArchives.length,1);
const oldCopy=await call("/api/campaign/archive",{id:1},token);
assert.equal(oldCopy.status,200,oldCopy.text);
const oldState=JSON.parse(oldCopy.j.gameJson);
assert.equal(oldState.cash,frozen.cash);assert.equal(oldState.debt,frozen.debt);assert.equal(oldState.plants.length,frozen.plants.length);
assert.equal(oldState.insolvency.phase,"hearing");
assert.equal((await call("/api/campaign/archive",{id:1})).status,401);
assert.equal((await act({type:"rescueRestart",id:9100})).status,409);
console.log("PASS Worker/SQLite : recapitalisation créditée une fois, horloge gelée, ancienne campagne récupérable uniquement en session.");
