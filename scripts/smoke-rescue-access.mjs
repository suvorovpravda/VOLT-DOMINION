import assert from "node:assert/strict";
import vm from "node:vm";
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
// Reconstructed crisis with the balance visible in the player's report, not their live save.
mutate(s=>{s.t=120000;s.cash=-10100;s.debt=6360;s.supplyHome=true;});
const initial=state(),available=(await play({op:"read",view:"market"})).j.ui.restructuring;
assert.equal(available.request.allowed,true,"Une société bloquée peut demander une procédure volontaire.");
assert.ok(available.offers.some(q=>q.kind==="public"));
assert.ok(available.offers.some(q=>q.kind==="equity"));
const display=(await play({op:"read",view:"market"})).j;
const asset=await call("/assets/client.js");
const ctx=vm.createContext({document:{addEventListener(){},getElementById(){return {addEventListener(){}}}},window:{addEventListener(){}},location:{hash:"#poste-market/rescue"},Intl,URL,Set,setInterval(){},setTimeout(){},clearTimeout(){}});
vm.runInContext(asset.text.replace("void boot();","").replace("mountSpotifyPanel();","")+"\nthis.bankQA={bankPortal,bankPortalSelect,pcReadLocation};",ctx);
assert.equal(ctx.bankQA.pcReadLocation().part,"rescue");
for(const tab of ["statement","credit","providers"]){
 assert.ok(ctx.bankQA.bankPortalSelect(tab));
 const html=ctx.bankQA.bankPortal(display.game,display.ui);
 assert.match(html,/Ouvrir le redressement et les offres/);
 assert.match(html,/data-k="rescue"/);
}
assert.ok(ctx.bankQA.bankPortalSelect("rescue"));
const visible=ctx.bankQA.bankPortal(display.game,display.ui);
assert.match(visible,/Investisseur privé · fonds propres/);
assert.match(visible,/Demander une procédure de redressement/);

const outcomes=await Promise.all([act({type:"rescueRequest"}),act({type:"rescueRequest"})]);
assert.equal(outcomes.filter(x=>x.j?.ok&&!x.j.rejected).length,1);
assert.equal(state().cash,initial.cash);
assert.equal(state().debt,initial.debt);
assert.deepEqual(state().plants,initial.plants);
assert.equal(state().insolvency.phase,"hearing");
const hearing=(await play({op:"read",view:"market"})).j.ui.restructuring;
assert.equal(hearing.takeovers.length,3);
assert.equal((await play({op:"speed",speed:16})).status,409);
assert.equal((await act({type:"rescueWithdraw"})).j.rejected,false);
assert.equal(state().cash,initial.cash);
assert.equal(state().debt,initial.debt);
assert.equal((await play({op:"read",view:"market"})).j.ui.restructuring.request.allowed,true);
assert.equal((await act({type:"rescueWithdraw"})).j.rejected,true);
mutate(s=>{s.cash=50;});
assert.equal((await act({type:"rescueRequest"})).j.rejected,true);
console.log("PASS rétablissement de l’accès : demande volontaire, trois options, aucun mouvement et retrait sans frais.");
