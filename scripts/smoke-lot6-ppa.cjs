const a=require('node:assert/strict'), G=require('./load-grid-for-aid.cjs');
const eps=(x,y,t=1e-6)=>a.ok(Math.abs(x-y)<t,`${x} != ${y}`);
const make=()=>G.configure(G.campaign(),'aix','easy','producer');
let s=make();s.cash=500000;s.rule='solo';s.supplyHome=true;s.marketOn=false;
s.plants=[{id:800,k:'nuclear',z:0,on:true,readyAt:0,wireAt:0,repairUntil:0,wear:0}];
const terms={kind:'industrial',z:0,mw:4,rate:115,days:30};
a.equal(typeof G.ppaQuote,'function','devis et contrat PPA absents');
const before=JSON.stringify(s),q=G.ppaQuote(s,terms);
a.equal(JSON.stringify(s),before);a.ok(q.ok,q.reason);
a.ok(!G.ppaQuote(s,{...terms,z:3}).ok);
const sign={type:'ppaSign',...terms,quote:q.token,requestRef:'b1be8d8b-42ae-4b07-8f93-e8ca2849a200'};
let [next]=G.act(s,sign);a.notEqual(next,s);eps(next.cash,s.cash);s=next;
a.equal(G.act(s,sign)[0],s);
const limited={...s,linked:[0,1],gridRoutes:{1:{voltage:"standard",capacityMW:10}},
 ppaContracts:[{...s.ppaContracts[0],z:1}]};
a.equal(G.ppaQuote(limited,{...terms,z:1,kind:"datacenter",mw:7}).ok,false,"ne pas doubler la capacité promise");
a.equal(G.ppaQuote(limited,{...terms,z:1,kind:"datacenter",mw:6}).ok,true);
const id=G.ppaReceipt(s,sign.requestRef).contractId;
let p=G.preview(s),no=G.preview({...s,ppaContracts:[]});
a.equal(p.client.critical.served,no.client.critical.served);
a.equal(p.ppa.deliveredMW,4);a.ok(p.ppa.revenueCents>0);
const blind={...s,plants:[]}, cut=G.preview(blind);
a.equal(cut.ppa.deliveredMW,0);a.equal(cut.ppa.revenueCents,0);a.ok(cut.ppa.penaltyCents>0);
a.deepEqual(cut.client,G.preview({...blind,ppaContracts:[]}).client);
const spike={...s,dispatchPolicy:{spotCeil:0}},paused=G.preview(spike);
a.equal(paused.ppa.deliveredMW,0);a.equal(paused.ppa.rows[0].reason,'spot-ceiling');a.ok(paused.ppa.penaltyCents>0);
let delivered=0, paid=0, fine=0, delta=0;
const opening=s.cash;
for(let i=0;i<4096;i++){
 if(i===1024)s.plants[0].on=false;
 if(i===1536)s.plants[0].on=true;
 const b=G.preview(s), beforeCash=s.cash, row=s.bankLedger?.next??0;
 const activity=G.energyCashTrace(s,b);eps(activity.cash.delta,0);eps(activity.cash.fuelDelta,0);
 const dis=b.ppa.deliveredMW;
 a.ok(dis<=terms.mw+1e-9);a.ok(b.ppa.rows[0].deliveredMWh<=terms.mw*G.STEP+1e-9);
 delivered+=b.ppa.rows[0].deliveredMWh;paid+=b.ppa.revenueCents;fine+=b.ppa.penaltyCents;
 if(b.shortage>1e-8){eps(dis,0);a.equal(b.ppa.revenueCents,0);}
 G.tick(s);const oneOff=s.bankLedger.rows.filter(x=>x.id>row&&!x.flows).reduce((v,x)=>v+x.amount,0);
 eps(s.cash-beforeCash,b.net+oneOff);delta+=b.net+oneOff;
}
eps(s.cash-opening,delta);a.equal(s.ppaContracts[0].stats.revenueCents,paid);a.equal(s.ppaContracts[0].stats.penaltyCents,fine);a.ok(delivered>100&&paid>0&&fine>0);
const endQ=G.ppaEndQuote(s,id),end={type:'ppaEnd',id,quote:endQ.token,requestRef:'972a840b-2322-4fe3-ab0f-5d412e06a880'};
const ended=G.act(s,end)[0];a.notEqual(ended,s);eps(s.cash-ended.cash,endQ.feeCents/100000);
a.equal(G.act(ended,end)[0],ended);
a.equal(G.ppaReceipt({...ended,t:ended.t+99_999},sign.requestRef).contractId,id);
a.equal(G.ppaReceipt({...ended,t:ended.t+99_999},end.requestRef).amountCents,-endQ.feeCents);
a.equal(G.preview(ended).ppa.deliveredMW,0);
console.log(JSON.stringify({ticks:4096,deliveredMWh:delivered,paidEUR:paid/100,penaltyEUR:fine/100,cashDeltaEUR:delta*1000,terminationEUR:endQ.feeCents/100}));

// Corporate effects apply to ordinary and spot power sales only, never PPA.
for(const [kind,mult] of [['opa',1.35],['fusion',1.6],['refus',.86]]){
 const setup={...make(),cash:500000,rule:'solo',supplyHome:true,marketOn:false,
  plants:[{id:800,k:'nuclear',z:0,on:true,readyAt:0,wireAt:0,repairUntil:0,wear:0}]};
 const longTerms={...terms,days:180};
 const [game]=G.act(setup,{...sign,...longTerms,quote:G.ppaQuote(setup,longTerms).token});
 a.notEqual(game,setup);
 const field=kind==='refus'?'debuff':'relaunch';
 const start=game.t, until=start+25920;
 for(const t of [start,until-1,until]){
  game.t=t;
  const baseline=G.preview(game);
  a.ok(baseline.ppa.revenueCents>0,'PPA effectif dans chaque scénario');
  const trial=structuredClone(game);
  trial[field]={name:'Régie de test',kind,since:start,until,mult};
  const p=G.preview(trial), trace=G.energyCashTrace(trial,p);
  const factor=t<until?mult:1;
  eps(p.gross-baseline.gross,(baseline.sold*105+baseline.spot*baseline.powerPrice*G.STEP)/1000*(factor-1));
  eps(trace.cash.delta,0);
  eps(trace.cash.lines.find(x=>x.key==='ppaSales').amount,p.ppa.revenueCents/100);
  eps(p.ppa.revenueCents,baseline.ppa.revenueCents);
  a.equal(p.output,baseline.output);
  const opening=trial.cash;
  G.tick(trial);
  const row=trial.bankLedger.rows.find(x=>x.flows);
  eps(Object.values(row.flows).reduce((sum,value)=>sum+value,0),row.amount);
  eps(trial.cash-opening,trial.bankLedger.rows.reduce((sum,value)=>sum+value.amount,0));
  if(t>=until-1)a.equal(trial[field],null);
 }
}
console.log('PASS OPA, fusion, refus : PPA et MW inchangés, caisse et grand livre réconciliés aux frontières des 90 jours.');
