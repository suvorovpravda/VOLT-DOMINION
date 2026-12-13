"use strict";
// Game balance only. Every flow below is expressed in MW or MWh per simulated
// step. Prices are fictional game prices; no project, engineering or contract advice.
const MIX7=(()=>{
 const F=Number.isFinite,EPS=1e-9,STEPS_PER_DAY=288;
 const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
 const bounded=(x,max=Infinity)=>F(x)?clamp(x,0,max):0;
 const tickOK=t=>Number.isSafeInteger(t)&&t>=0&&t<1e10;
 const spec=x=>Object.freeze({cap:0,capHeatMW:0,capGasMW:0,stockCapacityMWh:0,...x});
 const specs=Object.freeze({
  biomass_chp:spec({name:"Cogénération biomasse · Bois de Crau",cap:12,capHeatMW:20,cost:64500,days:380,up:.083,site:"land",stockCapacityMWh:8000,
   purchaseEURPerMWh:27,electricalYield:.29,heatYield:.47,hint:"12 MW électriques et chaleur récupérable. Combustible acheté, chaleur limitée par le débouché local."}),
  biomethane:spec({name:"Unité de biométhane · Arc agricole",capGasMW:8,cost:32500,days:320,up:.058,site:"land",stockCapacityMWh:4200,
   purchaseEURPerMWh:19,gasYield:.64,hint:"Injection physique jusqu’à 8 MW PCI dans un dépôt aval disposant de capacité. Pas d’encaissement à l’injection."}),
  geothermal:spec({name:"Géothermie directe · Source profonde",capHeatMW:17,cost:71000,days:540,up:.065,site:"geothermal",
   hint:"Chaleur directe sur ressource locale confirmée. Les auxiliaires consomment de l’électricité ; pas de production électrique."}),
  geo_power:spec({name:"Géothermie électrique · Boucle profonde",cap:9,cost:92000,days:670,up:.09,site:"geothermal",efficiency:.16,
   hint:"Palier électrique conditionné à une ressource simulée. Les valeurs sont propres au jeu."}),
  thalasso:spec({name:"Thalassothermie · Boucle de littoral",capHeatMW:13,cost:41000,days:320,up:.064,site:"coastal",
   hint:"Chaleur de l’eau de mer, sur littoral. Le débit thermique dépend de la demande et de l’électricité disponible."}),
  tidal:spec({name:"Marémotrice · Bassin à marée",cap:45,cost:214000,days:1100,up:.17,site:"estuary",efficiency:.78,
   hint:"Uniquement sur un estuaire fictif à marées exploitables ; production périodique et coupure d’exploitation en forte tempête."}),
  hydrokinetic:spec({name:"Hydrolienne · Courant exploitable",cap:6,cost:37500,days:420,up:.072,site:"current",efficiency:.66,
   hint:"Courant marin ou fluvial, puissance variable avec le courant et arrêt en période de calme."}),
  tandem_demo:spec({name:"Démonstrateur tandem pérovskite-silicium",cap:.9,cost:2300,days:115,up:.012,site:"land",efficiency:.24,demonstration:true,
   hint:"Démonstrateur expérimental limité à 0,9 MW. Rien la nuit ; pas de rendement financier garanti."})
 });
 const key=a=>{const k=a?.kind??a?.k;return Object.hasOwn(specs,k)?k:null;};
 const siteBool=(s,k)=>s?.[k]===true;
 function siting(kind,site){
  const deny=reason=>({ok:false,reason});
  if(!Object.hasOwn(specs,kind))return deny("Filière inconnue.");
  const s=specs[kind];
  const coast=siteBool(site,"coastal"),estuary=siteBool(site,"estuary"),river=siteBool(site,"river"),current=siteBool(site,"tidalCurrent")||estuary;
  if(s.site==="coastal"&&!coast)return deny("Littoral requis pour cette boucle d’eau de mer.");
  if(s.site==="estuary"&&!(coast&&estuary))return deny("Estuaire à marées exploitables requis ; un littoral seul ne suffit pas.");
  if(s.site==="current"&&!(river||coast&&current))return deny("Un courant fluvial répertorié ou un site de courant marin est nécessaire.");
  if(s.site==="geothermal"&&!siteBool(site,"geothermal"))return deny("Ressource géothermique confirmée requise.");
  return {ok:true,reason:null};
 }
 const stock=(asset,k)=>bounded(asset.stockMWh,specs[k].stockCapacityMWh);
 const sequence=asset=>Number.isSafeInteger(asset.stockSerial)&&asset.stockSerial>=0&&asset.stockSerial<1e9?asset.stockSerial:0;
 function stockQuote(asset,{tick,amountMWh}={}){
  const k=key(asset),s=k&&specs[k],week=7*STEPS_PER_DAY;
  if(!s?.stockCapacityMWh||!tickOK(tick)||!Number.isSafeInteger(asset.id)||asset.id<1)return {ok:false,reason:"Ce site n’achète pas de stock."};
  if(!Number.isSafeInteger(amountMWh)||amountMWh<1||amountMWh>Math.floor(s.stockCapacityMWh-stock(asset,k)+EPS))
   return {ok:false,reason:"Quantité hors capacité du silo ou du stock d’intrants."};
  const period=Math.floor(tick/week),unitCostCents=Math.round(s.purchaseEURPerMWh*100*(1+.13*Math.sin(period*.87)));
  return {ok:true,kind:k,amountMWh,unitCostCents,costCents:unitCostCents*amountMWh,expiresAt:(period+1)*week,
   token:["fm7",asset.id,k,sequence(asset),period,amountMWh,unitCostCents].join(":")};
 }
 function confirmStock(asset,{tick,amountMWh,token}={}){
  const q=stockQuote(asset,{tick,amountMWh});
  if(!q.ok||token!==q.token)return {ok:false,reason:q.ok?"Devis de stock modifié ou déjà utilisé ; aucun débit.":q.reason};
  return {ok:true,amountMWh:q.amountMWh,costCents:q.costCents,
   next:{...asset,stockMWh:stock(asset,q.kind)+amountMWh,stockSerial:sequence(asset)+1}};
 }
 function preview(asset,{tick,stepHours,available,site,temperatureC,sourceTemperatureC,flowFactor,solarFactor,
  heatDemandMW,electricInputLimitMW,gasHeadroomMWh,stormFactor}={}){
  const kind=key(asset);if(!kind)return null;
  const s=specs[kind], siteStatus=siting(kind,site), dt=F(stepHours)&&stepHours>0&&stepHours<=1?stepHours:0;
  const p={kind,id:asset.id,tick,stepHours:dt,outputMW:0,heatMWh:0,gasMWh:0,electricInputMWh:0,stockUseMWh:0,sourceMWh:0,
   status:"off",siteStatus,nominalMW:s.cap,stockMWh:stock(asset,kind),cop:null,demonstration:!!s.demonstration};
  if(!dt||!tickOK(tick)||available!==true)return p;
  if(!siteStatus.ok)return {...p,status:"site-blocked"};
  const heatCap=Math.min(s.capHeatMW,bounded(heatDemandMW))*dt;
  switch(kind){
   case "biomass_chp":{
    const fuel=Math.min(p.stockMWh,s.cap/s.electricalYield*dt);
    return {...p,stockUseMWh:fuel,outputMW:fuel*s.electricalYield/dt,heatMWh:Math.min(heatCap,fuel*s.heatYield),
     status:fuel>EPS?"ready":"stock-empty"};
   }
   case "biomethane":{
    const gas=Math.min(p.stockMWh*s.gasYield,s.capGasMW*dt,bounded(gasHeadroomMWh));
    return {...p,gasMWh:gas,stockUseMWh:gas/s.gasYield,status:p.stockMWh<=EPS?"stock-empty":gas<=EPS?"gas-network-full":"ready"};
   }
   case "geo_power":{
    const outputMW=s.cap*(.85+.15*bounded(flowFactor,1));
    return {...p,outputMW,sourceMWh:outputMW*dt/s.efficiency,status:"ready"};
   }
   case "thalasso":case "geothermal":{
    const geothermal=kind==="geothermal", season=.89+.11*Math.cos(2*Math.PI*(tick/STEPS_PER_DAY-15)/365.25);
    const sea=F(sourceTemperatureC)?sourceTemperatureC:12+6*Math.sin(2*Math.PI*(tick/STEPS_PER_DAY-113)/365.25);
    const cop=geothermal?11:clamp(3.35+(sea-12)*.065+((F(temperatureC)?temperatureC:10)-10)*.035,2.3,4.7);
    const supplyFactor=geothermal?season*(.7+.3*bounded(flowFactor,1)):clamp(.87+(sea-11)*.012,.65,1);
    const electricity=bounded(electricInputLimitMW)*dt;
    const heat=Math.min(heatCap, s.capHeatMW*dt*supplyFactor,electricity*cop),input=heat/cop;
    return {...p,heatMWh:heat,electricInputMWh:input,sourceMWh:heat-input,cop,
     status:heat>EPS?"ready":heatCap>EPS?"heat-no-electricity":"heat-no-demand"};
   }
   case "tidal":case "hydrokinetic":{
    const coast=siteBool(site,"coastal");
    // Simulation tidal envelope: alternate phases and a spring/neap amplitude;
    // no inference about any actual coastline, tidal table or siting.
    const phase=F(site?.phase)?site.phase:0;
    const astro=Math.abs(Math.sin(2*Math.PI*(tick/149+phase)));
    const spring=.78+.22*Math.cos(2*Math.PI*(tick/(STEPS_PER_DAY*14.77)+phase));
    const riverFlow=bounded(flowFactor,1);
    const flow=kind==="tidal"||(coast&&!(siteBool(site,"river")))?astro*spring:riverFlow;
    const seasonal=.91+.09*Math.cos(2*Math.PI*(tick/STEPS_PER_DAY-22)/365.25);
    const storm=bounded(stormFactor,1);
    const mode=kind==="tidal"?Math.max(0,(flow-.12)/.88)**1.4:Math.max(0,(flow-.1)/.9)**3;
    const factor=mode*seasonal*(storm>=.9?0:1-storm*.48);
    const outputMW=s.cap*clamp(factor,0,1);
    return {...p,outputMW,sourceMWh:outputMW*dt/s.efficiency,tideFactor:flow,
     status:storm>=.9?"marine-pause":outputMW>EPS?"ready":"slack-water"};
   }
   case "tandem_demo":{
    const solar=bounded(solarFactor,1), heat=F(temperatureC)?temperatureC:20;
    const aging=clamp(1-Math.max(0,tick-(tickOK(asset.onlineAt)?asset.onlineAt:tick))/(STEPS_PER_DAY*365.25)*.025,.65,1);
    const outputMW=s.cap*solar*aging*clamp(1-Math.max(0,heat-25)*.004,.75,1);
    return {...p,outputMW,sourceMWh:outputMW*dt/s.efficiency,
     status:outputMW>EPS?"demo-ready":"no-sun"};
   }
  }
 }
 function settle(asset,plan,reading={}){
  const k=key(asset),dt=plan?.stepHours,
   zero={next:asset,usedStockMWh:0,generatedMWh:0,heatDeliveredMWh:0,gasInjectedMWh:0,electricInputMWh:0,sourceMWh:0,lossMWh:0};
  if(!k||plan?.kind!==k||plan.id!==asset.id||!tickOK(plan.tick)||!F(dt)||dt<=0||dt>1
    ||(tickOK(asset.mixedThroughTick)&&asset.mixedThroughTick>=plan.tick))return zero;
  const s=specs[k], availStock=stock(asset,k);
  let usedStockMWh=0,generatedMWh=bounded(reading.actualOutputMW,bounded(plan.outputMW))*dt,
   heatDeliveredMWh=0,gasInjectedMWh=0,electricInputMWh=0,sourceMWh=0,lossMWh=0;
  if(k==="biomass_chp"){
   usedStockMWh=Math.min(availStock,generatedMWh/s.electricalYield);
   generatedMWh=usedStockMWh*s.electricalYield;
   heatDeliveredMWh=Math.min(usedStockMWh*s.heatYield,bounded(plan.heatMWh),bounded(reading.acceptedHeatMWh));
   lossMWh=Math.max(0,usedStockMWh-generatedMWh-heatDeliveredMWh);
  }else if(k==="biomethane"){
   gasInjectedMWh=Math.min(availStock*s.gasYield,bounded(plan.gasMWh),bounded(reading.acceptedGasMWh));
   usedStockMWh=gasInjectedMWh/s.gasYield;
   lossMWh=Math.max(0,usedStockMWh-gasInjectedMWh);
  }else if(k==="geothermal"||k==="thalasso"){
   const cop=F(plan.cop)&&plan.cop>=1?plan.cop:1;
   const permittedElectric=bounded(reading.actualElectricInputMWh,bounded(plan.electricInputMWh));
   heatDeliveredMWh=Math.min(bounded(plan.heatMWh),bounded(reading.acceptedHeatMWh),permittedElectric*cop);
   electricInputMWh=heatDeliveredMWh/cop;
   sourceMWh=Math.max(0,heatDeliveredMWh-electricInputMWh);
  }else if(F(s.efficiency)&&s.efficiency>0){
   sourceMWh=generatedMWh/s.efficiency;lossMWh=Math.max(0,sourceMWh-generatedMWh);
  }
  return {next:{...asset,stockMWh:Math.max(0,availStock-usedStockMWh),mixedThroughTick:plan.tick},
   usedStockMWh,generatedMWh,heatDeliveredMWh,gasInjectedMWh,electricInputMWh,sourceMWh,lossMWh};
 }
 return Object.freeze({specs,key,siting,stockQuote,confirmStock,preview,settle});
})();
