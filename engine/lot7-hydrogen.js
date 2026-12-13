// Civil grid-simulation model. Figures are gameplay assumptions, not plant designs.
// Electrical flows use MW/MWh; every hydrogen amount uses the lower heating value (PCI).
const H2_ADV=(()=>{
 const MWH_PER_TONNE=100/3, MAX_UNITS=8;
 const specs=Object.freeze({
  electrolyser:Object.freeze({label:"Électrolyseur industriel",powerMW:50,efficiency:.68,costK:59000,hours:360}),
  cavern:Object.freeze({label:"Stockage salin",capacityMWh:15000,throughputMWhPerHour:65,lossPerDay:.00015,costK:45000,hours:480}),
  reconverter:Object.freeze({label:"Reconversion électrique H₂",powerMW:30,efficiency:.48,costK:46000,hours:336})
 });
 const unitKeys=Object.keys(specs), chargeModes=["off","surplus","market"], dischargeModes=["off","backup","price","auto"];
 const flowKeys=[
  "inputMWh","greenInputMWh","otherInputMWh",
  "producedMWh","greenProducedMWh","otherProducedMWh","electrolysisLossMWh",
  "leakedMWh","greenLeakedMWh","otherLeakedMWh",
  "usedMWh","greenUsedMWh","otherUsedMWh","outputMWh","greenOutputMWh","otherOutputMWh","reconversionLossMWh"
 ];
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const bounded=(x,fallback,a,b)=>Number.isFinite(x)?clamp(x,a,b):fallback;
 const amount=x=>Number.isFinite(x)?Math.max(0,x):0;
 const revision=h=>Number.isSafeInteger(h?.revision)&&h.revision>=0?h.revision:0;
 const count=(h,k)=>Math.floor(bounded(h?.units?.[k],0,0,MAX_UNITS));
 const capacity=h=>count(h,"cavern")*specs.cavern.capacityMWh;
 const toTonnes=mwh=>amount(mwh)/MWH_PER_TONNE,fromTonnes=tonnes=>amount(tonnes)*MWH_PER_TONNE;
 function create(z){
  return {z,units:{electrolyser:0,cavern:0,reconverter:0},greenMWh:0,otherMWh:0,
   chargeMode:"off",dischargeMode:"off",buyMaxEUR:45,sellMinEUR:140,reservePct:15,revision:0,metrics:{}};
 }
 function inventory(h){
  const cap=capacity(h), green=bounded(h?.greenMWh,0,0,cap), other=bounded(h?.otherMWh,0,0,cap-green);
  return {capacityMWh:cap,greenMWh:green,otherMWh:other,stockMWh:green+other,stockTonnes:toTonnes(green+other),
   greenTonnes:toTonnes(green),otherTonnes:toTonnes(other)};
 }
 function plan(h,{dt=5/60,surplusMW=0,renewableSurplusMW=0,spotEUR=null,deficitMW=0}={}){
  const stock=inventory(h), e=count(h,"electrolyser"), c=count(h,"cavern"), g=count(h,"reconverter");
  dt=bounded(dt,0,0,24);
  const chargeMode=chargeModes.includes(h?.chargeMode)?h.chargeMode:"off";
  const dischargeMode=dischargeModes.includes(h?.dischargeMode)?h.dischargeMode:"off";
  const buyMaxEUR=bounded(h?.buyMaxEUR,45,-500,5000),sellMinEUR=bounded(h?.sellMinEUR,140,-500,5000);
  const reservePct=bounded(h?.reservePct,15,0,100);
  const reserveMWh=stock.capacityMWh*reservePct/100;
  const backup=["backup","auto"].includes(dischargeMode)&&amount(deficitMW)>0;
  const price=["price","auto"].includes(dischargeMode)&&Number.isFinite(spotEUR)&&spotEUR>=sellMinEUR;
  const allowMarketCharge=chargeMode==="market"&&Number.isFinite(spotEUR)&&spotEUR<=buyMaxEUR&&amount(deficitMW)===0;
  // Continuous daily fractional leakage, independent of tick size and flow; losses are proportionate.
  const leakFraction=-Math.expm1(Math.log1p(-specs.cavern.lossPerDay)*dt/24);
  const greenLeakMWh=stock.greenMWh*leakFraction, otherLeakMWh=stock.otherMWh*leakFraction;
  const lostMWh=greenLeakMWh+otherLeakMWh, remainingMWh=stock.stockMWh-lostMWh;
  const throughput=c*specs.cavern.throughputMWhPerHour;
  const discharge=dt&&c&&g&&(backup||price)?Math.max(0,Math.min(
   g*specs.reconverter.powerMW,throughput*specs.reconverter.efficiency,
   (remainingMWh-reserveMWh)*specs.reconverter.efficiency/dt,price?Infinity:amount(deficitMW))):0;
  const charge=dt&&c&&e&&discharge===0&&chargeMode!=="off"?Math.max(0,Math.min(
   e*specs.electrolyser.powerMW,throughput/specs.electrolyser.efficiency,
   (stock.capacityMWh-remainingMWh)/dt/specs.electrolyser.efficiency,allowMarketCharge?Infinity:amount(surplusMW))):0;
  return {...stock,dt,z:h?.z,revision:revision(h),greenLeakMWh,otherLeakMWh,lostMWh,remainingMWh,reserveMWh,reservePct,
   allowMarketCharge,buyMaxEUR,sellMinEUR,reason:discharge>0?(backup?"backup":"price"):charge>0?(allowMarketCharge?"market":"surplus"):"idle",
   direction:discharge>0?"discharge":charge>0?"charge":"idle",maxChargeMW:charge,maxDischargeMW:discharge,
   greenChargeMW:Math.min(charge,amount(surplusMW),amount(renewableSurplusMW))};
 }
 function apply(h,p,{chargeMW=0,greenChargeMW=0,dischargeMW=0}={}){
  if(!p||p.z!==h?.z||p.revision!==revision(h))
   return {hub:h,flow:{stale:true,chargeMW:0,dischargeMW:0,...Object.fromEntries(flowKeys.map(k=>[k,0]))}};
  const actualCharge=p.direction==="charge"?Math.min(amount(chargeMW),p.maxChargeMW):0;
  const actualDischarge=p.direction==="discharge"?Math.min(amount(dischargeMW),p.maxDischargeMW):0;
  // Cheap imported power is never counted as certified. The allocator must pass the
  // actual renewable surplus that is physically assigned and not claimed elsewhere.
  const inputMWh=actualCharge*p.dt,greenInputMWh=Math.min(actualCharge,p.greenChargeMW,amount(greenChargeMW))*p.dt;
  const otherInputMWh=inputMWh-greenInputMWh;
  const greenProducedMWh=greenInputMWh*specs.electrolyser.efficiency;
  const otherProducedMWh=otherInputMWh*specs.electrolyser.efficiency;
  const producedMWh=greenProducedMWh+otherProducedMWh,outputMWh=actualDischarge*p.dt;
  const usedMWh=Math.min(p.remainingMWh,outputMWh/specs.reconverter.efficiency);
  const greenAfterLoss=p.greenMWh-p.greenLeakMWh,otherAfterLoss=p.otherMWh-p.otherLeakMWh;
  // Mixed stock is drawn pro rata; no earmarked green energy can be claimed from a non-green input.
  const greenUsedMWh=p.remainingMWh>0?usedMWh*greenAfterLoss/p.remainingMWh:0;
  const otherUsedMWh=usedMWh-greenUsedMWh;
  const greenOutputMWh=greenUsedMWh*specs.reconverter.efficiency;
  const flow={chargeMW:actualCharge,dischargeMW:actualDischarge,inputMWh,greenInputMWh,otherInputMWh,
   producedMWh,greenProducedMWh,otherProducedMWh,electrolysisLossMWh:inputMWh-producedMWh,
   leakedMWh:p.lostMWh,greenLeakedMWh:p.greenLeakMWh,otherLeakedMWh:p.otherLeakMWh,
   usedMWh,greenUsedMWh,otherUsedMWh,outputMWh,greenOutputMWh,otherOutputMWh:outputMWh-greenOutputMWh,
   reconversionLossMWh:usedMWh-outputMWh,producedTonnes:toTonnes(producedMWh),usedTonnes:toTonnes(usedMWh)};
  const metrics=Object.fromEntries(flowKeys.map(k=>[k,amount(h.metrics?.[k])+flow[k]]));
  const hub={...h,revision:revision(h)+1,greenMWh:Math.max(0,greenAfterLoss+greenProducedMWh-greenUsedMWh),
   otherMWh:Math.max(0,otherAfterLoss+otherProducedMWh-otherUsedMWh),metrics};
  return {hub,flow};
 }
 return Object.freeze({specs,MAX_UNITS,unitKeys:Object.freeze(unitKeys),chargeModes:Object.freeze(chargeModes),
  dischargeModes:Object.freeze(dischargeModes),MWH_PER_TONNE,create,capacity,inventory,toTonnes,fromTonnes,plan,apply});
})();
