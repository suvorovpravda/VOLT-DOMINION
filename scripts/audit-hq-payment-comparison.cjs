/* Comparatif moteur de choix immobilier. Aucun accès à une campagne hébergée. */
"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=[...fs.readFileSync("scripts/build.py","utf8").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(m=>fs.readFileSync(m[1],"utf8")).join("\n");
const G=vm.runInNewContext(source+"\nGRID");
const cp=x=>JSON.parse(JSON.stringify(x)), day=Math.round(24/G.STEP), k=x=>+x.toFixed(2);
const start=G.configure(G.campaign("normal","rivals"),"aix","medium","producer",{capital:"equity",guide:false});
const key="freehold",q=G.bankingView(start,true).propertyOptions.find(q=>q.id===key);
const solar=G.buildQuote(start,"solar",0);
const deposit=Math.min(1500,Math.round(.06*solar.cost));
const test=(world,act)=>{const [n,m]=G.act(world,act);return {n,m,ok:n!==world};};
function run(cash,mode,{invest=false,shock=false}={}){
 let startState=cp(start);startState.cash=cash;
 const booked=test(startState,{type:"hqContract",k:key,mode});a.ok(booked.ok,booked.m);
 let s=booked.n;
 const first=s.cash;
 const maxAtEntry=G.creditDecision(s).available;
 const project=test(s,{type:"build",z:0,k:"solar"});
 if(invest&&project.ok)s=project.n;
 let lowest=s.cash, paid=0;
 const checks=[];
 const record=()=>{
  const j=G.bankingView(s,true).bankStatement;
  const book=j.rows.slice().reverse();
  let balance=j.opening;
  for(const line of book){balance+=line.amount;a.ok(Math.abs(balance-line.balance)<1e-6,"écart de relevé");}
  a.ok(Math.abs(balance-s.cash)<1e-6);
  if(book.some(r=>r.label.includes("règlement du solde différé")))paid=1;
 };
 for(let i=0;i<=31*day;i++){
  if(i===15*day)s=G.enrich(cp(s));
  if(shock&&i===30*day-1){s.cash=-20;delete s.bankLedger;}
  if(i===30*day+1&&shock){a.ok(s.hqBill?.overdue,"le solde impayé reste au registre");a.ok(s.cash<0);}
  if(i===30*day+2&&shock){s.cash=q.deferred.total+100;delete s.bankLedger;}
  if(s.hqPending?.stage==="ready"){const move=test(s,{type:"hqMove"});a.ok(move.ok);s=move.n;}
  if(i%12===0)for(const x of G.publicInspections(s).restart.filter(x=>x.canStart)){const resumed=test(s,{type:"inspectionRestart",id:x.id});a.ok(resumed.ok);s=resumed.n;}
  if(i%day===0||i===30*day+3)record();
  if([0,30*day-1,30*day,31*day].includes(i))checks.push({day:k(i/day),cashK:k(s.cash),supplierK:s.hqBill?.total??0,lineK:G.creditDecision(s).available});
  lowest=Math.min(lowest,s.cash);
  if(i<31*day)G.tick(s);
 }
 if(!invest){a.ok(s.hqBill==null,"solde non réglé à J31");a.equal(paid,mode==="deferred"?1:0);}
 a.equal(s.hqPlace.key,key);
 return {cashAtSignatureK:k(first),creditAtSignatureK:maxAtEntry,projectPossible:project.ok,projectLaunched:invest&&project.ok,
  projectReason:project.m,lowK:k(lowest),endK:k(s.cash),checks};
}
const ample=q.fee+10000,tight=q.fee+Math.max(1,deposit-20);
const paid=run(ample,"now"),deferred=run(ample,"deferred");
a.ok(Math.abs(paid.endK-deferred.endK-q.deferred.fee)<.021,"le surcoût est le seul écart final à opérations identiques");
const tightPaid=run(tight,"now",{invest:true}),tightDeferred=run(tight,"deferred",{invest:true});
a.equal(tightPaid.projectPossible,false);a.equal(tightDeferred.projectLaunched,true);
const shock=run(ample,"deferred",{shock:true});a.equal(shock.checks.at(-1).supplierK,0);
console.log(JSON.stringify({hq:q.label,setupK:q.fee,downK:q.deferred.deposit,creditCostK:q.deferred.fee,dueK:q.deferred.total,solarDepositK:deposit,
 paid,deferred,tightPaid,tightDeferred,shock},null,2));
