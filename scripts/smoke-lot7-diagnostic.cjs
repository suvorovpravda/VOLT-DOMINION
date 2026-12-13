const assert=require("node:assert/strict");
const D=require("../engine/diagnostic.js");
const h=1/12, plants=[{id:1,k:"gas"},{id:2,k:"ccgt"}], fleet=[{id:3,host:"local"},{id:4,host:"outside"}];
const p={sold:5/6,shortage:4,client:{critical:{unserved:2}},ppa:{deliveredMW:2,revenueCents:1600,penaltyCents:1800,rows:[{withheldMWh:1/12}]},
 fine:.04,ccgtMarginal:90,marginal:126,powers:{1:4,2:8},fuelBreakdown:{gasMarket:(4*126+8*90)*h/1000,oilMarket:.019,
 gasStock:-.023,oilStock:-.001,carbonDeducted:-.004,importSpot:.1,importFixed:.012},carbonCost:.009,
 imported:14,fixedMW:2,importPrice:100,powerPrice:88,spot:3,charged:4,discharged:2,chargeImports:3,
 legacyMW:1,legacyImport:0,mineMW:3,fleetIsolated:0,fleetRemote:4,mineImport:2,chia:{kw:120,buy:.06},miningFiat:.01,fleetSales:.03,
 fleetCosts:.024,fleetHostedFees:.005,overhead:.044,hqFees:.011,auxFees:.002,flexCost:.003,compute:{service:.005},interest:.002,
 batteries:[{id:50,importMW:3,rte:.8,sources:[{id:0,mw:2.7,price:100}]}],spotProtection:{paused:true,spotCeil:95},fleetRows:[
  {id:3,grid:true,mw:3,bought:2,breakeven:70,valuePerHour:90,runningCostPerHour:120,importCostHour:84,soldEURStep:10},
  {id:4,mw:4,valuePerHour:360,runningCostPerHour:288,importCostHour:0,soldEURStep:20}
 ]};
const expectedOperating=p.sold*.105+p.ppa.revenueCents/1e5-p.ppa.penaltyCents/1e5-p.fine+p.spot*h*p.powerPrice/1000+p.miningFiat+p.fleetSales-
 Object.values(p.fuelBreakdown).reduce((a,b)=>a+b,0)-p.carbonCost-p.overhead-p.hqFees-p.auxFees-p.flexCost-p.compute.service;
const postings=[{label:"Prêt #1 · intérêts prélevés",amount:-11},{label:"Prêt #1 · capital remboursé",amount:-150},
 {label:"Chia (XCH) · vente programmée · ferme nº 1",amount:.21},{label:"Prime · objectif",amount:.123456}];
const tickCash=expectedOperating-p.interest+postings.reduce((n,x)=>n+x.amount,0);
const meta={stepHours:h,at:100,storageWearReferenceEURPerMWh:10,plants,fleet,legacyWorkingEURPerMWh:7,cashBeforeK:10000.000003,cashAfterK:10000.000003+tickCash,
 debtBeforeK:1200,debtAfterK:1050,ledgerRows:postings};
