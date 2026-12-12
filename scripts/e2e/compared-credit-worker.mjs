import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {createHash,createHmac,randomUUID} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";

const workerURL=process.env.VOLT_WORKER?pathToFileURL(process.env.VOLT_WORKER):new URL("../../dist/server/index.js",import.meta.url);
const {default:worker}=await import(workerURL);
const sqlite=new DatabaseSync(":memory:");
sqlite.exec(readFileSync(new URL("../../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const s=sqlite.prepare(sql);return {
 first:async()=>s.get(...args)??null,run:async()=>s.run(...args),all:async()=>({results:s.all(...args)})};}};},
 async batch(q){sqlite.exec("BEGIN");try{const r=[];for(const f of q)r.push(await f.run());sqlite.exec("COMMIT");return r;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const origin="https://credit-fixture.invalid",env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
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
const hq=await call({op:"hq",hub:"aix",view:"ops",level:"easy",business:"producer",guide:false,worldSeed:"AIX-2021"},cookie);
assert.equal(hq.status,200);assert.equal((await hq.json()).game.hq,"aix");
const row=()=>sqlite.prepare("SELECT game,rev,speed FROM mw_player WHERE id=1").get();
const current=()=>JSON.parse(row().game);
const update=(s)=>sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));
const get=async(body={})=>{const r=await call({op:"read",view:"ops",...body},cookie);return {status:r.status,j:await r.json()};};
const run=async body=>{const {status,j}=await get(body);assert.equal(status,200,JSON.stringify(j));assert.equal(j.ok,true);return j;};
const close=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,JSON.stringify({actual:a,expected:b}));
const state=current();
state.cash=60000;state.rep=78;state.t=1728;state.clockPolicy="notify";state.owned=[0,1,3];state.linked=[0];state.history=Array.from({length:12},(_,i)=>({t:state.t-12*(12-i),m:3}));
update(state);
const bank=async body=>run({view:"market",...body});
const before=row(), initial=(await bank()).ui.multiCredit;
const quotes=initial.offers.filter(o=>o.amount===500&&o.ok);
assert(quotes.length>=3);
assert(initial.establishments.find(b=>b.id===quotes[0].id).mobilisable>=500);
assert.deepEqual(row(),before);
const quote=quotes[0],requestRef=randomUUID();
const action={type:"externalCreditSign",k:quote.id,amount:quote.amount,quote:quote.quote,requestRef};
assert.equal((await get({view:"market",op:"action",action:{...action,requestRef:undefined}})).status,400);
const response=await call({view:"market",op:"action",action},cookie);
// The server has already committed, but the browser never receives the HTTP body.
assert.equal(response.status,200);await response.body.cancel();
const after=row(),accepted=current();
assert.equal(accepted.termLoans.length,1);
const loan=accepted.termLoans[0];
assert.equal(loan.amount,quote.amount);assert.equal(loan.payment,quote.payment);
assert.equal(accepted.debt-state.debt,quote.amount);
close(accepted.cash-state.cash,quote.amount-quote.fee);
const recovered=await call({id:requestRef,scope:state.marketOrderEpoch??"legacy"},cookie,"/api/market-order/status");
assert.equal(recovered.status,200);
const receipt=(await recovered.json()).marketReceipt;
assert.equal(receipt.status,"completed");assert.equal(receipt.credit.loanId,loan.id);
assert.equal(receipt.credit.principalCents,quote.amount*100000);assert.equal(receipt.credit.feeCents,quote.fee*100000);
assert.equal(receipt.credit.paymentCents,Math.round(quote.payment*100000));
assert.deepEqual((await bank({op:"action",action})).marketReceipt,receipt);
assert.deepEqual(row(),after,"Relancer n'écrit pas une deuxième ligne, aucun changement de révision");
assert.equal((await get({view:"market",op:"action",action:{...action,amount:2000}})).status,409);
const different=(await bank({op:"action",action:{...action,requestRef:randomUUID()}})).marketReceipt;
assert.equal(different.status,"refused");assert.equal(current().termLoans.length,1);
const movements=accepted.bankLedger.rows.filter(r=>r.ref===requestRef);
assert.deepEqual(movements.map(r=>r.amount),[-quote.fee,quote.amount]);
assert.equal(sqlite.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
const fresh=current();fresh.termLoans[0].due=fresh.t+12;
fresh.upstream={next:72,sites:[{id:71,formation:"gas",z:1,readyAt:fresh.t+24,on:false,raw:0,product:0,repairUntil:0,totals:{extract:0,treated:0,produced:0,loss:0,shipped:0,costCents:0,incidentCents:0}}]};
fresh.competition={seq:91,offers:[{id:90,kind:"partnership",i:0,z:1,rivalName:fresh.rivals[0].name,site:"fos",place:"Golfe de Fos",amountCents:42000000,payoutCents:45360000,expires:fresh.t+48}],positions:{},journal:[],pacts:[],cooldown:{}};
if(fresh.plants.length>0)fresh.plants[0].nextInspectionAt=fresh.t+30;
update(fresh);
const agenda=await run({view:"agenda"});
assert(agenda.ui.agenda.some(x=>x.target.kind==="loan"&&x.target.id===loan.id));
assert(agenda.ui.agenda.some(x=>x.target.kind==="upstream"&&x.target.id===71));
assert(agenda.ui.agenda.some(x=>x.target.kind==="competition-offer"&&x.target.id===90));
const initialVitals=agenda.game.vitals;
assert.equal(initialVitals.cashEUR,fresh.cash*1000);
assert.equal(initialVitals.demandPowerMW,agenda.game.demand);
assert.equal(initialVitals.spotEURPerMWh,agenda.game.price);
assert.equal(initialVitals.nextEvent.tick,fresh.t+12);
assert.deepEqual(initialVitals,(await bank()).game.vitals);
if(process.env.VD_POLISH_FIXTURE){
 const gameJson=JSON.stringify(fresh);
 writeFileSync(process.env.VD_POLISH_FIXTURE,JSON.stringify({format:"volt-campaign-copy/v2",gameJson,bytes:Buffer.byteLength(gameJson),sha256:createHash("sha256").update(gameJson).digest("hex")}));
}
await run({op:"speed",speed:4});
now+=4*1250;
const next=await run({view:"agenda"});
assert.equal(next.game.t,fresh.t+4);
assert.notEqual(next.game.vitals.cashEUR, initialVitals.cashEUR);
assert.equal(next.game.vitals.spotEURPerMWh,next.game.price);
console.log(JSON.stringify({ruban:{ticks:next.game.t-fresh.t,before:initialVitals,after:next.game.vitals},agendaTargets:["loan:"+loan.id,"upstream:71","competition-offer:90"]}));

console.log(JSON.stringify({quotes:quotes.length,bank:quote.name,initialCashEUR:state.cash*1000,afterCashEUR:accepted.cash*1000,loanId:loan.id,
 annualRatePercent:quote.rate*100,termMonths:quote.term,paymentEUR:quote.payment*1000,principalEUR:quote.amount*1000,feeEUR:quote.fee*1000,
 cashMovementsEUR:movements.map(m=>m.amount*1000),receiptAfterCut:true,sameRevisionOnReplay:true,sqlite:"ok"}));
