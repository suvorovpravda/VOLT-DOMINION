"use strict";
// Civil management-game accounting only. The experimental "sels fondus"
// pilot draws abstract prepaid credits, not fuel mass or a reactor recipe.
const LOT7_FISSION_FINANCE=(()=>{
 const MICRO=1_000_000, LIMIT_SAFE=BigInt(Number.MAX_SAFE_INTEGER);
 const PROVISION_CENTS_PER_MWH=Object.freeze({legacy:320,smr:440,advanced:365,thoriumPilot:600});
 const CREDIT_CENTS=520, MAX_CREDITS=1_000_000, ONLINE="experimental-online";
 const cashInteger=x=>Number.isSafeInteger(x);
 const nat=x=>cashInteger(x)&&x>=0;
 const fields={obligationCents:0,reserveCents:0,remainderMicroCents:0,creditMicroUnits:0,lastTick:null};
 function state(s){
  if(s==null)return {...fields};
  if(typeof s!=="object"||Array.isArray(s))return null;
  const n=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,Object.hasOwn(s,k)?s[k]:v]));
  if(!nat(n.obligationCents)||!nat(n.reserveCents)||n.reserveCents>n.obligationCents||
     !nat(n.remainderMicroCents)||n.remainderMicroCents>=MICRO||!nat(n.creditMicroUnits)||
     n.creditMicroUnits>MAX_CREDITS*MICRO||(n.lastTick!==null&&!nat(n.lastTick)))return null;
  return n;
 }
 const fail=reason=>({ok:false,reason});
 function meteredWh(value=0){
  if(!Number.isFinite(value)||value<0)return null;
  const wh=Math.round(value*MICRO);
  return nat(wh)?wh:null;
 }
 function tick(prev,m={}){
  const s=state(prev);
  if(!s||!nat(m.at))return fail("Registre ou pas de simulation invalide.");
  if(s.lastTick!==null&&m.at<=s.lastTick)return {ok:true,state:s,duplicate:true,accruedCents:0,thoriumDebitedMilliCredits:0};
  const energy={
   legacy:meteredWh(m.legacyNuclearMWh),smr:meteredWh(m.smrMWh),
   advanced:meteredWh(m.advancedNuclearMWh),thoriumPilot:meteredWh(m.thoriumMWh)
  };
  if(Object.values(energy).some(x=>x===null))return fail("Production mesurée invalide.");
  // One game credit per metered MWh is an arbitrary gameplay allowance.
  const debit=energy.thoriumPilot;
  if(m.thoriumMWh>0&&m.phase!==ONLINE)return fail("Production expérimentale non autorisée à cette étape.");
  if(m.thoriumMWh>0&&!s.creditMicroUnits||debit>s.creditMicroUnits)return fail("Crédits expérimentaux disponibles insuffisants.");
  let accrual=BigInt(s.remainderMicroCents);
  for(const [key,wh] of Object.entries(energy))accrual+=BigInt(wh)*BigInt(PROVISION_CENTS_PER_MWH[key]);
  const accrued=accrual/BigInt(MICRO),obligation=BigInt(s.obligationCents)+accrued;
  if(obligation>LIMIT_SAFE)return fail("Plafond du registre de provision atteint.");
  const n={...s,lastTick:m.at,obligationCents:Number(obligation),remainderMicroCents:Number(accrual%BigInt(MICRO)),creditMicroUnits:s.creditMicroUnits-debit};
  return {ok:true,state:n,duplicate:false,accruedCents:Number(accrued),thoriumDebitedMilliCredits:debit/1000};
 }
 function reserve(prev,{amountCents,cashCents}={}){
  const s=state(prev);
  if(!s||!cashInteger(cashCents))return fail("Registre ou compte courant invalide.");
  if(!nat(amountCents)||!amountCents)return fail("Le dépôt doit être strictement positif, en centimes.");
  if(amountCents>s.obligationCents-s.reserveCents)return fail("Le dépôt dépasse le solde de provision à financer.");
  if(amountCents>cashCents)return fail("Trésorerie insuffisante pour ce dépôt cantonné.");
  return {ok:true,state:{...s,reserveCents:s.reserveCents+amountCents},debitCents:amountCents};
 }
 function buyCredits(prev,{units,cashCents,phase}={}){
  const s=state(prev);
  if(!s||!cashInteger(cashCents))return fail("Registre ou compte courant invalide.");
  if(phase!=="licensed"&&phase!==ONLINE)return fail("Le permis simulé du pilote est nécessaire.");
  if(!nat(units)||!units||units>MAX_CREDITS||(s.creditMicroUnits+units*MICRO)>MAX_CREDITS*MICRO)
   return fail("Quantité de crédits expérimentaux hors limites.");
  const debitCents=units*CREDIT_CENTS;
  if(debitCents>cashCents)return fail("Trésorerie insuffisante pour les crédits expérimentaux.");
  return {ok:true,state:{...s,creditMicroUnits:s.creditMicroUnits+units*MICRO},debitCents};
 }
 function thoriumCapacityMWh(prev,phase){
  const s=state(prev);
  return s&&phase===ONLINE?s.creditMicroUnits/MICRO:0;
 }
 function view(prev,phase){
  const s=state(prev);
  if(!s)return {ok:false,reason:"Registre simulé de provision invalide."};
  return {ok:true,obligationCents:s.obligationCents,reserveCents:s.reserveCents,unfundedCents:s.obligationCents-s.reserveCents,
   coveragePct:s.obligationCents?s.reserveCents/s.obligationCents*100:null,
   provisionRatesCentsPerMWh:{...PROVISION_CENTS_PER_MWH},
   pilot:{name:"Pilote fictif · sels fondus",phase:typeof phase==="string"?phase:"research",
    creditUnits:s.creditMicroUnits/MICRO,creditPriceCents:CREDIT_CENTS,capacityMWh:thoriumCapacityMWh(s,phase),canBuy:phase==="licensed"||phase===ONLINE}};
 }
 return {tick,reserve,buyCredits,thoriumCapacityMWh,view};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=LOT7_FISSION_FINANCE;