const original=JSON.stringify({p,meta});
const r=D.tick(p,meta), flow=r.byFlowCents;
assert.equal(JSON.stringify({p,meta}),original);
assert.equal(flow.ccgtDispatch,-6000);assert.equal(flow.simpleGasDispatch,-4200);assert.equal(flow.otherGasDispatch,0);
assert.equal(flow.ppaSales,1600);assert.equal(flow.ppaPenalties,-1800);assert.equal(flow.storageSpotPurchase,-2500);
assert.equal(flow.miningHosted,-400);assert.equal(flow.interestTerm,-1100000);assert.equal(flow.debtPrincipal,-15000000);
assert.equal(r.debtCashCents,-16100200);assert.equal(r.debtDeltaCents,-15000000);assert.equal(flow.otherJournal,12346);
assert.equal(flow.unclassifiedCash,0);assert.equal(r.cashDeltaCents,Object.values(flow).reduce((a,b)=>a+b,0)+r.roundingCents);
assert.equal(r.physical.publicDeficitMWh,.333333);assert.equal(r.physical.ppaWithheldMWh,.083333);
const one=D.report(Object.freeze([r]),{at:101});
assert.equal(one.lastHour.observedTicks,1);assert.equal(one.lastHour.complete,false);assert.equal(one.lastTick.complete,true);
assert.equal(one.storageOpportunity.hypotheticalLossCents,1096);
assert.equal(one.miningSpotAlert.excessEURPerMWh,30);
assert.equal(one.lastHour.totals.miningIndicative.localCents,-250);
assert.equal(one.lastHour.totals.miningIndicative.hostedCents,600);
assert.equal(one.storageOpportunity.positions[0].breakEvenSaleEURPerMWh,148.888889);
assert.equal(one.storageOpportunity.positions[0].recoverableAtBatteryMWh,.18);
assert.equal(one.storageOpportunity.unknownMWh,0);
const noRate=D.tick({...p,batteries:[{...p.batteries[0],rte:null}]},meta);
assert.equal(noRate.storageOpportunity.hypotheticalLossCents,null);
assert.equal(noRate.storageOpportunity.unknownMWh,.25);
assert.equal(noRate.byFlowCents.storageSpotPurchase,-2500);
assert.equal(one.lastDay.totals.reconciliationCents,0);assert.equal(one.lastDay.totals.betweenTicksCashCents,0);
for(const key of ["publicDeficit","ppaWithheld","spotCeiling","storageSpotPurchase","storageSpotNegativeAtCurrentSale","miningHostedCashLoss","simpleGasDispatch"])assert(one.indicators.some(x=>x.id===key));
assert.equal(D.report([], {at:101}).lastDay.totals,null);assert.equal(D.report([r], {at:102}).lastHour.totals,null);
const r3=D.tick(p,{...meta,at:102,cashAfterK:meta.cashAfterK+.04});
const gap=D.report([r,r3],{at:103});assert.equal(gap.lastHour.observedTicks,1);assert.equal(gap.lastHour.totals.byFlowCents.unclassifiedCash,4000);
let history=[];
for(let at=0;at<4096;at++){
 const before=20000+at*tickCash+(at>=4084?.01:0);
 history=D.append(history,D.tick(p,{...meta,at,cashBeforeK:before,cashAfterK:before+tickCash}));
}
const long=D.report(history,{at:4096});assert.equal(history.length,288);assert.equal(history[0].at,3808);
assert.equal(long.lastDay.complete,true);assert.equal(long.lastHour.complete,true);
assert.equal(long.lastHour.totals.betweenTicksCashCents,0);assert.equal(long.lastDay.totals.betweenTicksCashCents,1000);
assert.equal(long.lastDay.totals.reconciliationCents,0);
const loans=[{id:2,balance:1200,rate:.11},{id:3,balance:1,rate:.25,collateral:{}},{id:4,balance:10,rate:.2}];
const offers={a:{ok:true,canConfirm:true,netGainCents:4,rate:.04},b:{ok:true,canConfirm:false,netGainCents:100,rate:.03},
 c:{ok:true,canConfirm:true,netGainCents:200,rate:.11},d:{ok:true,canConfirm:true,netGainCents:0,rate:.03}};
const quote=(id,bank)=>id===2?{...offers[bank],bank}:id===3?{...offers.a,bank,netGainCents:1000}:null;
assert.equal(D.bestRefinance(loans,["b","c","d"],quote),null);
const offer=D.bestRefinance(loans,["a","b","c","d"],quote);
assert.equal(offer.bank,"a");assert.equal(offer.loanId,2);
assert(D.report([], {at:101,refinance:offer}).indicators.some(x=>x.id==="refinance"));
console.log("Diagnostic 4096 ticks · 288 retenus · rapprochement exact · historique lacunaire explicite · offre refinançable vérifiée");

