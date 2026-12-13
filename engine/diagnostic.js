// Read-only attribution of completed five-minute simulation ticks. Amounts in
// preview/legacy ledger are k€; only the public diagnostic crosses into cents.
const DIAGNOSTIC=(()=>{
 const forwardLabels={
  "À terme électricité · règlement":"forwardElectricitySettlement",
  "À terme gaz · règlement":"forwardGasSettlement",
  "À terme électricité · dénouement":"forwardElectricityClose",
  "À terme gaz · dénouement":"forwardGasClose",
  "À terme · dépôt de garantie":"forwardMarginPosted",
  "À terme · retour de garantie":"forwardMarginReturned"
 };
 const forwardKeys=Object.values(forwardLabels);
 function forwardKey(label){
  if(typeof label!=="string")return null;
  if(Object.hasOwn(forwardLabels,label))return forwardLabels[label];
  const suffix=label.indexOf(" · ",label.indexOf(" · ")+3);
  const bare=suffix>=0?label.slice(0,suffix):"";
  return Object.hasOwn(forwardLabels,bare)?forwardLabels[bare]:null;
 }
 const keys=[
  "publicSales","publicPenalties","ppaSales","ppaPenalties","ccgtDispatch","simpleGasDispatch","otherGasDispatch","oilDispatch",
  "fuelStockOffset","thermalCarbonOffset","carbonPurchases","spotPurchaseOther","spotSale","fixedPurchase","storageSpotPurchase",
  "miningLocal","miningHosted","miningCommon","gpu","overhead","flex","interestRevolving","interestTerm","debtPrincipal","debtCombined",
  ...forwardKeys,"mix7Heat","compute7HPC","compute7SLA","otherJournal","unclassifiedCash"
 ];
 const financial=new Set(["interestRevolving","interestTerm","debtPrincipal","debtCombined",...forwardKeys,"otherJournal","unclassifiedCash"]);
 const metrics=["publicServedMWh","publicDeficitMWh","criticalDeficitMWh","ppaDeliveredMWh","ppaWithheldMWh","ccgtMWh","simpleGasMWh",
  "spotPurchaseMWh","spotSaleMWh","fixedPurchaseMWh","storageChargeMWh","storageDischargeMWh","storageSpotMWh","miningLocalMWh","miningHostedMWh","spotPausedTicks"];
 const zero=list=>Object.fromEntries(list.map(k=>[k,0]));
 const number=x=>Number.isFinite(x)?x:0;
 const cents=k=>{const x=Math.sign(k)*Math.round(Math.abs(k)*100000);return Number.isSafeInteger(x)?x:null;};
 const euros=x=>number(x)/1000;
 const sum=xs=>xs.reduce((a,b)=>a+b,0);
 const roundE=n=>Math.round(n*1e6)/1e6;
 const positive=x=>Math.max(0,number(x));
 const linesSum=b=>sum(keys.map(k=>b[k]));
 function summarizeForward(byFlowCents){
  return {byFlowCents,realizedCents:sum(forwardKeys.slice(0,4).map(key=>byFlowCents[key])),
   marginNetCents:byFlowCents.forwardMarginPosted+byFlowCents.forwardMarginReturned};
 }
 const forwardFlows=lines=>Object.fromEntries(forwardKeys.map(key=>[key,number(lines[key])]));
 const ledgerId=id=>Number.isSafeInteger(id)&&id>=0;
 // Action-time flows are never added to tick results. A missing/clipped ledger
 // segment is unknown, even if equal opening/ending cash can hide two postings.
 function forwardBetween(ranges,journal){
  if(!ranges.length)return summarizeForward(zero(forwardKeys));
  if(!journal)return null;
  const flows=zero(forwardKeys);
  for(const [from,to] of ranges){
   if(!ledgerId(from)||!ledgerId(to)||from>to||to-from>journal.size)return null;
   for(let id=from+1;id<=to;id++){
    const row=journal.get(id);
    if(!row)return null;
    const key=forwardKey(row.label);
    if(key){
     const amount=cents(row.amount);
     if(amount===null)return null;
     flows[key]+=amount;
    }
   }
  }
  return summarizeForward(flows);
 }
 function storageOpportunity(p,m){
  const buyRate=p.importPrice,saleRate=p.powerPrice,wearRef=Number.isFinite(m.storageWearReferenceEURPerMWh)?Math.max(0,m.storageWearReferenceEURPerMWh):0;
  const imported=positive(p.chargeImports)*m.stepHours;
  if(!(imported>1e-9))return null;
  let known=0,negativeEnergy=0,lossEUR=0;
  const positions=[];
  if(Number.isFinite(buyRate)&&Number.isFinite(saleRate)){
   for(const b of p.batteries??[]){
    if(!(b.importMW>0)||!(b.rte>0&&b.rte<=1))continue;
    // Engine's source id 0 is the explicit spot input, measured at the battery
    // after incoming line losses. At-discharge comparison is at its own bus.
    const metered=b.importMW*m.stepHours;
    const delivered=sum((b.sources??[]).filter(x=>x.id===0&&Number.isFinite(x.price)).map(x=>positive(x.mw)))*m.stepHours;
    if(!(delivered>0)||delivered>metered+1e-8)continue;
    const discharge=delivered*b.rte;
    const breakEven=buyRate*metered/discharge+wearRef;
    const differential=(saleRate-breakEven)*discharge;
    known+=metered;
    if(differential<-1e-8){negativeEnergy+=metered;lossEUR-=differential;}
    positions.push({id:b.id,buyMWh:roundE(metered),recoverableAtBatteryMWh:roundE(discharge),roundTripEfficiency:b.rte,
     breakEvenSaleEURPerMWh:roundE(breakEven),hypotheticalMarginCents:cents(differential/1000)});
   }
  }
  return {basis:"current-spot-battery-bus-not-realized",buyEURPerMWh:Number.isFinite(buyRate)?buyRate:null,
   saleEURPerMWh:Number.isFinite(saleRate)?saleRate:null,wearReferenceEURPerMWh:wearRef,
   knownMWh:roundE(known),unknownMWh:roundE(Math.max(0,imported-known)),negativeMWh:roundE(negativeEnergy),
   hypotheticalLossCents:known>0?cents(lossEUR/1000):null,positions:positions.slice(0,8)};
 }
 function tick(p,m){
  const h=m.stepHours, f=p.fuelBreakdown??{}, k=zero(keys);
  const e=zero(metrics), samples={};
  k.publicSales=number(p.sold)*105/1000;
  k.publicPenalties=-number(p.fine);
  k.ppaSales=number(p.ppa?.revenueCents)/100000;
  k.ppaPenalties=-number(p.ppa?.penaltyCents)/100000;
  e.publicServedMWh=number(p.sold);
  e.publicDeficitMWh=positive(p.shortage)*h;
  e.criticalDeficitMWh=positive(p.client?.critical?.unserved)*h;
  e.ppaDeliveredMWh=positive(p.ppa?.deliveredMW)*h;
  e.ppaWithheldMWh=sum((p.ppa?.rows??[]).map(r=>positive(r.withheldMWh)));
  // Gross variable dispatch and separate offsets, not a second cash fuel debit.
  const typeGas={gas:"simpleGas",ccgt:"ccgt"};
  for(const a of m.plants??[]){
   const type=typeGas[a.k];
   if(!type)continue;
   const delivered=positive(p.powers?.[a.id])*h;
   const rate=a.k==="ccgt"?(p.ccgtMarginal??p.assets?.[a.id]?.marginal):p.marginal;
   e[type+"MWh"]+=delivered;
   if(Number.isFinite(rate)){samples[type+"RateEURPerMWh"]=rate;k[type+"Dispatch"]-=euros(delivered*rate);}
  }
  k.otherGasDispatch=-number(f.gasMarket)-k.ccgtDispatch-k.simpleGasDispatch;
  if(Math.abs(k.otherGasDispatch)<1e-10)k.otherGasDispatch=0;
  k.oilDispatch=-number(f.oilMarket);
  k.fuelStockOffset=-number(f.gasStock)-number(f.oilStock);
  k.thermalCarbonOffset=-number(f.carbonDeducted);
  k.carbonPurchases=-number(p.carbonCost);
  e.spotPurchaseMWh=positive(p.imported-p.fixedMW)*h;
  e.spotSaleMWh=positive(p.spot)*h;
  e.fixedPurchaseMWh=positive(p.fixedMW)*h;
  e.storageChargeMWh=positive(p.charged)*h;
  e.storageDischargeMWh=positive(p.discharged)*h;
  e.storageSpotMWh=positive(p.chargeImports)*h;
  e.spotPausedTicks=p.spotProtection?.paused?1:0;
  const price=number(p.importPrice);
  k.storageSpotPurchase=-euros(e.storageSpotMWh*price);
  k.fixedPurchase=-number(f.importFixed);
  k.spotSale=euros(e.spotSaleMWh*number(p.powerPrice));
  const miningImport=euros((positive(p.mineImport)+positive(p.chia?.buy))*h*price);
  k.spotPurchaseOther=-number(f.importSpot)-k.storageSpotPurchase+miningImport;
  const legacyExpense=euros(positive(p.legacyMW)*number(m.legacyWorkingEURPerMWh)*h);
  const lots=new Map((m.fleet??[]).map(a=>[a.id,a]));
  let costs=0,sales=0;
  const miningIndicative={localCents:0,hostedCents:0,localLotTicks:0,hostedLotTicks:0};
  let miningSpotAlert=null;
  k.miningLocal=number(p.miningFiat)-legacyExpense-miningImport;
  e.miningLocalMWh=(positive(p.mineMW)+positive(p.fleetIsolated)+positive(p.chia?.kw)/1000)*h;
  e.miningHostedMWh=positive(p.fleetRemote)*h;
  for(const r of p.fleetRows??[]){
   const lot=lots.get(r.id), local=lot?.host==="local"||r.grid||r.autonomy;
   const alreadyAllocated=number(r.importCostHour)*h;
   // Fuel already in inventory and shared CO₂ are not a second mining cash charge.
   const stockValue=r.autonomy?number(r.fuel)*number(lot?.source==="gas"?p.prices?.gas:p.prices?.oil)+number(r.co2)*number(p.prices?.co2):0;
   const cost=euros(number(r.runningCostPerHour)*h-alreadyAllocated-stockValue), sale=euros(r.soldEURStep);
   k[local?"miningLocal":"miningHosted"]+=sale-cost;
   costs+=cost;sales+=sale;
   if(Number.isFinite(r.valuePerHour)&&Number.isFinite(r.runningCostPerHour)&&(r.mw>0||r.runningCostPerHour>0)){
    const side=local?"local":"hosted";
    miningIndicative[side+"Cents"]+=cents(euros((r.valuePerHour-r.runningCostPerHour-positive(r.opportunityHour))*h))??0;
    miningIndicative[side+"LotTicks"]++;
   }
   if(r.grid&&r.bought>0&&Number.isFinite(r.breakeven)&&price>r.breakeven&&(!miningSpotAlert||price-r.breakeven>miningSpotAlert.excessEURPerMWh)){
    miningSpotAlert={id:r.id,costEURPerMWh:price,breakEvenEURPerMWh:r.breakeven,excessEURPerMWh:roundE(price-r.breakeven)};
   }
  }
  k.miningCommon=number(p.fleetSales)-sales-(number(p.fleetCosts)+number(p.fleetHostedFees)-costs);
  k.overhead=-(number(p.overhead)-number(p.fleetCosts)-number(p.fleetHostedFees)-legacyExpense)-number(p.hqFees)-number(p.auxFees);
  k.flex=-number(p.flexCost);
  k.gpu=-number(p.compute?.service);
  k.interestRevolving=-number(p.interest);

  for(const row of m.ledgerRows??[]){
   const label=typeof row.label==="string"?row.label:"", a=number(row.amount);
   const forward=forwardKey(label);
   if(forward)k[forward]+=a;
   else if(/^Prêt #\d+ · intérêts prélevés$/.test(label))k.interestTerm+=a;
   else if(/^Prêt #\d+ · capital remboursé$/.test(label)||label==="Avance publique · échéance remboursée")k.debtPrincipal+=a;
   else if(label==="Remboursement du prêt garanti de sauvetage")k.debtCombined+=a;
   else if(label==="Plotting Chia · livraison client"||label==="Chia (XCH) · électricité facturée"||label.startsWith("Chia (XCH) · vente programmée"))k.miningLocal+=a;
   else if(label==="Mix C4 · chaleur utile livrée")k.mix7Heat+=a;
   else if(label==="Calcul C4 · service HPC livré")k.compute7HPC+=a;
   else if(label==="Calcul C4 · pénalité SLA")k.compute7SLA+=a;
   else if(label.startsWith("Calcul GPU · "))k.gpu+=a;
   else if(label.startsWith("Contrat de fourniture · "))k.publicSales+=a;
   else k.otherJournal+=a;
  }
  const cashStart=cents(m.cashBeforeK),cashEnd=cents(m.cashAfterK),debtStart=cents(m.debtBeforeK),debtEnd=cents(m.debtAfterK);
  if(cashStart===null||cashEnd===null||Object.values(k).some(v=>cents(v)===null))return null;
  const cashDeltaCents=cashEnd-cashStart;
  // Difference before rounding: separate unattributed money from rounding.
  k.unclassifiedCash=m.cashAfterK-m.cashBeforeK-linesSum(k);
  if(Math.abs(k.unclassifiedCash)<1e-9)k.unclassifiedCash=0;
  const byFlowCents=Object.fromEntries(keys.map(key=>[key,cents(k[key])]));
  const roundingCents=cashDeltaCents-linesSum(byFlowCents);
  return {at:m.at,ledgerBeforeId:ledgerId(m.ledgerBeforeId)?m.ledgerBeforeId:null,ledgerAfterId:ledgerId(m.ledgerAfterId)?m.ledgerAfterId:null,cashStartCents:cashStart,cashEndCents:cashEnd,cashDeltaCents,byFlowCents,roundingCents,
   operatingContributionCents:sum(keys.filter(key=>!financial.has(key)).map(key=>byFlowCents[key])),
   debtCashCents:sum(["interestRevolving","interestTerm","debtPrincipal","debtCombined"].map(key=>byFlowCents[key])),
   debtDeltaCents:debtStart===null||debtEnd===null?null:debtEnd-debtStart,storageOpportunity:storageOpportunity(p,m),
   miningIndicative,miningSpotAlert,physical:Object.fromEntries(metrics.map(key=>[key,roundE(e[key])])),prices:{...samples,importEURPerMWh:Number.isFinite(p.importPrice)?p.importPrice:null,
    spotCeilEURPerMWh:Number.isFinite(p.spotProtection?.spotCeil)?p.spotProtection.spotCeil:null}};
 }
 function append(history,record){
  const old=Array.isArray(history)?history:[];
  if(!record||!Number.isSafeInteger(record.at))return old;
  return [...old.slice(-287).filter(r=>r?.at<record.at),record];
 }
 function window(history,at,expectedTicks,journal){
  const rows=[];
  // A gap is a real lack of history, not a zero-activity tick.
  for(let i=history.length-1;i>=0&&rows.length<expectedTicks;i--){
   const record=history[i];
   if(record?.at!==at-1-rows.length)break;
   rows.push(record);
  }
  const out={expectedTicks,observedTicks:rows.length,complete:rows.length===expectedTicks,throughTick:at};
  if(!rows.length)return {...out,fromTick:null,totals:null};
  const byFlowCents=zero(keys), physical=zero(metrics), sumField=key=>sum(rows.map(r=>number(r[key])));
  for(const row of rows){
   for(const key of keys)byFlowCents[key]+=number(row.byFlowCents[key]);
   for(const key of metrics)physical[key]+=number(row.physical[key]);
  }
  for(const key of metrics)physical[key]=roundE(physical[key]);
  const cashEndCents=rows[0].cashEndCents,cashStartCents=rows.at(-1).cashStartCents,cashDeltaCents=sumField("cashDeltaCents"),roundingCents=sumField("roundingCents");
  const betweenTicksForwardCents=forwardBetween(rows.slice(1).map((r,i)=>[r.ledgerAfterId,rows[i].ledgerBeforeId]),journal);
  return {...out,fromTick:rows.at(-1).at,
   totals:{cashEndCents,cashStartCents,cashDeltaCents,betweenTicksCashCents:cashEndCents-cashStartCents-cashDeltaCents,
    forward:summarizeForward(forwardFlows(byFlowCents)),betweenTicksForwardCents,
    miningIndicative:Object.fromEntries(["localCents","hostedCents","localLotTicks","hostedLotTicks"].map(k=>[k,sum(rows.map(r=>number(r.miningIndicative?.[k])))])),
    roundingCents,reconciliationCents:cashDeltaCents-linesSum(byFlowCents)-roundingCents,
    operatingContributionCents:sumField("operatingContributionCents"),debtCashCents:sumField("debtCashCents"),
    debtDeltaCents:rows.every(r=>r.debtDeltaCents!==null)?sumField("debtDeltaCents"):null,byFlowCents,physical}};
 }
 function bestRefinance(loans=[],banks=[],quote){
  let best=null;
  for(const l of loans??[]){
   if(!(l.balance>0)||!(l.rate>0)||l.lateSince!=null||l.collateral||l.restructuring||l.restructure)continue;
   for(const bank of banks){
    const q=quote(l.id,bank);
    if(!q?.ok||!q.canConfirm||!(q.rate<l.rate)||!(q.netGainCents>0)||best&&best.netGainCents>=q.netGainCents)continue;
    best={loanId:l.id,bank:q.bank,bankName:q.bankName,oldRate:l.rate,rate:q.rate,netGainCents:q.netGainCents,
     oldPaymentCents:q.oldPaymentCents,paymentCents:q.paymentCents,costCents:q.totalCents};
   }
  }
  return best;
 }
 function report(input,{at,refinance=null,ledgerRows,ledgerNext,cashK}={}){
  const history=Array.isArray(input)?input:[], validAt=Number.isSafeInteger(at);
  const last=validAt&&history.at(-1)?.at===at-1?history.at(-1):null;
  const journal=Array.isArray(ledgerRows)?new Map(ledgerRows.filter(r=>ledgerId(r?.id)).map(r=>[r.id,r])):null;
  const currentCashCents=cents(cashK);
  const immediate=validAt&&!last&&Array.isArray(ledgerRows)?ledgerRows.filter(row=>row.at===at&&forwardKey(row.label)):[];
  const afterLastTick=last&&currentCashCents!==null?{cashDeltaCents:currentCashCents-last.cashEndCents,
   forward:forwardBetween([[last.ledgerAfterId,ledgerNext]],journal)}:immediate.length?{
    cashDeltaCents:null,forward:summarizeForward(Object.fromEntries(forwardKeys.map(k=>[k,sum(immediate.filter(r=>forwardKey(r.label)===k).map(r=>cents(r.amount)??0))])))
   }:null;
  const lastTick=window(history,validAt?at:0,1,journal),lastHour=window(history,validAt?at:0,12,journal),lastDay=window(history,validAt?at:0,288,journal);
  const hour=lastHour.totals, indicators=[];
  const add=(id,level,value,unit,route)=>indicators.push({id,level,value,unit,route});
  if(hour?.operatingContributionCents<0)add("operationsCashLoss","warning",-hour.operatingContributionCents,"cents","bank");
  if(hour?.physical.publicDeficitMWh>1e-6)add("publicDeficit","critical",hour.physical.publicDeficitMWh,"MWh","grid");
  if(hour?.physical.ppaWithheldMWh>1e-6)add("ppaWithheld","warning",hour.physical.ppaWithheldMWh,"MWh","markets");
  if(last?.physical.spotPausedTicks)add("spotCeiling","warning",last.prices.importEURPerMWh,"EUR/MWh","grid");
  if(hour?.byFlowCents.storageSpotPurchase<0)add("storageSpotPurchase","info",-hour.byFlowCents.storageSpotPurchase,"cents","grid");
  const recent=lastHour.observedTicks?history.slice(-lastHour.observedTicks):[];
  const opportunity=recent.findLast(r=>r.storageOpportunity)?.storageOpportunity;
  const miningSpotAlert=recent.findLast(r=>r.miningSpotAlert)?.miningSpotAlert;
  if(miningSpotAlert)add("miningSpotAboveBreakEven","warning",miningSpotAlert.excessEURPerMWh,"EUR/MWh","mining");
  if(opportunity?.hypotheticalLossCents>0)add("storageSpotNegativeAtCurrentSale","warning",opportunity.hypotheticalLossCents,"cents","grid");
  if(hour?.physical.miningLocalMWh>0&&hour.byFlowCents.miningLocal<0)add("miningLocalCashLoss","warning",-hour.byFlowCents.miningLocal,"cents","mining");
  if(hour?.physical.miningHostedMWh>0&&hour.byFlowCents.miningHosted<0)add("miningHostedCashLoss","warning",-hour.byFlowCents.miningHosted,"cents","mining");
  if(last?.physical.simpleGasMWh>0&&last.prices.ccgtRateEURPerMWh<last.prices.simpleGasRateEURPerMWh)add("simpleGasDispatch","info",last.prices.simpleGasRateEURPerMWh-last.prices.ccgtRateEURPerMWh,"EUR/MWh","grid");
  if(refinance?.netGainCents>0&&refinance.rate<refinance.oldRate)add("refinance","info",refinance.netGainCents,"cents","bank");
  return {stepMinutes:5,lastTick,lastHour,lastDay,afterLastTick,lastPrices:last?.prices??null,storageOpportunity:opportunity??null,miningSpotAlert:miningSpotAlert??null,refinance,indicators};
 }
 return {tick,append,report,bestRefinance};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=DIAGNOSTIC;
