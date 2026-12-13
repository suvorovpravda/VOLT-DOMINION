// Read-only counterfactual of the saved dispatch profile. Changes are applied
// with the game's normal validator, never to the caller's campaign.
function simulateSpotThresholds(G,state,input){
 const candidateCeilings=input?.candidates,ticks=input?.ticks??12;
 const invalid=reason=>({ok:false,reason});
 if(!Array.isArray(candidateCeilings)||candidateCeilings.length<1||candidateCeilings.length>4)
  return invalid("Choisis entre un et quatre plafonds distincts.");
 const values=Array.from(candidateCeilings);
 if(values.some(x=>x!==null&&(!Number.isSafeInteger(x)||x<0||x>3000))||new Set(values).size!==values.length)
  return invalid("Plafonds invalides : entier de 0 à 3 000 €/MWh, ou désactivé.");
 if(!Number.isInteger(ticks)||ticks<1||ticks>12)return invalid("La projection couvre de 1 à 12 pas de simulation.");
 if(!state||state.hq==null||!Number.isSafeInteger(state.t))return invalid("Ouvre d’abord une campagne.");
 const cents=kEUR=>Math.round(kEUR*100000);
 const start=G.enrich(structuredClone(state)),basePolicy=G.preview(start,true).spotProtection;
 const openingCents=cents(start.cash);
 if(!basePolicy||!Number.isSafeInteger(openingCents))return invalid("Consigne ou trésorerie indisponible.");
 const startTick=start.t,step=G.STEP;
 const blankTotals=()=>({importMWh:0,publicImportMWh:0,publicDemandMWh:0,publicServedMWh:0,publicDeficitMWh:0,
  criticalDeficitMWh:0,storageMWh:0,localMiningMWh:0,ppaMWh:0,ppaShortageMWh:0,ppaPenaltyCents:0,ppaRevenueCents:0,cutoffTicks:0});
 const measure=(s,p)=>({
  sectors:p.sectorTransport.map(x=>({z:x.z,served:x.servedPowerMW,priority:[...x.servedByPriority],deficit:x.deficitPowerMW})),
  critical:p.client.critical.served,criticalDeficit:p.client.critical.unserved,deficit:p.shortage,served:p.served,
  storage:p.charged+(p.h2AdvancedChargeMW??0),mining:p.mineMW+p.fleetIsolated+(p.chia.kw??0)/1000,ppa:p.ppa?.deliveredMW??0
 });
 function run(ceiling){
  let s=structuredClone(start);
  if(ceiling!==basePolicy.spotCeil){
   const [updated,reason]=G.act(s,{type:"dispatchPolicy",k:basePolicy.profile,spotCeil:ceiling});
   if(updated===s)return invalid(reason||"Cette consigne ne peut pas être simulée.");
   s=updated;
  }
  const totals=blankTotals(),samples=[];
  for(let i=0;i<ticks;i++){
   const p=G.preview(s,true),row=measure(s,p);
   if(p.spotProtection.profile!==basePolicy.profile||p.spotProtection.spotCeil!==ceiling)
    return invalid("La projection ne reflète pas la consigne attendue.");
   totals.importMWh+=p.imported*step;totals.publicImportMWh+=p.spotProtection.publicSpotMW*step;
   totals.publicDemandMWh+=p.demand*step;totals.publicServedMWh+=p.served*step;totals.publicDeficitMWh+=p.shortage*step;
   totals.criticalDeficitMWh+=row.criticalDeficit*step;totals.storageMWh+=row.storage*step;
   totals.localMiningMWh+=row.mining*step;totals.ppaMWh+=row.ppa*step;
   totals.ppaShortageMWh+=(p.ppa?.withheldMW??0)*step;totals.ppaPenaltyCents+=p.ppa?.penaltyCents??0;totals.ppaRevenueCents+=p.ppa?.revenueCents??0;
   if(p.spotProtection.paused)totals.cutoffTicks++;
   samples.push(row);const before=s.t;
   G.tick(s);
   if(s.t!==before+1)return invalid("Le moteur n’a pas pu simuler un pas complet.");
  }
  const cashClosingCents=cents(s.cash),cashChangeCents=cashClosingCents-openingCents;
  if(![cashClosingCents,cashChangeCents,totals.ppaPenaltyCents,totals.ppaRevenueCents].every(Number.isSafeInteger)||
     Object.values(totals).some(x=>!Number.isFinite(x)))
   return invalid("Les montants de cette projection ne peuvent pas être chiffrés de façon fiable.");
  return {ok:true,samples,summary:{ceiling,cashOpeningCents:openingCents,cashClosingCents,cashChangeCents,...totals}};
 }
 const ref=run(basePolicy.spotCeil);if(!ref.ok)return ref;
 const alternatives=[];
 for(const ceiling of values){
  const result=ceiling===basePolicy.spotCeil?ref:run(ceiling);
  if(!result.ok)return result;
  const cashDeltaCents=result.summary.cashClosingCents-ref.summary.cashClosingCents;
  if(!Number.isSafeInteger(cashDeltaCents))return invalid("Écart de caisse hors limites.");
  let worstSectorPriorityLossMW=0,worstPublicLossMW=0,worstCriticalLossMW=0,firstPublicDeteriorationTick=null;
  const shedMWh={storage:0,localMining:0,ppa:0}, tolerance=1e-7;
  for(let i=0;i<ticks;i++){
   const a=ref.samples[i],b=result.samples[i];
   shedMWh.storage+=Math.max(0,a.storage-b.storage)*step;
   shedMWh.localMining+=Math.max(0,a.mining-b.mining)*step;
   shedMWh.ppa+=Math.max(0,a.ppa-b.ppa)*step;
   const critical=Math.max(0,a.critical-b.critical,b.criticalDeficit-a.criticalDeficit);
   let sector=0;
   for(const x of a.sectors){
    const y=b.sectors.find(row=>row.z===x.z);
    if(!y){sector=Math.max(sector,x.served);continue;}
    sector=Math.max(sector,x.served-y.served,y.deficit-x.deficit,...x.priority.map((mw,j)=>mw-y.priority[j]));
   }
   const publicLoss=Math.max(0,sector,critical,a.served-b.served,b.deficit-a.deficit);
   if(publicLoss>tolerance&&firstPublicDeteriorationTick===null)firstPublicDeteriorationTick=startTick+i;
   worstSectorPriorityLossMW=Math.max(worstSectorPriorityLossMW,sector);
   worstPublicLossMW=Math.max(worstPublicLossMW,publicLoss);
   worstCriticalLossMW=Math.max(worstCriticalLossMW,critical);
  }
  alternatives.push({...result.summary,cashDeltaCents,publicProtected:firstPublicDeteriorationTick===null,
   worstSectorPriorityLossMW,worstPublicLossMW,worstCriticalLossMW,firstPublicDeteriorationTick,shedMWh});
 }
 return {ok:true,profile:basePolicy.profile,currentCeiling:basePolicy.spotCeil,fromTick:startTick,ticks,
  baseline:ref.summary,alternatives};
}