// Forward settlements are derivative P&L, distinct from physical operating
// contribution; margin collateral is not income. In-flight marks never enter.
const forwardJournal=[
 {id:11,label:"À terme électricité · règlement · position 17",amount:.02563},
 {id:12,label:"À terme gaz · règlement",amount:-.00401},
 {id:13,label:"À terme · retour de garantie",amount:.2},
 {id:14,label:"À terme électricité · dénouement",amount:.01234},
 {id:15,label:"À terme · dépôt de garantie",amount:-.55},
 {id:16,label:"À terme gaz · dénouement",amount:-.04123},
 {id:17,label:"À terme · retour de garantie",amount:.05},
 {id:18,label:"À terme · dépôt de garantie",amount:-.75},
 {id:19,label:"Achat autre",amount:-.02}
];
const forSum=(first,last)=>forwardJournal.slice(first,last).reduce((sum,row)=>sum+row.amount,0);
const c21=D.tick({...p,forwardUnrealizedCents:90e6},{...meta,at:100,ledgerBeforeId:10,ledgerAfterId:13,ledgerRows:[...postings,...forwardJournal.slice(0,3)],
 cashAfterK:meta.cashAfterK+forSum(0,3)});
const c22Begin=meta.cashAfterK+forSum(0,5);
const c22=D.tick(p,{...meta,at:101,ledgerBeforeId:15,ledgerAfterId:17,ledgerRows:[...postings,...forwardJournal.slice(5,7)],
 cashBeforeK:c22Begin,cashAfterK:c22Begin+tickCash+forSum(5,7)});
const c23Cash=c22Begin+tickCash+forSum(5,9);
const fwd=D.report([c21,c22],{at:102,cashK:c23Cash,ledgerNext:19,ledgerRows:forwardJournal});
const aggregate=fwd.lastHour.totals;
assert.equal(c21.operatingContributionCents,r.operatingContributionCents);
assert.equal(c22.operatingContributionCents,r.operatingContributionCents);
assert.equal(aggregate.forward.byFlowCents.forwardElectricitySettlement,2563);
assert.equal(aggregate.forward.byFlowCents.forwardGasSettlement,-401);
assert.equal(aggregate.forward.byFlowCents.forwardGasClose,-4123);
assert.equal(aggregate.forward.realizedCents,-1961);
assert.equal(aggregate.forward.marginNetCents,25000);
assert.equal(aggregate.betweenTicksCashCents,-53766);
assert.equal(aggregate.betweenTicksForwardCents.realizedCents,1234);
assert.equal(aggregate.betweenTicksForwardCents.marginNetCents,-55000);
assert.equal(aggregate.byFlowCents.unclassifiedCash,0);
assert.equal(aggregate.reconciliationCents,0);
assert.equal(fwd.afterLastTick.cashDeltaCents,-77000);
assert.equal(fwd.afterLastTick.forward.realizedCents,0);
assert.equal(fwd.afterLastTick.forward.marginNetCents,-75000);
const incomplete=D.report([c21,c22],{at:102,cashK:c23Cash,ledgerNext:19,ledgerRows:forwardJournal.filter(row=>![14,19].includes(row.id))});
assert.equal(incomplete.lastHour.totals.betweenTicksForwardCents,null);
assert.equal(incomplete.afterLastTick.forward,null);
assert.equal(incomplete.lastHour.totals.betweenTicksCashCents,-53766);
assert.equal(D.report([r,c22],{at:102,cashK:c23Cash,ledgerNext:19,ledgerRows:forwardJournal}).lastHour.totals.betweenTicksForwardCents,null);
console.log("Terme · règlements/dénouements ventilés · garanties hors marge · actions entre ticks isolées · registre tronqué non estimé");
