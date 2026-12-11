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
const dir=restarting?null:mkdtempSync(join(tmpdir(),"vd-crypto-collateral-"));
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
const play=x=>call("/api/play",{view:"market",...x},token);
const loaded=await play({op:"hq",hub:"aix",level:"easy",business:"producer"});
assert.equal(loaded.status,200,loaded.text);
const row=()=>sqlite.prepare("SELECT game,rev FROM mw_player WHERE id=1").get();
const mutate=f=>{const s=JSON.parse(row().game);f(s);sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));};
const act=a=>play({op:"action",action:a});



const state=()=>JSON.parse(row().game);
mutate(s=>{s.mining.sideWallet={BTC:12};s.mining.bankCustody={BTC:4};});
const get=async()=> (await play({op:"read"})).j.ui.cryptoCollateral;
const issue=async(amount)=> (await play({op:"cryptoCollateralQuote",quote:{k:"ORV",amount}})).j.ui.cryptoCollateralQuote;
const sign=q=>act({type:"cryptoCollateralSign",k:"ORV",amount:q.amount,quote:q.token});
const cash=state().cash, first=await issue(500);assert.ok(first.ok);
assert.equal((await sign(first)).j.rejected,false);
const q=await issue(3);assert.ok(q.ok);
const responses=await Promise.all([sign(q),sign(q)]);
assert.equal(responses.filter(x=>x.j?.ok&&!x.j.rejected).length,1);
let desk=await get();assert.equal(desk.activeLoans.length,2);
assert.ok(Math.abs(state().cash-cash-503)<1e-8);
assert.equal(desk.available,1497);
const held=state().mining.sideWallet.BTC;
const separate=desk.activeLoans.find(l=>l.balance===3);
assert.equal((await act({type:"cryptoCollateralRepay",id:separate.id,max:separate.payoff})).j.rejected,false);
desk=await get();assert.equal(desk.activeLoans.length,1);assert.equal(desk.activeLoans[0].balance,500);
assert.equal(state().mining.sideWallet.BTC,held);
assert.equal((await sign(q)).j.rejected,true);
assert.equal((await get()).available,1500);
const last=await issue(1);assert.ok(last.ok);
const financial=(await play({op:"read"})).j.game;
mutate(s=>{s.t=7*288;s.companyValueTape=[{at:0,value:financial.worth*1.3}];});
const risk=await get();
assert.equal(risk.issuer.signal,"baisse");
assert.equal(risk.activeLoans[0].balance,500);
const cashAtDecline=state().cash;
const refusal=await sign(last);
assert.equal(refusal.j.rejected,true);assert.match(refusal.j.msg,/baissé/);assert.equal(state().cash,cashAtDecline);
const stocks=await play({op:"read",view:"rivals"});
assert.equal(stocks.j.ui.issuer.signal,"baisse");assert.ok(stocks.j.ui.rivals.length>0);
console.log("PASS Worker/SQLite : nouveau prêt sur solde libre, une seule signature concurrente, remboursement du contrat choisi et ancien devis définitivement consommé.");
