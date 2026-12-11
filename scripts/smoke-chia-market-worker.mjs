import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {createHmac} from "node:crypto";
import worker from "../dist/server/index.js";
const restarting=false;
const dir=restarting?null:mkdtempSync(join(tmpdir(),"vd-chia-demand-"));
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
const farm=id=>({id,site:0,key:"sixteen",plots:0,progress:0,energyKWh:0,pendingKWh:0,pendingXCH:0,xch:0,mined:0,receiptsEUR:0,electricityEUR:0,costEUR:1320,paused:false,autoSell:true});
mutate(s=>{s.t=7*288;s.mining.chia=farm(1);s.mining.chiaAdditional=[farm(2),farm(3)];});
const market=async()=>(await play({op:"read"})).j.ui.workshop.chia;
const baseMarket=await market(), head=baseMarket.clientMarkets.find(x=>x.z===0);
mutate(s=>{
 const a=s.mining.chia;a.lastPlotJobCycle=Math.floor(s.t/(7*288));
 a.plotJob={plots:head.demand-12,payEUR:240,done:0,progress:0,due:s.t+48*12,status:"active",paid:false};
});
const after=await market();
assert.equal(after.clientMarkets.find(x=>x.z===0).remaining,12);
const qa=after.farms[1].clientOffer,qb=after.farms[2].clientOffer;
assert.equal(qa.plots,12);assert.equal(qb.plots,12);
const old=state(),request=q=>act({type:"chiaPlotService",id:q.id,quote:q.token});
const r=await Promise.all([request(qa),request(qb)]);
assert.equal(r.filter(x=>x.j?.ok&&!x.j.rejected).length,1);
assert.equal((await market()).clientMarkets.find(x=>x.z===0).remaining,0);
assert.equal(state().cash,old.cash);
assert.deepEqual(state().mining.chia.plotJob,old.mining.chia.plotJob);
const b=row();
for(const q of [qa,qb])assert.equal((await request(q)).j.rejected,true);
assert.deepEqual(row(),b);
console.log("PASS : deux confirmations concurrentes sur les 12 derniers plots, une seule acceptée ; aucun débit, ancien contrat intact et rejeux sans mutation.");
