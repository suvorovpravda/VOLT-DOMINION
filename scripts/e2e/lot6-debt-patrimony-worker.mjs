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
const origin="https://debt-patrimony-fixture.invalid",env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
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
const hq=await call({op:"hq",hub:"aix",view:"projects",level:"easy",business:"producer",guide:false,worldSeed:"AIX-2021"},cookie);
assert.equal(hq.status,200);assert.equal((await hq.json()).game.hq,"aix");
const row=()=>sqlite.prepare("SELECT game,rev,speed FROM mw_player WHERE id=1").get();
const current=()=>JSON.parse(row().game);
const update=s=>sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));
const cents=n=>Math.round(n*100000),eurCents=n=>Math.round(n*100);
const need=(a,b,msg)=>assert.equal(a,b,msg);
const send=async(body={},path="/api/play")=>call({op:"read",view:"market",...body},cookie,path);
const run=async(body,path)=>{const r=await send(body,path),j=await r.json();need(r.status,200,JSON.stringify(j));return j;};
const s=current(), id=91;
s.t=25920;s.cash=2900;s.debt=4500;s.rep=88;s.marketOn=false;s.rule="rivals";s.owned=[0,1];s.linked=[0,1];
s.gridRoutes={1:{voltage:"hvdc",capacityMW:150,lossRate:.01243,distanceKm:23.89,at:576,cost:92918}};
s.plants=[{id:140,k:"nuclear",z:0,readyAt:360,wireAt:420,on:true,wear:0,repairUntil:0},
 {id:141,k:"solar",z:1,readyAt:360,wireAt:420,on:true,wear:0,repairUntil:0}];
s.fuels.gas=400;s.fuels.oil=300;s.fuels.h2=100;
const rate=.115,term=36,payment=1200*(rate/12)/(1-(1+rate/12)**-term);
s.termLoans=[{id,amount:1200,balance:1200,term,rate,payment,due:s.t+576,paid:0,lateSince:null,interestPaid:0,lender:"meridienne",lenderName:"Caisse méridienne"}];
s.termSeq=id+1;
s.bankLedger={start:s.t,opening:s.cash,clipped:false,rows:[]};
s.history=Array.from({length:36},(_,i)=>({t:s.t-432+i*12,m:1.1}));
update(s);
const loan=(v)=>v.termLoans.find(x=>x.id===id);
const agenda=async()=> (await run({view:"agenda"})).ui.agenda.find(x=>x.target.kind==="loan"&&x.target.id===id);
const inspect=async()=> (await run()).ui;
const summary=async()=> (await inspect()).patrimony;
const getQuote=async input=>{const before=row(),ans=await run({op:"debtQuote",quote:{id,...input}});assert.deepEqual(row(),before,"le devis n'altère ni le jeu ni sa révision");return ans.ui.debtQuote;};
const confirm=async (input,q,drop)=>{
 const command={type:"debtConfirm",id,...input,quote:q.token,requestRef:randomUUID()},cash=current().cash;
 const r=await send({op:"action",action:command});need(r.status,200);
 if(drop)await r.body.cancel();else assert((await r.json()).debtReceipt);
 const paid=row();
 const found=(await run({id:command.requestRef},"/api/debt/status")).debtReceipt;assert(found,JSON.stringify(found));
 const replay=(await run({op:"action",action:command})).debtReceipt;
 assert.deepEqual(replay,found);assert.deepEqual(row(),paid,"un rejeu ne débite pas une seconde fois");
 need(cents(cash)-cents(current().cash),q.totalCents,"grand livre et caisse au centime");
 const flows=current().bankLedger.rows.filter(x=>x.ref===command.requestRef);
 need(flows.reduce((a,x)=>a+cents(x.amount),0),-q.totalCents,"toutes les écritures référencées se réconcilient");
 return found;
};
const before=(await inspect());assert(before.patrimony);
const due0=await agenda();assert(due0);
let refinance;
for(const bank of ["sillon","boreal","neon","meridienne"]){
 const q=await getQuote({kind:"refinance",bank});if(q?.ok&&q.netGainCents>0){refinance=q;break;}
}
assert(refinance?.ok&&refinance.netGainCents>0,"une offre concurrente admissible doit pouvoir être comparée sans débit");
const partialInput={kind:"prepay",principalCents:30_000_000};
const partial=await getQuote(partialInput);
assert(partial.ok&&partial.iraCents>=0&&partial.interestSavedCents>0);
need(partial.principalCents,30_000_000);need(partial.balanceCents,90_000_000);
const receipt1=await confirm(partialInput,partial,true);
need(cents(loan(current()).balance),partial.balanceCents);need(cents(current().debt),420_000_000);
const due1=await agenda();assert(due1&&due1.at===due0.at&&due1.amount<due0.amount);
need(cents(due1.amount),partial.paymentCents);
const afterPartial=await inspect();
need(afterPartial.credit.limits.bank-before.credit.limits.bank,300,"le plafond de cet établissement récupère le capital remboursé");
assert(afterPartial.credit.limits.group>before.credit.limits.group);
const noDebit=row();
const obsolete=await send({op:"action",action:{type:"debtConfirm",id,...partialInput,quote:partial.token,requestRef:randomUUID()}});
const refused=await obsolete.json();
assert(obsolete.status===409||refused.rejected===true,JSON.stringify(refused));
assert.deepEqual(row(),noDebit,"un nouveau clic avec un ancien devis ne doit rien débiter");
const all={kind:"prepay",principalCents:null},full=await getQuote(all);
assert(full.ok);need(full.principalCents,90_000_000);need(full.balanceCents,0);
const receipt2=await confirm(all,full,true);need(cents(loan(current())?.balance??0),0);need(cents(current().debt),330_000_000);
need(await agenda(),undefined);
const final=await summary();assert(final);
need(eurCents(before.patrimony.assets.cash)-eurCents(final.assets.cash),partial.totalCents+full.totalCents);
need(eurCents(before.patrimony.liabilities.bankLoans)-eurCents(final.liabilities.bankLoans),120_000_000);
need(eurCents(before.patrimony.liabilities.drawnCredit),eurCents(final.liabilities.drawnCredit));
need(eurCents(before.patrimony.ratios.netAssets)-eurCents(final.ratios.netAssets),partial.totalCents+full.totalCents-120_000_000);
// Separate synthetic branch of the same fixture to prove a real loan swap.
update(structuredClone(s));
const newQuote=await getQuote({kind:"refinance",bank:refinance.bank});
assert(newQuote.ok&&newQuote.canConfirm);
const swap=await confirm({kind:"refinance",bank:refinance.bank},newQuote,true);
assert(swap.newLoanId>id);
const replacement=current().termLoans.find(x=>x.id===swap.newLoanId);
need(cents(replacement.balance),120_000_000);need(cents(current().debt),450_000_000);
need(replacement.refinanceFrom.loanId,id);assert(replacement.refinanceFrom.bank);
need(await agenda(),undefined);
assert((await run({view:"agenda"})).ui.agenda.some(x=>x.target.kind==="loan"&&x.target.id===swap.newLoanId));
need(sqlite.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
console.log(JSON.stringify({partial:receipt1,full:receipt2,refinance,swap,cashEUR:{before:before.patrimony.assets.cash,after:final.assets.cash},
 equityEUR:{before:before.patrimony.ratios.netAssets,after:final.ratios.netAssets},agendaEUR:{before:due0.amount*1000,partial:due1.amount*1000,after:0},
 headroomKEUR:{before:before.credit.limits.bank,partial:afterPartial.credit.limits.bank},httpCommitBeforeCut:true,sqlite:"ok"}));
sqlite.close();
