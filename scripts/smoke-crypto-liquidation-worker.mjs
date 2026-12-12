import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {createHmac,randomUUID} from "node:crypto";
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
mutate(s=>{
 s.t=509*288;s.mining.sideWallet={BTC:.01};
 s.mining.chia={id:1,key:"one",site:0,xch:3,mined:3,pendingXCH:10,plots:3,progress:.5,receiptsEUR:0,pendingKWh:0,energyKWh:0,costEUR:118.8,paused:false,autoSell:false};
});
const asset=async k=>(await play({op:"read"})).j.ui.workshop.portfolio.assets.find(x=>x.id===k);
const xch=await asset("XCH"),orv=await asset("ORV");
assert.equal(xch.balance,3);assert.equal(xch.pending,10);assert.equal(orv.balance,.01);
let prev=state().cash;
const order={id:1,xchAtoms:300000000,limitPriceCents:0};
const quoted=await play({view:"xchmarket",op:"xchQuote",quote:order});
const quote=quoted.j.ui.xchQuote;
assert.ok(quote.ok);
const gross=Math.floor(quote.fills.reduce((n,f)=>n+f.xchAtoms*f.priceCents,0)/1e8);
const net=gross-Math.ceil(gross/100);
const req={type:"xchSell",...order,quote:quote.token,requestRef:randomUUID(),scope:quoted.j.game.marketOrderScope};
const ca=()=>play({view:"xchmarket",op:"action",action:req});
const c=await Promise.all([ca(),ca()]);
assert.deepEqual(c[0].j.marketReceipt,c[1].j.marketReceipt);
assert.equal(c[0].j.marketReceipt.status,"completed");
assert.equal(Math.round((state().cash-prev)*100000),net);
assert.equal(state().mining.chia.xch,0);assert.equal(state().mining.chia.pendingXCH,10);
prev=state().cash;
const oa=()=>act({type:"fleetSell",k:"ORV"});
const o=await Promise.all([oa(),oa()]);
assert.equal(o.filter(r=>r.j.ok&&!r.j.rejected).length,1);
assert.ok(Math.abs(state().cash-prev-.01*orv.price*.99/1000)<1e-9);
assert.equal(state().mining.sideWallet.BTC,0);
console.log("PASS Worker : XCH versés et ORV convertis, 10 XCH en attente intacts ; deux ventes simultanées n’encaissent qu’une fois.");
