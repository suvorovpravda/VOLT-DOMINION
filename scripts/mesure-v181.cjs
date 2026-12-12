const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path'), crypto=require('node:crypto'), assert=require('node:assert/strict');
const exact='b341c9b027cbf6a6774e38c05fc6e63c31565677356b9920b083f918c7420920';
const candidate=process.argv.includes('--candidate');
const worker=process.argv.slice(2).find(x=>x!=='--candidate')??path.join(__dirname,'../dist/server/index.js');
const src=fs.readFileSync(worker,'utf8');
const sha256=crypto.createHash('sha256').update(src).digest('hex');
if(!candidate)assert.equal(sha256,exact,'Worker exact V181 requis');
else assert.notEqual(sha256,exact,'Un bundle candidat est requis');
const G=vm.runInNewContext(src.slice(0,src.indexOf('const HTML='))+'\nGRID',{structuredClone});
const step=G.STEP??1/12, z=1;
const cases=[
 ['surplus-sans-batterie',1,false,'stop'],
 ['surplus-decharge',1,true,'discharge'],
 ['surplus-charge',1,true,'charge'],
 ['deficit-sans-batterie',0,false,'stop'],
 ['deficit-decharge',0,true,'discharge']
];
const asset=(id,k,z)=>({id,k,z,on:true,readyAt:0,wear:0,repairUntil:0});
const sample=(s,label,i)=>{
 const p=G.preview(s), b=p.batteries.find(x=>x.id===4), cap=G.lineCapacity(s,z);
 const gen=s.plants.filter(a=>a.z===z&&a.k!=='battery').reduce((n,a)=>n+(p.powers[a.id]??0),0);
 const load=p.zoneDemand[z].projected, other=p.originalDemand-load;
 assert.equal(cap,3);assert.ok(other>=0);assert.ok(Math.abs(p.flexMW)<1e-8);
 const discharge=b?.discharging??0, charge=b?.charging??0, available=gen+discharge-charge;
 assert.ok(Math.abs(p.imported)+Math.abs(p.spot)<1e-8);
 assert.ok(Math.abs(p.output+p.discharged-p.charged-p.served)<1e-7,'Conservation au total de la fixture');
 const transport=p.sectorTransport?.[z];
 if(candidate){
  assert.ok(transport,"projection sectorielle requise");
  assert.ok(Math.abs(transport.netExportPowerMW)<=cap+1e-8,"plafond dans les deux sens");
  for(const row of p.sectorTransport)assert.ok(Math.abs(row.injectionPowerMW-row.servedPowerMW-row.netExportPowerMW-row.curtailedPowerMW)<1e-7,"conservation par secteur");
  if(label==="surplus-charge"&&i===0)assert.ok(b.charging>0,"charge locale malgré le déficit global");
  if(label==="surplus-decharge")assert.equal(b.discharging,0,"pas de décharge inutile sur liaison saturée");
 }
 const localMin=Math.max(0,p.served-other), localMax=Math.min(load,p.served);
 assert.ok(localMin<=localMax+1e-8);
 const netMin=available-localMax,netMax=available-localMin;
 return {case:label,index:i,tick:s.t,phase:i===24?'apres':'pas',limitMW:cap,productionMW:gen,
  batteryChargeMW:charge,batteryDischargeMW:discharge,storedMWh:b?.stored??0,batteryLineMW:p.storageLines.find(l=>l.z===z)?.mw??0,
  berDemandMW:load,otherDemandMW:other,globalDemandMW:p.demand,globalServedMW:p.served,globalShortageMW:p.shortage,
  criticalUnservedMW:p.client.critical.unserved,globalSpotImportMW:p.imported,globalSpotExportMW:p.spot,globalCurtailMW:p.curtailed,
  localServedLowerMW:localMin,localServedUpperMW:localMax,exportNetLowerMW:netMin,exportNetUpperMW:netMax,
  requiredExportMinMW:Math.max(0,netMin),requiredImportMinMW:Math.max(0,-netMax),
  minCapViolationMW:candidate?Math.max(0,Math.abs(transport.netExportPowerMW)-cap):Math.max(0,netMin-cap,-netMax-cap),
  ...(candidate?{transport}:{} )};
};
const report={sha256,stepHours:step,...(candidate?{candidate:true,flowSource:"GRID.preview().sectorTransport : flux réel du modèle, positif de Berre vers le siège"}:{}),assumptions:'Secteurs 0 et 1 seuls raccordés, marché et flexibilité désactivés. Flux net non exposé : bornes par bilan et affectation de toute desserte admissible.',cases:{}};
for(const [label,genZone,battery,mode] of cases){
 let s=G.configure(G.campaign(),'aix','easy','producer',{guide:false});
 Object.assign(s,{t:48,plants:[asset(1,'nuclear',genZone),...(battery?[asset(4,'battery',1)]:[])],linked:[0,1],owned:[0,1],gridRoutes:{1:{capacityMW:3}},batteryBalances:battery?{4:8}:{},marketOn:false,flex:false});
 s.mining.mode='off';
 if(battery)[s]=G.act(s,{type:'storageMode',k:mode});
 const rows=[];
 for(let i=0;i<=24;i++){
  const before=s.t, row=sample(s,label,i);rows.push(row);
  if(i===24)break;
  s=G.tick(s);assert.equal(s.t,before+1);
 }
 const steps=rows.slice(0,24), max=(key)=>Math.max(...steps.map(x=>x[key])),min=(key)=>Math.min(...steps.map(x=>x[key]));
 report.cases[label]={rows,summary:{count:steps.length,violationCount:steps.filter(x=>x.minCapViolationMW>1e-7).length,
  limitMW:rows[0].limitMW,firstMW:rows[0].minCapViolationMW,finalMW:rows[24].minCapViolationMW,
  minViolationMW:min('minCapViolationMW'),maxViolationMW:max('minCapViolationMW'),
  exportNeedMinMW:min('requiredExportMinMW'),exportNeedMaxMW:max('requiredExportMinMW'),
  importNeedMinMW:min('requiredImportMinMW'),importNeedMaxMW:max('requiredImportMinMW'),
  maxChargeMW:max('batteryChargeMW'),maxDischargeMW:max('batteryDischargeMW'),
  shortageMinMW:min('globalShortageMW'),shortageMaxMW:max('globalShortageMW'),
  sumMinExcessMWh:steps.reduce((a,x)=>a+x.minCapViolationMW*step,0)}};
}
console.log(JSON.stringify(report,null,2));
