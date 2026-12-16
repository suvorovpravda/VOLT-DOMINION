const xchRefusalText=reason=>({
 invalid:"Quantité, cours limite ou ferme invalide.",
 "insufficient-settled-balance":"Solde versé insuffisant. Les XCH en attente ne sont pas vendables.",
 "limit-price":"Pas assez d’acheteurs au cours limite indiqué.",
 "insufficient-depth":"Profondeur acheteuse insuffisante pour la vente intégrale.",
 "below-cent":"Montant net inférieur à un centime. Attends un solde plus élevé."
})[reason]??"Vente XCH indisponible.";
// Persistence adapter. The price book and arithmetic are pure; only GRID.act/tick
// call these mutations. A campaign sale and its receipt are persisted together.
function xchCampaignFarm(s,farmId){
 return chiaFarms(s).find((farm,i)=>chiaFarmId(farm,i)===farmId)??null;
}
const xchBookEpoch=tick=>tick-tick%12;
function xchCampaignConsumed(s,tick){
 return s.mining.xchBookUse?.tick===xchBookEpoch(tick)?(s.mining.xchBookUse.xchAtoms??0):0;
}
function xchCampaignQuote(s,farmId,xchAtoms,limitPriceCents=0){
 const f=xchCampaignFarm(s,farmId);
 if(!f)return {ok:false,reason:"Ferme introuvable."};
 const bookTick=xchBookEpoch(s.t);
 const q=xchSellQuote({tick:bookTick,farmId,balanceXchAtoms:xchAtomsFromBalance(f.xch??0),xchAtoms,limitPriceCents,consumedXchAtoms:xchCampaignConsumed(s,s.t),graine:s.geoSeed??0});
 return q.ok?{...q,tick:s.t,bookTick,validUntilTick:bookTick+12}:{...q,reason:xchRefusalText(q.reason)};
}
function xchCampaignSale(s,f,q,kind,ref,post){
 if(!q.ok||!Number.isSafeInteger(q.amountCents)||q.amountCents<1)return null;
 const before=xchAtomsFromBalance(f.xch);
 if(before<q.xchAtoms)return null;
 const fractionalRemainderXch=Math.max(0,f.xch-xchBalanceFromAtoms(before));
 f.xch=xchBalanceFromAtoms(before-q.xchAtoms)+fractionalRemainderXch;
 f.receiptsEUR=(f.receiptsEUR??0)+q.amountCents/100;
 const label="Chia (XCH) · vente "+(kind==="scheduled"?"programmée":"au marché")+" · ferme nº "+q.farmId;
 const booking=post(s,q.amountCents/100000,label);
 if(booking)booking.ref=ref;
 s.mining.xchBookUse={tick:q.bookTick,xchAtoms:xchCampaignConsumed(s,q.tick)+q.xchAtoms};
 const receipt={ref,kind,tick:q.tick,farmId:q.farmId,status:"completed",xchAtoms:q.xchAtoms,grossCents:q.grossCents,feeCents:q.feeCents,amountCents:q.amountCents};
 s.mining.xchSales=[receipt,...(s.mining.xchSales??[])].slice(0,48);
 return receipt;
}
function xchCampaignPlan(s,farmId,action){
 const f=xchCampaignFarm(s,farmId);
 if(!f)return "Ferme introuvable.";
 if(action.mode==="off"){
  f.autoSell=false;delete f.xchSchedule;return null;
 }
 if(action.mode!=="daily"||!Number.isSafeInteger(action.xchAtoms)||action.xchAtoms<1||
  !Number.isSafeInteger(action.limitPriceCents)||action.limitPriceCents<0)return "Consigne de vente invalide.";
 const existing=f.xchSchedule;
 if(existing?.xchAtoms===action.xchAtoms&&existing.limitPriceCents===action.limitPriceCents&&!f.autoSell)return null;
 f.autoSell=false;f.xchSchedule={xchAtoms:action.xchAtoms,limitPriceCents:action.limitPriceCents,lastAttemptTick:f.xchLastDailyTick??null};
 return null;
}
function xchCampaignScheduledTick(s,post){
 // The pool credits every farm first. Daily orders are then processed in fixed
 // farm order against the same bid depth, before the single game-state write.
 if(s.t%288!==0)return;
 for(const [i,f] of chiaFarms(s).entries()){
  const fId=chiaFarmId(f,i),balanceXchAtoms=xchAtomsFromBalance(f.xch??0)??0;
  const available=xchMarketBook(s.t,xchCampaignConsumed(s,s.t),s.geoSeed??0).bids.reduce((n,x)=>n+x.xchAtoms,0);
  const plan=f.xchSchedule??(f.autoSell?{xchAtoms:Math.max(1,Math.min(available,balanceXchAtoms)),limitPriceCents:0}:null);
  if(!plan||f.xchLastDailyTick===s.t)continue;
  const probe=xchScheduleStep({tick:s.t,lastAttemptTick:f.xchLastDailyTick??null,cadence:"daily",xchAtoms:plan.xchAtoms,limitPriceCents:plan.limitPriceCents},balanceXchAtoms);
  // Simulation's daily boundary is authoritative, including when no sellable
  // quantity remains; remember the attempt even when it cannot fill.
  f.xchLastDailyTick=s.t;
  if(f.xchSchedule)f.xchSchedule.lastAttemptTick=s.t;
  const quote=probe?.due&&probe.xchAtoms>0?xchCampaignQuote(s,fId,probe.xchAtoms,probe.limitPriceCents):null;
  const ref="xch-daily-"+s.t+"-"+fId;
  const sale=quote?.ok?xchCampaignSale(s,f,quote,"scheduled",ref,post):null;
  f.xchLastDaily={tick:s.t,ref,status:sale?"completed":"unfilled",reason:sale?null:quote?.reason??"Aucun solde vendable au centime sur ce relevé."};
 }
}
function xchCampaignProjection(s,names){
 const tick=s.t,graine=s.geoSeed??0,book=xchMarketBook(tick,xchCampaignConsumed(s,tick),graine);
 return {book,history:Array.from({length:24},(_,i)=>tick-(23-i)*12).filter(at=>at>=0).map(at=>({tick:at,priceCents:xchPrixMarcheCents(at,graine)})),
  farms:chiaFarms(s).map((f,i)=>({farmId:chiaFarmId(f,i),siteId:f.site??0,siteName:names(f.site??0),balanceXchAtoms:xchAtomsFromBalance(f.xch??0)??0,pendingXchAtoms:xchAtomsFromBalance(f.pendingXCH??0)??0,
   schedule:f.xchSchedule??(f.autoSell?{legacyAll:true,limitPriceCents:0}:null),lastDaily:f.xchLastDaily??null})),sales:s.mining.xchSales??[]};
}

// Indicative net for the portfolio. Replay the exact same shared bid depth in
// farm order without writing the cursor. Unsold atoms remain in the valuation.
function xchCampaignLiquidationPreview(s){
 const tick=s.t;let used=xchCampaignConsumed(s,tick),xchAtoms=0,amountCents=0;
 for(const [i,f] of chiaFarms(s).entries()){
  const available=xchMarketBook(tick,used,s.geoSeed??0).bids.reduce((sum,l)=>sum+l.xchAtoms,0);
  const balanceXchAtoms=xchAtomsFromBalance(f.xch??0)??0;
  const q=xchSellQuote({tick,farmId:chiaFarmId(f,i),balanceXchAtoms,xchAtoms:Math.min(balanceXchAtoms,available),consumedXchAtoms:used,graine:s.geoSeed??0});
  if(q.ok){used+=q.xchAtoms;xchAtoms+=q.xchAtoms;amountCents+=q.amountCents;}
 }
 return {xchAtoms,amountCents};
}
