// Fictional corporate rescue. Amounts are integer simulation euros; ownership in basis points.
const VD_RESCUE=(()=>{
 const DAY=288;
 const valid=v=>Number.isSafeInteger(v);
 const tidy=v=>Math.max(0,Math.round(v));
 const roundUp=(v,step)=>Math.ceil(v/step)*step;
 function offers(f){
  if(f.active||f.phase==="hearing"||f.phase==="supervision"||!valid(f.tick)||!valid(f.cash)||!valid(f.low30)||Math.min(f.cash,f.low30)>=0)return [];
  const amount=roundUp(-Math.min(f.cash,f.low30)+f.operatingBuffer,10000);
  if(!valid(amount)||amount<=0)return [];
  const window=Math.floor(f.tick/(3*DAY))*3*DAY;
  const make=(kind,value,extra={})=>{
   const shareBps=value===null?0:Math.min(10000,Math.ceil(10000*amount/(amount+Math.max(0,value))));
   const id=[kind,window,f.cash,f.low30,amount,shareBps,extra.securityId??0,extra.securityEUR??0].join(':');
   return {id,kind,amount,shareBps,expires:window+3*DAY,buffer:f.operatingBuffer,...extra};
  };
  const out=[];
  if(f.critical)out.push(make("public",f.value,{veto:true,reviewDays:30}));
  out.push(make("equity",Math.floor(f.value*.8),{preferenceBps:600}));
  if(f.daily>0&&f.lien&&f.lien.value>=roundUp(amount*1.35,10000))
   out.push(make("secured",null,{securityId:f.lien.id,securityEUR:f.lien.value,annualBps:1000,termDays:180}));
  return out;
 }
 function procedure(previous,f){
  const old=previous||{};
  if(old.phase==="supervision"){
   if(old.stateControl===true)return old;
   if(f.tick>=old.reviewAt&&f.cash>=f.operatingBuffer&&f.low7>=0&&f.overdue<=0)
    return {...old,phase:"released",releasedAt:f.tick};
   return old;
  }
  if(old.phase==="hearing")return old;
  // Indebted companies that continue to service the debt are not insolvent.
  const unavailable=Math.max(0,f.uncovered);
  const atRisk=(f.overdue>0||f.cash<0)&&unavailable>=Math.max(100000,f.operatingBuffer);
  if(!atRisk){
   if(!old.phase||old.phase==="released")return old;
   return {phase:"normal"};
  }
  if(old.phase!=="alert"&&old.phase!=="workout")
   return {phase:"alert",since:f.tick,reviewAt:f.tick+7*DAY};
  if(f.tick<old.reviewAt)return old;
  if(old.phase==="alert")
   return {phase:"workout",since:old.since,reviewAt:f.tick+7*DAY};
  // A projected liquidity shortfall allows warnings and voluntary rescue, not
  // a frozen insolvency hearing when no obligation has actually gone unpaid.
  if(f.overdue<=0||f.confirmedFunding>=unavailable)return {...old,reviewAt:f.tick+DAY};
  return {phase:"hearing",since:old.since,openedAt:f.tick,uncovered:unavailable,
    continuityEUR:Math.max(f.operatingBuffer,100000),reason:"défaut prolongé et trésorerie insuffisante"};
 }
 function review(f,p){
  if(p.essential||p.existing)return "";
  const supervision=f.phase==="supervision";
  if(!f.veto&&!supervision)return "";
  if(!p.strategic&&p.cost<250000)return "";
  if(supervision&&!f.stateControl&&(p.strategic||p.cost>=250000))return "Tutelle : nouvel engagement majeur suspendu jusqu’au réexamen. Les chantiers déjà engagés et l’entretien restent possibles.";
  if(p.risk==="high")return "L’État refuse ce projet à risque pendant la restructuration.";
  if(f.low7-p.cost<f.buffer)return "L’État refuse : la trésorerie projetée sous 7 jours serait inférieure à la réserve convenue.";
  return "";
 }
 return {DAY,offers,procedure,review,tidy};
})();
