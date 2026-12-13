// Fictional compute only: no real hashes/proofs, networks, keys or token transfers.
const COMPUTE7=(()=>{
 const specs=Object.freeze({
  hpc:Object.freeze({label:"IA / HPC · Institut Arpège",powerKW:5,bandwidthMbps:80,storageGB:500,rewardCentsPerTick:185,penaltyCentsPerTick:110,microtokensPerTick:0,markCents:0}),
  zk:Object.freeze({label:"Preuves ZK · Verre",powerKW:4,bandwidthMbps:50,storageGB:250,rewardCentsPerTick:0,penaltyCentsPerTick:0,microtokensPerTick:12000,markCents:250}),
  depin:Object.freeze({label:"DePIN · Rendu / entraînement",powerKW:6,bandwidthMbps:150,storageGB:750,rewardCentsPerTick:0,penaltyCentsPerTick:0,microtokensPerTick:18000,markCents:180})
 });
 const bad=reason=>({ok:false,reason});
 const data=s=>s.compute7;
 const entries=s=>data(s)?.lots??[];
 const fresh=s=>s.compute7??={lots:[],receipts:[],upgrades:[]};
 const rackBusy=(s,id)=>entries(s).some(c=>c.rackId===id&&c.status==="active");
 const isUpgraded=(s,id)=>data(s)?.upgrades.some(c=>c.rackId===id)??false;
 // Absence of an explicit enrollment is a durable right from the old contract.
 // Never infer grandfathering from asset age or mutate it when loading a save.
 const pqFactor=(s,entry,id,tick,deadline)=>entry?.pqEnrolled===true&&tick>=deadline&&!isUpgraded(s,id)?0.6:1;
 const now=ctx=>Number.isSafeInteger(ctx?.tick)&&ctx.tick>=0&&ctx.tick<Number.MAX_SAFE_INTEGER-2017;
 const kw=x=>typeof x==="number"&&Number.isFinite(x)?Math.min(1e8,Math.floor(Math.max(0,x)*1000+1e-6)):0;
 const allocation=(r,w)=>r&&Number.isFinite(r[w])?r[w]:0;
 const rackFor=(ctx,id)=>ctx.racks?.find(r=>r.id===id);
 const linkFor=(ctx,id)=>ctx.links?.find(r=>r.sectorId===id);
 function normalize(input){
  const {kind,rackId,lot,link,durationTicks}=input??{};
  if((!Number.isSafeInteger(rackId)||rackId<1)&&(typeof rackId!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(rackId)))return bad("Référence de baie invalide.");
  if(kind==="upgrade")return {ok:true,kind,rackId};
  if(kind!=="start"||!Object.hasOwn(specs,lot)||!["heat","curtailment"].includes(link)||
    !Number.isSafeInteger(durationTicks)||durationTicks<12||durationTicks>2016)
   return bad("Choisis un lot, un couplage énergétique et une fenêtre de 12 à 2 016 pas.");
  return {ok:true,kind,rackId,lot,link,durationTicks};
 }
 function quote(s,ctx,input){
  const n=normalize(input);if(!n.ok)return n;
  if(!now(ctx)||!Number.isSafeInteger(ctx.pqDeadlineTick)||ctx.pqDeadlineTick<0)return bad("Calendrier de transition PQ indisponible.");
  const r=rackFor(ctx,n.rackId);
  if(!r||r.ready===false||r.busy||rackBusy(s,n.rackId)||!linkFor(ctx,r.sectorId))return bad("Baie indisponible, engagée ou secteur non raccordé.");
  if(n.kind==="upgrade"){
   if(isUpgraded(s,n.rackId))return bad("Baie déjà modernisée.");
   const costCents=120000;
   if(!Number.isSafeInteger(ctx.cashCents)||ctx.cashCents<costCents)return bad("Trésorerie insuffisante pour la transition PQ.");
   return {...n,costCents,sectorId:r.sectorId,pqDeadlineTick:ctx.pqDeadlineTick};
  }
  if(r.upgradeOnly)return bad("Ce matériel peut être modernisé mais ne peut pas exécuter un contrat GPU.");
  const x=specs[n.lot],l=linkFor(ctx,r.sectorId),endTick=ctx.tick+n.durationTicks;
  if(r.endTick!=null&&endTick>r.endTick)return bad("Le bail expire avant la fin du lot.");
  if(kw(r.powerKW)<kw(x.powerKW)||allocation(r,"bandwidthMbps")<x.bandwidthMbps||allocation(r,"storageGB")<x.storageGB)
   return bad("Capacité électrique, réseau ou stockage insuffisante.");
  const linkCapacityKW=n.link==="heat"?(l.heatCapacityKW??l.heatKW):(l.curtailmentCapacityKW??l.curtailmentKW);
  if(!kw(linkCapacityKW))return bad("Aucun couplage disponible pour cette baie dans son secteur.");
  // Independent thermal sink/available curtailed renewable capacity are checked again every tick.
  // SLA liability is bounded and exposed at signature; no collateral is immobilised.
  return {...n,...x,sectorId:r.sectorId,startTick:ctx.tick,endTick,pqEnrolled:true,pqDeadlineTick:ctx.pqDeadlineTick,
   pqDegraded:!isUpgraded(s,n.rackId)&&endTick>ctx.pqDeadlineTick,
   maximumRewardCents:n.durationTicks*x.rewardCentsPerTick,maximumPenaltyCents:n.durationTicks*x.penaltyCentsPerTick};
 }
 function act(s,ctx,input,requestId,post){
  if(typeof requestId!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(requestId)||typeof post!=="function")return bad("Référence d’ordre invalide.");
  const n=normalize(input);if(!n.ok)return n;
  const old=data(s)?.receipts.find(r=>r.requestId===requestId);
  if(old)return JSON.stringify(old.input)===JSON.stringify(n)?{...old.result,replayed:true}:bad("Référence déjà utilisée.");
  if((data(s)?.receipts.length??0)>=512)return bad("Registre des reçus de calcul plein.");
  const q=quote(s,ctx,input);if(!q.ok)return q;
  const d=fresh(s),result={...q,id:requestId,requestId};
  if(q.kind==="upgrade"){
   post(-q.costCents,{kind:"compute7-upgrade",id:requestId,rackId:q.rackId,tick:ctx.tick});
   d.upgrades.push({rackId:q.rackId,at:ctx.tick,costCents:q.costCents});
  }else d.lots.push({...result,status:"active",workUnits:0,consumedWh:0,heatWh:0,rewardCents:0,penaltyCents:0,microtokens:0,lastSettledTick:ctx.tick-1});
  d.receipts.push({requestId,input:n,result:{...result}});
  return result;
 }
 function plan(s,ctx){
  if(!now(ctx))return [];
  const reserves=new Map(),out=[];
  for(const c of entries(s)){
   if(c.status!=="active"||ctx.tick<c.startTick||ctx.tick>=c.endTick||ctx.tick<=c.lastSettledTick)continue;
   const r=rackFor(ctx,c.rackId),l=linkFor(ctx,c.sectorId);
   if(!r||r.ready===false||r.busy||r.sectorId!==c.sectorId||!l||
    allocation(r,"bandwidthMbps")<c.bandwidthMbps||allocation(r,"storageGB")<c.storageGB)continue;
   const key=c.sectorId+"|"+c.link, used=reserves.get(key)??0;
   const capacity=kw(c.link==="heat"?l.heatKW:l.curtailmentKW);
   let watt=Math.min(kw(r.powerKW),kw(c.powerKW));
   // Heat sink can receive at most 72% of the metered electricity at this site.
   watt=Math.min(watt,Math.floor(Math.max(0,capacity-used)*(c.link==="heat"?100/72:1)));
   if(watt<=0)continue;
   reserves.set(key,used+(c.link==="heat"?Math.floor(watt*72/100):watt));
   out.push({id:c.id,rackId:c.rackId,sectorId:c.sectorId,link:c.link,powerKW:watt/1000,
    bandwidthMbps:c.bandwidthMbps,storageGB:c.storageGB,pqDegraded:pqFactor(s,c,c.rackId,ctx.tick,ctx.pqDeadlineTick)<1});
  }
  return out;
 }
 function settle(s,ctx,allocations,post){
  if(!now(ctx)||typeof post!=="function")throw new Error("Pas de calcul invalide");
  const byId=new Map(plan(s,ctx).map(p=>[p.id,p])),delivered=new Map(),rows=[];
  for(const a of allocations??[]){
   if(delivered.has(a.id))throw new Error("Allocation de lot dupliquée");
   delivered.set(a.id,kw(a.powerKW));
  }
  for(const c of entries(s)){
   if(c.status!=="active"||ctx.tick<c.startTick||ctx.tick<=c.lastSettledTick)continue;
   const p=byId.get(c.id),watt=Math.min(kw(p?.powerKW),delivered.get(c.id)??0);
   const heatW=p?.link==="heat"?Math.floor(watt*72/100):0;
   const work=watt*(p?.pqDegraded?60:100),full=kw(c.powerKW)*100;
   c.workUnits+=work;c.consumedWh+=watt/12;c.heatWh+=heatW/12;
   const elapsed=Math.min(c.durationTicks,ctx.tick-c.startTick+1);
   const reward=Math.floor(c.workUnits*c.rewardCentsPerTick/full), microtokens=Math.floor(c.workUnits*c.microtokensPerTick/full);
   const rewardCents=reward-c.rewardCents,mintedMicrotokens=microtokens-c.microtokens;
   c.rewardCents=reward;c.microtokens=microtokens;c.lastSettledTick=ctx.tick;
   const metadata={id:c.id,rackId:c.rackId,tick:ctx.tick,lot:c.lot};
   if(rewardCents)post(rewardCents,{...metadata,kind:"compute7-reward"});
   let penaltyCents=0;
   if(elapsed===c.durationTicks){
    penaltyCents=Math.ceil((c.durationTicks*full-c.workUnits)*c.penaltyCentsPerTick/full);
    if(penaltyCents)post(-penaltyCents,{...metadata,kind:"compute7-sla"});
    c.penaltyCents=penaltyCents;c.status=c.workUnits===c.durationTicks*full?"completed":"shortfall";c.closedTick=c.endTick;
   }
   rows.push({...metadata,sectorId:c.sectorId,link:c.link,powerKW:watt/1000,heatKW:heatW/1000,pqDegraded:p?.pqDegraded??false,
    bandwidthMbps:watt?p.bandwidthMbps:0,storageGB:watt?p.storageGB:0,rewardCents,penaltyCents,mintedMicrotokens,status:c.status});
  }
  return rows;
 }
 function view(s,ctx){
  const tokens={zk:0,depin:0};
  for(const c of entries(s))if(Object.hasOwn(tokens,c.lot))tokens[c.lot]+=c.microtokens;
  return {specs,lots:entries(s).map(c=>({...c})),upgrades:(data(s)?.upgrades??[]).map(c=>({...c})),
   pqDeadlineTick:ctx?.pqDeadlineTick,tokens,plan:plan(s,ctx)};
 }
 return {specs,quote,act,plan,settle,view,rackBusy,isUpgraded,pqFactor};
})();
