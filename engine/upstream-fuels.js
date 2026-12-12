// Game calibration, not measurements. Volumes are integer milli-units of the
// relevant market unit: equivalent barrels (oil) or equivalent MWh PCI (gas).
const UPSTREAM_FUELS=(()=>{
 const formations=Object.freeze({
  oil:Object.freeze({label:"Bassin côtier pétrolier",unit:"baril",output:"Fioul",logistics:"Évacuation portuaire",capex:360000000,ticks:864,extract:4800,treat:4000,haul:3200,rawCap:96000,productCap:64000,yieldPermille:800,extractCost:1520,treatCost:830,haulCost:410,incidentCost:4200000,repairTicks:36}),
  gas:Object.freeze({label:"Bassin côtier gazier",unit:"MWh PCI",output:"Gaz naturel",logistics:"Évacuation par pipeline",capex:290000000,ticks:720,extract:18000,treat:16000,haul:15000,rawCap:360000,productCap:300000,yieldPermille:900,extractCost:410,treatCost:260,haulCost:170,incidentCost:2850000,repairTicks:24})
 });
 const spec=f=>Object.hasOwn(formations,f)?formations[f]:null;
 const quote=(f,z)=>{const d=spec(f);return d&&Number.isSafeInteger(z)&&z>=0?{ok:true,formation:f,z,label:d.label,unit:d.unit,output:d.output,logistics:d.logistics,capexCents:d.capex,ticks:d.ticks,yieldPermille:d.yieldPermille,
  extractMilliPerTick:d.extract,treatMilliPerTick:d.treat,haulMilliPerTick:d.haul,rawCapacityMilli:d.rawCap,productCapacityMilli:d.productCap,
  extractionCentsPerUnit:d.extractCost,treatmentCentsPerUnit:d.treatCost,haulCentsPerUnit:d.haulCost,incidentCents:d.incidentCost,repairTicks:d.repairTicks,
  token:["upstream",f,z,d.capex,d.ticks].join(":")}:null;};
 const idle=({raw=0,product=0}={})=>({raw,product,extract:0,treated:0,produced:0,loss:0,shipped:0,costCents:0});
 function step(f,stocks,room){
  const d=spec(f),o=idle(stocks);if(!d)return o;
  o.shipped=Math.min(o.product,d.haul,Math.max(0,Math.floor(room)));o.product-=o.shipped;
  o.treated=Math.min(o.raw,d.treat,Math.floor(Math.max(0,d.productCap-o.product)*1000/d.yieldPermille));
  o.produced=Math.floor(o.treated*d.yieldPermille/1000);o.loss=o.treated-o.produced;
  o.raw-=o.treated;o.product+=o.produced;
  o.extract=Math.min(d.extract,Math.max(0,d.rawCap-o.raw));o.raw+=o.extract;
  o.costCents=Math.round((o.extract*d.extractCost+o.treated*d.treatCost+o.shipped*d.haulCost)/1000);
  return o;
 }
 const incident=(seed,id,t)=>((Math.imul(seed|0,17)+Math.imul(id|0,43)+Math.imul(t|0,101))>>>0)%4093===0;
 return {formations,spec,quote,idle,step,incident};
})();
