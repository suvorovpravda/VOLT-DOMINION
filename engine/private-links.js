// Private cables use spare generation after reserving public demand. The
// solver does not read or change the public transport budget.
const PRIVATE_LINKS=(()=>{
 const key=/^(?:plant|offshore|chia|battery|h2|group):[a-z0-9-]{1,24}$/;
 const validPair=(sourceKey,targetKey,capacityMW)=>typeof sourceKey==="string"&&typeof targetKey==="string"&&
  key.test(sourceKey)&&key.test(targetKey)&&/^(plant|offshore|group):/.test(sourceKey)&&/^(chia|battery|h2):/.test(targetKey)&&
  Number.isFinite(capacityMW)&&capacityMW>=.001&&capacityMW<=20&&Math.abs(capacityMW*1000-Math.round(capacityMW*1000))<1e-7;
 function distanceKm(a,b){
  const rad=Math.PI/180, dlat=(b[1]-a[1])*rad,dlon=(b[0]-a[0])*rad;
  const h=Math.sin(dlat/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin(dlon/2)**2;
  return Math.round(Math.max(.35,2*6371*Math.asin(Math.sqrt(Math.min(1,h)))*1.15)*1000)/1000;
 }
 function quote(a,b,capacityMW,tick){
  const distance=distanceKm(a.geo,b.geo);
  if(distance>120)return {ok:false,reason:"Les ouvrages doivent être dans le même secteur ou un corridor de 120 km au maximum."};
  const amountCents=Math.round(1850000+distance*640000+capacityMW*2950000),lossRate=Math.min(.12,.005+.0009*distance);
  const buildTicks=Math.ceil(2+distance*.23+capacityMW*.12)*288;
  return {ok:true,sourceKey:a.key,targetKey:b.key,sourceName:a.name,targetName:b.name,sourceZ:a.z,targetZ:b.z,
   sourceGeo:a.geo,targetGeo:b.geo,distanceKm:distance,capacityMW,lossRate,amountCents,buildTicks,readyAt:tick+buildTicks,
   token:["pl1",a.key,b.key,Math.round(capacityMW*1000),Math.round(distance*1000),amountCents,buildTicks].join(":")};
 }
 function dispatch(links,budgets,demands,full={},stepHours=1/12,sourceGroups={},groupBudgets={},targetGroups={},targetBudgets={}){
  const left={...budgets}, groups={...groupBudgets}, sinks={...targetBudgets}, rows=new Map();
  const by=new Map();
  const row=(l,sentMW=0,receivedMW=0)=>{const lossMW=sentMW-receivedMW;
   return {...l,sentMW,receivedMW,lossMW,sentMWh:sentMW*stepHours,receivedMWh:receivedMW*stepHours,lossMWh:lossMW*stepHours};};
  for(const l of [...links].sort((a,b)=>a.id-b.id)){
   rows.set(l.id,row(l));
   if((demands[l.targetKey]??0)>0)(by.get(l.targetKey)??by.set(l.targetKey,[]).get(l.targetKey)).push(l);
  }
  // Satisfy all-or-nothing productive loads before flexible stores, without
  // spending a single kWh on a farm that cannot reach its minimum power.
  const ordered=[...by].sort(([a],[b])=>Number(!!full[b])-Number(!!full[a]));
  for(const [target,cables] of ordered){
   const nodeLeft={...left},groupLeft={...groups},candidate=[];
   const tg=targetGroups[target], requested=demands[target];
   let need=tg?Math.min(requested,sinks[tg]??0):requested, before=need;
   for(const l of cables){
    const k=l.sourceKey,g=sourceGroups[k], ratio=1-l.lossRate;
    if(!(ratio>0&&ratio<=1))continue;
    const sent=Math.max(0,Math.min(l.capacityMW,nodeLeft[k]??0,g?groupLeft[g]??0:Infinity,need/ratio));
    if(sent<=1e-12)continue;
    const got=sent*ratio;nodeLeft[k]-=sent;if(g)groupLeft[g]-=sent;
    need-=got;candidate.push(row(l,sent,got));
   }
   if(full[target]&&requested-(before-need)>1e-11)continue;
   Object.assign(left,nodeLeft); Object.assign(groups,groupLeft);
   if(tg)sinks[tg]-=before-need;
   for(const r of candidate)rows.set(r.id,r);
  }
  return [...rows.values()];
 }
 return {validPair,quote,dispatch};
})();
