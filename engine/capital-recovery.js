// Fictional negotiated exit. The company retires shares it repurchases; the founder does not acquire them for free.
const CAPITAL_DAY=288;
function capitalInitial(s){
 const g=s.capitalRecovery?.book;
 if(g&&[g.state,g.private,g.founder].every(x=>Number.isSafeInteger(x)&&x>=0)&&g.state+g.private+g.founder>0)return {...g};
 const d=s.insolvency,r=s.rescue;
 const state=Number.isSafeInteger(d?.stateShareBps)?d.stateShareBps:r?.kind==="public"?r.shareBps:0;
 const outsider=Number.isSafeInteger(d?.privateBps)?d.privateBps:r?.kind==="equity"?r.shareBps:0;
 if(!Number.isSafeInteger(state)||!Number.isSafeInteger(outsider)||state<0||outsider<0||state+outsider>10000)return null;
 if(!state&&!outsider)return null;
 return {state,private:outsider,founder:10000-state-outsider};
}
function capitalHolding(b){
 const total=b.state+b.private+b.founder;
 const stateBps=Math.round(10000*b.state/total), privateBps=Math.round(10000*b.private/total);
 return {total,stateBps,privateBps,founderBps:10000-stateBps-privateBps,majority:b.founder*2>total,full:b.state===0&&b.private===0};
}
function capitalHealth(s,f){
 const buffer=Math.max(f.operatingBuffer,s.insolvency?.continuityEUR??0,s.rescue?.buffer??0,100000);
 const flags=[
  {ok:f.overdue===0,label:"Aucun impayé",detail:f.overdue?"Impayés à régulariser.":""},
  {ok:f.cash>=buffer&&f.low7>=buffer,label:"Réserve de trésorerie protégée",detail:f.cash<buffer||f.low7<buffer?"Le point bas à sept jours ou la caisse passe sous la réserve.":""},
  {ok:f.low30>=0,label:"Pas de découvert prévu à trente jours",detail:f.low30<0?"Il reste un risque de découvert à trente jours.":""},
  {ok:f.daily>=0,label:"Exploitation à l’équilibre",detail:f.daily<0?"L’exploitation consomme encore de la trésorerie.":""}
 ];
 return {buffer,flags,ready:flags.every(x=>x.ok)};
}
function capitalTrack(s,f){
 const b=capitalInitial(s);if(!b||b.state+b.private===0)return;
 const r=s.capitalRecovery??={};r.book??=b;
 const day=Math.floor(s.t/CAPITAL_DAY);if(r.lastDay===day)return;
 r.streak=capitalHealth(s,f).ready?(r.lastDay===day-1?(r.streak??0)+1:1):0;r.lastDay=day;
 if(!r.streak){r.managementEligibleAt=null;r.buybackEligibleAt=null;}
 if(r.streak>=7)r.managementEligibleAt??=s.t;
 if(r.streak>=14)r.buybackEligibleAt??=s.t;
 if(r.streak===7||r.streak===14||r.streak===30)return r.streak;
}
function capitalDeal(s,f){
 const b=capitalInitial(s);if(!b)return null;
 const h=capitalHolding(b), d=s.insolvency, r=s.capitalRecovery??{}, check=capitalHealth(s,f), streak=r.streak??0;
 const veto=d?.governance==="veto"||(!d?.stateControl&&s.rescue?.kind==="public"&&s.rescue.veto===true);
 const rights=d?.stateControl?d.governance:b.state&&veto?"veto":"owner";
 const mandateReason=b.founder?"Tu détiens déjà des actions fondatrices.":r.mandateAt!=null?"Cette attribution a déjà été utilisée.":!check.ready?"Régularise le compte avant de demander le pacte de relance.":streak<30?"Trente jours stables sont requis pour un nouveau pacte de relance.":"";
 const governanceReason=!b.state?"Aucune participation publique à examiner.":rights==="veto"||rights==="owner"?"La gestion courante est déjà rendue à la direction.":!check.ready?
  "Régularise les critères financiers avant le réexamen.":streak<7?"Sept jours de jeu consécutifs stables sont requis.":"";
 const offerReason=d?.phase==="hearing"?"Termine d’abord l’audience.":!b.founder?"Il ne reste aucune action fondatrice : une souscription externe, non modélisée ici, serait nécessaire.":
  !check.ready?"Les critères financiers ne sont pas tous remplis.":streak<14?"Quatorze jours de jeu consécutifs stables sont requis.":rights==="direction"||rights==="administration"?"Demande d’abord le retour à la gestion courante.":"";
 const seller=b.state?"state":"private", held=b[seller], ref=Math.max(100000,Math.ceil(f.value/50000)*50000), options=[];
 const push=(id,label,units)=>{
  if(!Number.isSafeInteger(units)||units<=0||units>held)return;
  const after=capitalHolding({...b,[seller]:held-units});
  const priceEUR=Math.ceil(ref*units/h.total),feeEUR=Math.max(6000,Math.ceil(priceEUR*.015)),totalEUR=priceEUR+feeEUR;
  options.push({id,label,seller,units,quantityBps:Math.round(10000*units/h.total),after,priceEUR,feeEUR,totalEUR,
   reason:offerReason||capitalCashBlock(f,check.buffer,totalEUR)});
 };
 if(!h.full){
  const surplus=Math.min(f.cash-check.buffer,f.low7-check.buffer,f.low30);
  const small=Math.max(1,Math.floor(Math.max(0,surplus*.85-6000)*h.total/(ref*1.015)));
  push("small","Proposer une tranche adaptée à ta caisse",Math.min(held,Math.max(1,Math.floor(h.total*.01)),small));
  push("step","Racheter une tranche de 5 % au maximum",Math.min(held,Math.max(1,Math.floor(h.total*.05))));
  if(!h.majority){
   const need=Math.ceil(h.total-b.founder/.51);
   if(need<held)push("majority","Racheter de quoi retrouver 51 %",need);
  }
  push("balance",b.state?"Racheter le solde de l’État":"Racheter le solde privé",held);
 }
 const dft=r.draft?.expires>s.t?r.draft:null;
 const draft=dft?{...dft,reason:offerReason||capitalCashBlock(f,check.buffer,dft.totalEUR)}:null;
 return {holding:h,rights,streak,checks:check.flags,buffer:check.buffer,low7:f.low7,low30:f.low30,overdue:f.overdue,daily:f.daily,
  governanceReason,canRestore:!governanceReason,canMandate:!mandateReason,mandateReason,choices:options,draft,history:r.history??[],reference:ref};
}
function capitalCashBlock(f,buffer,cost){
 if(f.cash<cost)return "Trésorerie insuffisante pour payer cette tranche.";
 if(f.low7-cost<buffer||f.cash-cost<buffer)return "Ce rachat ferait passer la caisse sous la réserve à sept jours.";
 if(f.low30-cost<0)return "Le rachat provoquerait un découvert dans la projection à trente jours.";
 return "";
}
