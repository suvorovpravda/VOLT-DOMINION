/* Pont de lecture et contrôle des engagements, sans réécriture du relevé existant.
   Frontière legacy : le moteur conserve les k€; la projection publique utilise les centimes. */
function toMoneyCents(kEUR){
 if(!Number.isFinite(kEUR))return null;
 const n=Math.sign(kEUR)*Math.round(Math.abs(kEUR)*100000);
 return Number.isSafeInteger(n)?n:null;
}
const supplyLedgerRef=ref=>typeof ref==="string"&&/^sc-[0-9a-f]{32}$/.test(ref);
function supplyPaymentCents(row,order){
 if(!row||!order||order.family!=="supply"||order.status!=="completed"||!supplyLedgerRef(row.ref)||
    row.ref!==order.id||!Number.isSafeInteger(row.at)||!Number.isSafeInteger(order.at)||row.at<order.at)return null;
 const cents=toMoneyCents(row.amount);
 return cents!==null&&cents>0&&cents===toMoneyCents(order.reward)?cents:null;
}
function pricedDebitMatches(beforeK,afterK,debitK){
 const a=toMoneyCents(beforeK),b=toMoneyCents(afterK),v=toMoneyCents(debitK);
 return a!==null&&b!==null&&v!==null&&v>0&&a-b===v;
}
const LEDGER_OPERATING=new Set(["supply","spot","crypto","fuel","running","mining","hostedAuto","flex","carbon","hq","aux","compute"]);
function ledgerCashProjection(ledger,cashK,runway,valuation={}){
 const mapByPart={};
 const rows=Array.isArray(ledger?.rows)?ledger.rows:[];
 const cashCents=toMoneyCents(cashK),openingCents=toMoneyCents(ledger?.opening);
 let reportedFlow=0,unclassified=0,operating=0,interest=0,penalties=0,n=0,known=true;
 for(const r of rows){
  if(!Number.isFinite(r?.amount)){known=false;continue;}
  reportedFlow+=r.amount;
  if(!r.flows||typeof r.flows!=="object"){unclassified+=r.amount;continue;}
  let parts=0;n++;
  for(const [key,amount] of Object.entries(r.flows)){
   if(!Number.isFinite(amount)){known=false;continue;}
   parts+=amount;mapByPart[key]=(mapByPart[key]??0)+amount;
   if(LEDGER_OPERATING.has(key))operating+=amount;
   else if(key==="interest")interest+=amount;
   else if(key==="penalty")penalties+=amount;
   else unclassified+=amount;
  }
  unclassified+=r.amount-parts; // unexpected legacy residue stays visible, never silently reclassified
 }
 const movementsCents=known&&ledger?toMoneyCents(reportedFlow):null;
 const gapCents=cashCents===null||openingCents===null||movementsCents===null?null:cashCents-openingCents-movementsCents;
 return {cashCents,openingCents,movementsCents,gapCents,reconciled:gapCents===null?null:Math.abs(gapCents)<=1,
  since:ledger?.clipped?rows[0]?.at??null:ledger?.start??null,clipped:ledger?.clipped===true,operatingRows:n,
  operatingCents:n&&known?toMoneyCents(operating):null,interestCents:n&&known?toMoneyCents(interest):null,
  penaltiesCents:n&&known?toMoneyCents(penalties):null,otherUnclassifiedCents:rows.length&&known?toMoneyCents(unclassified):null,
  byFlowCents:Object.fromEntries(Object.entries(mapByPart).map(([k,v])=>[k,toMoneyCents(v)])),
  horizons:(runway?.horizons??[]).map(h=>({days:h.days,chargesCents:toMoneyCents(h.charges),receivablesCents:toMoneyCents(h.receivables)})),
  valuations:{heldCryptoCents:toMoneyCents(valuation.heldCryptoK),resaleCents:toMoneyCents(valuation.resaleK)}};
}
