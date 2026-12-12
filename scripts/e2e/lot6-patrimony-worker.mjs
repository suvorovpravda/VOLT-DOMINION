import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {createHmac} from "node:crypto";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";

const workerURL=process.env.VOLT_WORKER?pathToFileURL(process.env.VOLT_WORKER):new URL("../../dist/server/index.js",import.meta.url);
const {default:worker}=await import(workerURL);
const sqlite=new DatabaseSync(":memory:");
sqlite.exec(readFileSync(new URL("../../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const s=sqlite.prepare(sql);return {
 first:async()=>s.get(...args)??null,run:async()=>s.run(...args),all:async()=>({results:s.all(...args)})};}};},
 async batch(q){sqlite.exec("BEGIN");try{const r=[];for(const f of q)r.push(await f.run());sqlite.exec("COMMIT");return r;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const origin="https://patrimony-fixture.invalid",env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
let now=1796800000000;Date.now=()=>now;
const nonce=Buffer.alloc(8);nonce.writeBigUInt64BE(BigInt(Math.floor(now/30000)));
const otp=createHmac("sha1","12345678901234567890").update(nonce).digest();
const code=String((otp.readUInt32BE(otp.at(-1)&15)&0x7fffffff)%1000000).padStart(6,"0");
const call=(body,cookie,path="/api/play")=>worker.fetch(new Request(origin+path,{
 method:"POST",headers:{Origin:origin,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)
}),env);
const setup=await call({pin:"Quartz!9Roche&27",seed:"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",code},null,"/api/setup");
assert.equal(setup.status,200);
const cookie=setup.headers.get("set-cookie").split(";")[0];
const hq=await call({op:"hq",hub:"aix",view:"market",level:"easy",business:"producer",guide:false,worldSeed:"AIX-2021"},cookie);
assert.equal(hq.status,200);assert.equal((await hq.json()).game.hq,"aix");
const row=()=>sqlite.prepare("SELECT game,rev,speed FROM mw_player WHERE id=1").get();
const current=()=>JSON.parse(row().game);
const update=s=>sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));
const run=async(body={})=>{const r=await call({op:"read",view:"market",...body},cookie);assert.equal(r.status,200,await r.clone().text());return r.json();};
const s=current();
Object.assign(s,{cash:1000,debt:700,termLoans:[{id:71,balance:500,amount:500,term:12,rate:.06,payment:45,due:s.t+12,paid:0}]});
update(s);
const before=row();
const result=await run();
assert.equal(result.ui.patrimony.unit,"EUR");
const {assets,liabilities,ratios}=result.ui.patrimony;
assert.equal(assets.cash,1000000);
assert.equal(liabilities.bankLoans,500000);
assert.equal(liabilities.drawnCredit,200000);
assert.equal(ratios.netAssets,Math.round((assets.total-liabilities.total)*100)/100);
assert.equal(ratios.interestCoverage,null);
assert.deepEqual(row(),before,"lecture Banque sans débit ni révision");
assert.ok((await run({view:"projects"})).ui.patrimony==null,"projection limitée à la vue Banque/Marchés");
console.log(JSON.stringify({scope:"authenticated market/SQLite, paused, read-only",cash:assets.cash,bankLoans:liabilities.bankLoans,drawnCredit:liabilities.drawnCredit,netAssets:ratios.netAssets}));
