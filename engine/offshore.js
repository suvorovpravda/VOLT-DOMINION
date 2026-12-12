// Scenario parameters, not measured resource, bathymetry, prices or permits.
const offshoreSites=Object.freeze(Object.fromEntries([
 {id:'fos',geo:Object.freeze([4.95,43.13]),name:'Golfe de Fos',hub:'aix',shoreZone:1,port:'Fos-sur-Mer',depthM:32,km:30,cableLimitMW:66,portClass:'assemblage local',windMeanMS:8.8,windRangeMS:2.5,phase:0,maxUnits:4},
 {id:'var',geo:Object.freeze([6.20,42.81]),name:'Large du Var',hub:'aix',shoreZone:3,port:'Toulon',depthM:92,km:51,cableLimitMW:48,portClass:'renforcement du quai et remorquage',windMeanMS:9.3,windRangeMS:2.8,phase:78,maxUnits:5},
 {id:'provence',geo:Object.freeze([5.11,42.73]),name:'Provence profonde',hub:'aix',shoreZone:1,port:'Fos-sur-Mer',depthM:160,km:83,cableLimitMW:40,portClass:'base lourde et convoi maritime',windMeanMS:10.1,windRangeMS:2.7,phase:153,maxUnits:5},
].map(s=>[s.id,Object.freeze(s)])));
const offshoreFoundation=Object.freeze({
 fixed:Object.freeze({name:'Fondations posées',minM:10,maxM:60,machineCents:1350000000,extraPortCents:0}),
 floating:Object.freeze({name:'Fondations flottantes',minM:45,maxM:250,machineCents:2080000000,extraPortCents:175000000})
});
const offshoreSteps=Object.freeze(['award','port','windfarm','cable','commission']);
const offshoreDay=288, offshoreUnitMW=12;
function offshoreQuote(siteId,foundation,units){
 const site=Object.hasOwn(offshoreSites,siteId)?offshoreSites[siteId]:null,
  f=Object.hasOwn(offshoreFoundation,foundation)?offshoreFoundation[foundation]:null;
 if(!site||!f||!Number.isSafeInteger(units)||units<1||units>site.maxUnits)return {ok:false,reason:'Site, fondation ou nombre de machines invalide.'};
 if(site.depthM<f.minM||site.depthM>f.maxM)return {ok:false,reason:'Fondations incompatibles avec la profondeur simulée.'};
 const capacityMW=offshoreUnitMW*units, cableLossRate=0.017+site.km*0.0005;
 const basePortCents=120000000+site.km*900000,portSurchargeCents=f.extraPortCents+(site.depthM>120?75000000:0);
 const leg=(id,name,costCents,days)=>({id,name,costCents,ticks:days*offshoreDay});
 const steps=[
  leg('award','Dossier et instruction de concession',65000000+site.km*450000,15),
  leg('port','Base portuaire et logistique',basePortCents+portSurchargeCents,foundation==='floating'?24:14),
  leg('windfarm','Fondations et éoliennes',units*f.machineCents+site.depthM*1100000,32+units*7+(foundation==='floating'?14:0)),
  leg('cable','Câble marin et poste d’atterrage',125000000+site.km*28500000,14+Math.ceil(site.km/4)),
  leg('commission','Essais et mise en service',45000000+units*18000000,8)
 ];
 return {ok:true,site:site.id,siteName:site.name,shoreZone:site.shoreZone,foundation,foundationName:f.name,units,capacityMW,
  depthM:site.depthM,cableKm:site.km,cableLimitMW:site.cableLimitMW,cableLossRate,port:site.port,portClass:site.portClass,
  basePortCents,portSurchargeCents,navalBase:{name:site.port,logistics:site.portClass,baseCents:basePortCents,surchargeCents:portSurchargeCents},
  maintenanceCentsPerHour:4200+units*(foundation==='floating'?12500:9100)+site.km*95,windMeanMS:site.windMeanMS,windRangeMS:site.windRangeMS,
  steps,totalCents:steps.reduce((a,x)=>a+x.costCents,0),totalTicks:steps.reduce((a,x)=>a+x.ticks,0)};
}
function offshoreWind(site,t,coastMS){
 // Deterministic scenario curve, no randomness and no use of wall time.
 const regional=Number.isFinite(coastMS)?Math.max(-5,Math.min(5,coastMS-7))*.45:0;
 return Math.max(0,site.windMeanMS+site.windRangeMS*(.72*Math.sin((t+site.phase)*Math.PI/144)+.28*Math.sin((t+site.phase)*Math.PI/37))+regional);
}
function offshorePower(q,windMS){
 if(!q?.ok||!Number.isFinite(windMS)||windMS<3||windMS>=25)return {grossMW:0,lossMW:0,curtailedMW:0,offeredMW:0};
 const ratio=windMS>=12?1:(windMS**3-27)/(12**3-27);
 const grossMW=q.capacityMW*ratio, shoreMW=grossMW*(1-q.cableLossRate), offeredMW=Math.min(q.cableLimitMW,shoreMW);
 return {grossMW,lossMW:grossMW-shoreMW,curtailedMW:shoreMW-offeredMW,offeredMW};
}
