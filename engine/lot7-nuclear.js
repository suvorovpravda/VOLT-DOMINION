"use strict";
// Civil power game balance only. “Crédit combustible” is a prepaid, abstract
// allowance in MWh of game output. This module contains no reactor/fuel model.
const NUCLEAR_ADV=(()=>{
 const finite=Number.isFinite,TICKS_PER_HOUR=12,EPS=1e-9;
 const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
 const spec=(x)=>Object.freeze({...x,buildDays:x.days,ht:true,co2:7});
 const specs=Object.freeze({
  smr:spec({name:"SMR civil · Série Équinoxe",cap:180,cost:950000,days:840,up:1.18,
   variableEURPerMWh:9,creditEURPerMWh:3.2,creditHoursAtNominal:144,reloadHours:18,
   rampMWPerHour:27,hint:"Palier nucléaire fictif · 180 MW · montée graduelle · contrat de crédit combustible préalable."}),
  base_tranche:spec({name:"Tranche de base · Série Granite",cap:680,cost:4350000,days:1825,up:3.7,
   variableEURPerMWh:7,creditEURPerMWh:2.8,creditHoursAtNominal:216,reloadHours:40,
   rampMWPerHour:41,hint:"Palier fictif de production de base · 680 MW · modulation lente · arrêt de sûreté prioritaire."})
 });
 const time=t=>Number.isSafeInteger(t)&&t>=0&&t<1e12;
 const key=a=>!a||a.statePilot===true||a.k!=="nuclear"||!Object.hasOwn(specs,a.model)?null:a.model;
 const capacity=k=>specs[k].cap*specs[k].creditHoursAtNominal;
 function state(asset,tick){
  const k=key(asset);if(!k)return null;
  const x=asset.nuclearAdvanced??{},limit=capacity(k);
  const serial=Number.isSafeInteger(x.serial)&&x.serial>=0&&x.serial<1e9?x.serial:0;
  const fuelMWh=finite(x.fuelMWh)?clamp(x.fuelMWh,0,limit):0;
  const targetPct=Number.isSafeInteger(x.targetPct)&&x.targetPct>=0&&x.targetPct<=100?x.targetPct:100;
  const emergencyUntil=time(x.emergencyUntil)?x.emergencyUntil:0;
  const lastMW=finite(x.lastMW)?clamp(x.lastMW,0,specs[k].cap):0, lastTick=time(x.lastTick)?x.lastTick:-1;
  const q=x.reload;
  const valid=q&&time(q.startAt)&&time(q.readyAt)&&q.readyAt>q.startAt&&q.deliveryMWh===limit&&q.serial===serial&&serial>0;
  const done=valid&&time(tick)&&q.readyAt<=tick;
  // Materialize delivery once, when advancing the simulated clock; preview is pure.
  return {targetPct,lastMW,lastTick,serial,fuelMWh:done?limit:fuelMWh,emergencyUntil,
   reload:valid&&!done?{startAt:q.startAt,readyAt:q.readyAt,deliveryMWh:limit,serial}:null};
 }
 function setting(asset,{targetPct}={}){
  const current=state(asset);
  if(!current)return {ok:false,reason:"Ouvrage avancé inconnu."};
  if(!Number.isSafeInteger(targetPct)||targetPct<0||targetPct>100)return {ok:false,reason:"Consigne entière de 0 à 100 % requise."};
  if(current.targetPct===targetPct)return {ok:false,reason:"Consigne déjà active."};
  return {ok:true,next:{...current,targetPct}};
 }
 function contractQuote(asset,{tick}={}){
  const k=key(asset),current=state(asset,tick);
  if(!k||!time(tick)||!Number.isSafeInteger(asset?.id)||asset.id<1)return {ok:false,reason:"Ouvrage avancé ou horloge inconnue."};
  const x=specs[k],deliveryMWh=capacity(k),costCents=Math.round(deliveryMWh*x.creditEURPerMWh*100);
  const common={costCents,deliveryMWh,creditedMWh:current.fuelMWh,expiresAt:(Math.floor(tick/TICKS_PER_HOUR)+1)*TICKS_PER_HOUR};
  if(current.reload)return {...common,ok:false,reason:"Recharge déjà programmée.",startAt:current.reload.startAt,readyAt:current.reload.readyAt};
  if(current.fuelMWh>deliveryMWh*.15+EPS)return {...common,ok:false,reason:"Recharge disponible à partir de 15 % de crédit restant."};
  if(current.lastMW>EPS)return {...common,ok:false,reason:"Ramène la consigne à zéro et attends la fin de la rampe avant de programmer la recharge."};
  const startAt=tick, readyAt=startAt+x.reloadHours*TICKS_PER_HOUR;
  return {...common,ok:true,reason:null,warning:current.fuelMWh>EPS?"Le crédit résiduel est remplacé, sans remboursement.":null,
   token:["n7",asset.id,k,current.serial,Math.floor(tick/TICKS_PER_HOUR)].join(":"),startAt,readyAt};
 }
 function commitReload(asset,{tick,token}={}){
  const q=contractQuote(asset,{tick});
  if(!q.ok||token!==q.token)return {ok:false,reason:q.ok?"Devis de recharge périmé. Aucun débit.":q.reason};
  const initial=state(asset,tick), serial=initial.serial+1;
  return {ok:true,costCents:q.costCents,startAt:q.startAt,readyAt:q.readyAt,
   next:{...initial,serial,fuelMWh:0,lastMW:0,reload:{startAt:q.startAt,readyAt:q.readyAt,deliveryMWh:q.deliveryMWh,serial}}};
 }
 function preview(asset,{tick,stepHours,available,maxMW,temperatureC,flowFactor}={}){
  const k=key(asset);if(!k)return null;
  const x=specs[k],stored=state(asset,tick),goodClock=time(tick)&&finite(stepHours)&&stepHours>0&&stepHours<=1;
  const tempOk=finite(temperatureC)&&temperatureC<43, flowOk=finite(flowFactor)&&flowFactor>.17;
  const emergency=!tempOk||!flowOk;
  // Fictional weather bands for gameplay, not engineering constraints.
  const coolingFactor=emergency?0:Math.min(clamp(1-(temperatureC-28)*.035,0,1),clamp((flowFactor-.16)/.64,0,1));
  const rated=finite(maxMW)?clamp(maxMW,0,x.cap):x.cap;
  const coolingLimitMW=rated*coolingFactor, targetMW=x.cap*stored.targetPct/100, previousMW=stored.lastMW;
  const running=available===true&&goodClock, holding=goodClock&&stored.emergencyUntil>tick;
  const fuelLimit=goodClock?stored.fuelMWh/stepHours:0, stepRamp=goodClock?x.rampMWPerHour*stepHours:0;
  const ramped=clamp(targetMW,Math.max(0,previousMW-stepRamp),Math.min(x.cap,previousMW+stepRamp));
  const offeredMW=running&&!emergency&&!holding&&!stored.reload?Math.min(ramped,coolingLimitMW,fuelLimit):0;
  const status=!running?"unavailable":emergency?"emergency":holding?"safety-hold":stored.reload?"reload":
   stored.fuelMWh<=EPS?"fuel-empty":coolingLimitMW+EPS<Math.min(ramped,fuelLimit)?"cooling-derate":offeredMW>EPS?"producing":"idle";
  return {model:k,assetID:asset.id,tick,stepHours,nominalMW:x.cap,targetPct:stored.targetPct,targetMW,previousMW,offeredMW,coolingFactor,coolingLimitMW,
   variableEURPerMWh:x.variableEURPerMWh, fuelMWh:stored.fuelMWh, fuelCapacityMWh:capacity(k), fuelUsedMWh:goodClock?offeredMW*stepHours:0,
   status, emergency, reloadAt:stored.reload?.startAt??null,reloadReadyAt:stored.reload?.readyAt??null,
   emergencyUntil:running&&emergency?Math.max(stored.emergencyUntil,tick+Math.ceil(2/stepHours)):stored.emergencyUntil};
 }
 function advance(asset,plan,actualMW=plan?.offeredMW){
  const k=key(asset);
  if(!k||plan?.model!==k||plan.assetID!==asset.id||!time(plan.tick)||!finite(plan.stepHours)||plan.stepHours<=0||plan.stepHours>1)return state(asset);
  const persisted=state(asset);
  if(plan.tick<=persisted.lastTick)return persisted;
  const current=state(asset,plan.tick);
  const metered=finite(actualMW)&&finite(plan.offeredMW)?clamp(actualMW,0,plan.offeredMW):0;
  return {...current,lastMW:metered,lastTick:plan.tick,fuelMWh:Math.max(0,current.fuelMWh-metered*plan.stepHours),
   emergencyUntil:time(plan.emergencyUntil)?Math.max(current.emergencyUntil,plan.emergencyUntil):current.emergencyUntil};
 }
 return Object.freeze({specs,key,state,setting,contractQuote,commitReload,preview,advance});
})();
