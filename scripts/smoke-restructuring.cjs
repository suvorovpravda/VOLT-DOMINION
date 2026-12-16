const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const src=[...fs.readFileSync("scripts/build.py","utf8").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(m=>fs.readFileSync(m[1],"utf8")).join("\n");
const {G,R}=vm.runInNewContext(src+"\n;({G:GRID,R:VD_RESCUE})");
const day=288, positive={tick:14*day,overdue:0,cash:10000000,uncovered:0,operatingBuffer:100000,low7:5000000,confirmedFunding:0};
assert.equal(R.procedure({},positive).phase,undefined);
const stress={...positive,cash:-3000000,uncovered:3100000,low7:-3100000,overdue:100000};
const alert=R.procedure({},stress);assert.equal(alert.phase,"alert");
assert.equal(R.procedure(alert,{...stress,tick:alert.reviewAt-1}).phase,"alert");
const workout=R.procedure(alert,{...stress,tick:alert.reviewAt});assert.equal(workout.phase,"workout");
assert.equal(R.procedure(workout,{...positive,tick:workout.reviewAt}).phase,"normal");
assert.equal(R.procedure(workout,{...stress,overdue:0,tick:workout.reviewAt}).phase,"workout");
assert.equal(R.procedure(workout,{...stress,tick:workout.reviewAt,confirmedFunding:3200000}).phase,"workout");
const hearing=R.procedure(workout,{...stress,tick:workout.reviewAt});assert.equal(hearing.phase,"hearing");
for(const mode of ["public","equity"]){
 const s=G.fresh();s.t=day*3;s.cash=-3000;s.debt=10000;s.supplyHome=true;
 const before=JSON.stringify(s);const list=G.publicRestructuring(s).offers;
 assert.ok(list.some(x=>x.kind==="public")&&list.some(x=>x.kind==="equity"));
 const q=list.find(x=>x.kind===mode), [next,msg]=G.act(s,{type:"rescueAccept",quote:q.id});
 assert.notEqual(next,s,msg);assert.equal(JSON.stringify(s),before);
 assert.equal(next.cash,s.cash+q.amount/1000);
 assert.equal(next.debt,s.debt);
 assert.equal(next.bankLedger.rows.length,1);
 assert.equal(next.rescue.shareBps,q.shareBps);
 assert.equal(G.act(next,{type:"rescueAccept",quote:q.id})[0],next);
 if(mode==="public"){
  const [blocked,why]=G.act(next,{type:"opa",id:0});
  assert.equal(blocked,next);assert.match(why,/État refuse/);
 }
}
const oldSigned=G.fresh();oldSigned.t=18000;oldSigned.cash=-3200;oldSigned.debt=10200;
const privateQuote=G.publicRestructuring(oldSigned).offers.find(x=>x.kind==="equity");
const [privateGame]=G.act(oldSigned,{type:"rescueAccept",quote:privateQuote.id});
const displayed=G.publicRestructuring(privateGame).followup;
assert.equal(displayed.cashBeforeK,-3200);
assert.equal(displayed.cashAfterK,privateGame.cash);
assert.equal(displayed.debtChangeK,0);assert.equal(displayed.debtNowK,10200);
assert.equal(displayed.governance,"owner");
assert.equal(displayed.reviewAt,privateGame.t+7*day);
delete privateGame.rescue.cashBeforeK;delete privateGame.rescue.cashAfterK;
assert.equal(G.publicRestructuring(privateGame).followup.cashBeforeK,-3200);
privateGame.t=displayed.reviewAt-1;
G.tick(privateGame);
assert.equal(privateGame.rescue.followupReview.at,displayed.reviewAt);
G.tick(privateGame);
assert.equal(privateGame.log.filter(r=>r.msg.startsWith("Suivi du sauvetage à J+7")).length,1);
const options=R.offers({tick:day,cash:-300000,low30:-400000,active:false,operatingBuffer:100000,value:2000000,critical:true,daily:35000,lien:{id:15,value:1000000}});
assert.equal(options.length,3);assert.equal(options.find(q=>q.kind==="secured").shareBps,0);
const s=G.fresh();s.t=hearing.openedAt;s.cash=-3000;s.debt=10000;s.insolvency=hearing;s.safeFlag={tab:"market"};
const q=Array.from(G.publicRestructuring(s).takeovers);
assert.deepEqual(q.map(x=>x.shareBps),[3400,4900,6500]);
assert.deepEqual(q.map(x=>x.waivedEUR),[2500000,5000000,7000000]);
assert.ok(q[0].cashEUR<q[1].cashEUR&&q[1].cashEUR<q[2].cashEUR);
const [supervised]=G.act(s,{type:"rescueSupervise",id:hearing.openedAt,quote:q[1].key});
assert.equal(supervised.insolvency.phase,"supervision");
assert.equal(supervised.insolvency.stateShareBps,4900);
assert.equal(supervised.insolvency.founderBps,5100);
assert.equal(supervised.safeFlag,null);
assert.equal(supervised.debt,5000);assert.ok(supervised.cash>0);
assert.equal(supervised.bankLedger.rows.length,1);
assert.equal(G.act(supervised,{type:"rescueSupervise",id:hearing.openedAt,quote:q[1].key})[0],supervised);
const [blocked,why]=G.act(supervised,{type:"loan"});
assert.equal(blocked,supervised);assert.match(why,/L’État décide/);
assert.equal(R.procedure(supervised.insolvency,{...positive,tick:1000*day}).phase,"supervision");
const mixed=structuredClone(s);mixed.termLoans=[
 {id:1,balance:3000,amount:3000,term:12,paid:0,rate:.06,payment:300,due:s.t+288},
 {id:2,balance:2000,amount:2000,term:12,paid:0,rate:.06,payment:200,due:s.t+288,collateral:{key:"BTC",units:1,share:.45}},
];
const terms=G.publicRestructuring(mixed).takeovers.find(x=>x.mode==="tutelle");
assert.equal(terms.waivedEUR,4000000);assert.equal(terms.remainingEUR,6000000);
const [reduced]=G.act(mixed,{type:"rescueSupervise",id:hearing.openedAt,quote:terms.key});
assert.equal(reduced.debt,6000);assert.equal(reduced.termLoans[0].balance,1500);assert.equal(reduced.termLoans[1].balance,2000);
const previously=structuredClone(s);
previously.insolvency={...hearing,phase:"supervision",bridgeK:3000,bridgeLeftK:3000,bridgeInstK:500,bridgeDue:s.t+1};
previously.debt=13000;
const convert=G.publicRestructuring(previously).takeovers.find(x=>x.mode==="tutelle");
assert.equal(convert.waivedEUR,8000000);assert.equal(convert.cashEUR,0);
const [updated]=G.act(previously,{type:"rescueSupervise",id:hearing.openedAt,quote:convert.key});
assert.equal(updated.debt,5000);assert.equal(updated.cash,previously.cash);assert.equal(updated.insolvency.bridgeLeftK,undefined);
const [newGame]=G.act(s,{type:"rescueRestart",id:hearing.openedAt});
assert.equal(newGame.hq,null);
assert.equal(newGame.rescueArchives.length,1);
assert.equal(newGame.rescueArchives[0].game.cash,s.cash);
assert.equal(newGame.rescueArchives[0].game.plants.length,s.plants.length);
assert.equal(s.hq,"aix");
// No-match veto must never become a mystery cash debit.
const healthy=G.fresh();healthy.debt=100000;
assert.equal(G.act(healthy,{type:"rescueAccept",quote:"old"})[0],healthy);
console.log("PASS solvabilité, délai, redressement, apport unique et dilution, veto, tutelle et reprise, archive de l’ancienne campagne.");

// A regional merger can waive only legacy principal: not term loans or restricted rescue debt.
for(const legacy of [0,20]){
 let resolved=false;
 for(let at=301;at<320&&!resolved;at++){
  const merger=G.fresh();
  merger.t=at-1;merger.cash=500000;merger.rep=100;merger.rule="rivals";merger.linked=[0,1];
  merger.termLoans=[{id:1,balance:5000,amount:5000,term:180,paid:0,rate:.05,payment:41,due:at+288}];
  merger.insolvency={phase:"supervision",bridgeLeftK:3000,bridgeDue:at+288};
  merger.debt=8000+legacy;
  merger.deal={kind:"fusion",i:0,amount:0,at};
  const loans=JSON.stringify(merger.termLoans);
  G.tick(merger);
  if(!merger.rivals[0].acquired)continue;
  resolved=true;
  assert.equal(merger.debt,8000,"plancher : prêt à terme + dette de sauvetage");
  assert.equal(JSON.stringify(merger.termLoans),loans);
  assert.equal(merger.insolvency.bridgeLeftK,3000);
  assert.equal(merger.relaunch.until-merger.relaunch.since,25920);
 }
 assert.ok(resolved,"la fusion de contrôle doit réellement réussir");
}
console.log("PASS fusion : réduction limitée à la ligne historique, dette protégée intacte.");
