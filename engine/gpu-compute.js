// Fictional professional GPU fleets: no crypto production and no real compute or transactions.
const GPU_BOOK={
 studio24:{label:"Lumen Studio 24",vram:24,kw:.39,buy:4.5,rent:.36,service:.10},
 tensor48:{label:"Astra Tensor 48",vram:48,kw:.58,buy:8.8,rent:.63,service:.15},
 matrix80:{label:"Méridien Matrix 80",vram:80,kw:.84,buy:19.8,rent:1.38,service:.24}
};
const GPU_COUNTS=[16,32,64],GPU_MONTH=30*288,GPU_WAVE=288,GPU_IMPORT_LIMIT=250;
const GPU_WORK=[
 {client:"Atelier Lanterne",task:"Rendu 3D",vram:24,volume:256,hours:28,price:1.68},
 {client:"Institut Boréal",task:"Inférence IA",vram:48,volume:288,hours:32,price:2.48},
 {client:"Observatoire Képler",task:"Calcul scientifique",vram:80,volume:320,hours:34,price:3.85}
];
const gpuStock=s=>s.compute?.racks??[];
const gpuJobs=s=>s.compute?.jobs??[];
const gpuReady=(s,r)=>r.at<=s.t&&r.online&&(r.end==null||r.end>s.t)&&s.linked.includes(0);
const gpuOfferList=s=>{
 const wave=Math.max(0,Math.floor(s.t/GPU_WAVE));
 return GPU_WORK.map((work,i)=>{
  const market=((wave*17+i*29+(s.geoSeed??0))>>>0)%11,spread=[.84,.97,1.12,1.28][market%4];
  const volume=work.volume+(market%3)*16,rate=Math.round(work.price*spread*100)/100;
  return {...work,id:wave*10+i+1,volume,rate,total:volume*rate/1000,penalty:Math.round(volume*rate*.30)/1000,expires:(wave+1)*GPU_WAVE};
 }).filter(o=>!gpuJobs(s).some(j=>j.offer===o.id));
};
function gpuRackQuote(model,count,deal){
 if(!Object.hasOwn(GPU_BOOK,model)||!GPU_COUNTS.includes(count)||!["buy","lease"].includes(deal))return null;
 const m=GPU_BOOK[model],setup=deal==="buy"?22:5,cost=Math.round((count*m[deal==="buy"?"buy":"rent"]+setup)*100)/100;
 return {model,count,deal,cost,hours:deal==="buy"?48:12};
}
function gpuEligibility(s,r,o){
 if(!r||!o)return "Ce devis n’est plus disponible.";
 if(r.end!=null&&r.end<=s.t)return "Bail expiré.";
 if(r.at>s.t)return "Baie pas encore livrée.";
 if(!r.online)return "Mets d’abord la baie en service.";
 if(!s.linked.includes(0))return "Raccordement du siège indisponible.";
 if(r.mode==="off")return "Choisis une source de courant avant de signer.";
 if(COMPUTE7.rackBusy(s,r.id))return "Baie déjà engagée dans le pôle de calcul avancé.";
 if(gpuJobs(s).some(j=>j.rack===r.id&&j.status==="running"))return "Baie déjà engagée.";
 if(GPU_BOOK[r.model].vram<o.vram)return "Mémoire vidéo insuffisante : "+GPU_BOOK[r.model].vram+" Go disponibles, "+o.vram+" Go requis.";
 if(r.count*o.hours<o.volume)return "Capacité insuffisante pour respecter l’échéance.";
 if(r.end!=null&&r.end<s.t+12*o.hours)return "Le bail expire avant l’échéance du client.";
 return null;
}
function gpuAction(s,a,pay,readProjection){
 const deny=msg=>({ok:false,msg}),ok=msg=>({ok:true,msg});
 const data=s.compute??={seq:1,racks:[],jobs:[],capex:0,receipts:0,penalties:0,direct:0,opportunity:0};
 if(a.type==="gpuRack"){
  const q=gpuRackQuote(a.k,a.count,a.deal);
  if(!q)return deny("Configuration de baie invalide.");
  if(!s.linked.includes(0))return deny("Raccorde le siège avant tout nouveau déploiement GPU.");
  // Keep the operating registry bounded; expired leases with no job can be retired before a purchase.
  if(data.racks.filter(r=>r.end==null||r.end>s.t).length>=6)return deny("Six baies GPU actives au maximum.");
  if(!pay(q.cost,a.hardwareDebitRef))return deny("Trésorerie insuffisante pour la baie GPU.");
  data.racks=data.racks.filter(r=>r.end==null||r.end>s.t||data.jobs.some(j=>j.rack===r.id&&j.status==="running"));
  const at=s.t+q.hours*12;
  data.capex+=q.cost;data.racks.push({id:data.seq++,...q,at,end:q.deal==="lease"?at+GPU_MONTH:null,online:false,mode:"surplus",energyIntegration:{sectorId:0,link:"curtailment",required:true}});
  return ok("Baie GPU commandée : mise à disposition dans "+q.hours+" h. Mise en service manuelle.");
 }
 const r=data.racks.find(x=>x.id===a.id);
 if(!r||r.end!=null&&r.end<=s.t)return deny("Cette baie est indisponible ou son bail a expiré.");
 if(a.type==="gpuCommission"){
  if(r.online||r.at>s.t||!s.linked.includes(0))return deny("Attends la livraison et le raccordement du siège.");
  r.online=true;return ok("Baie GPU nº "+r.id+" en service. Aucune commande client signée.");
 }
 if(a.type==="gpuPower"){
  if(!gpuReady(s,r)||!["off","surplus","market"].includes(a.k)||r.mode===a.k)return deny("Cette consigne ne peut pas être appliquée.");
  r.mode=a.k;return ok("Consigne électrique de la baie GPU modifiée. Les contrats en cours conservent leurs échéances.");
 }
 const o=gpuOfferList(s).find(x=>x.id===a.offer),reason=gpuEligibility(s,r,o);
 if(reason)return deny(reason);
 const continuity=gpuContinuity(s,r,o,readProjection?.()?.compute?.supply);
 if(continuity?.level==="blocked")return deny("Signature bloquée : la baie n’a pas de courant et sa capacité récente est trop faible. Aucun contrat signé.");
 if(continuity?.level==="high"&&a.acceptPowerRisk!==true)return deny("Risque électrique élevé. Rouvre le contrat et confirme le risque avant de signer.");
 data.jobs.unshift({id:data.seq++,pqEnrolled:true,offer:o.id,rack:r.id,client:o.client,task:o.task,volume:o.volume,rate:o.rate,total:o.total,penalty:o.penalty,
  due:s.t+12*o.hours,progress:0,energy:0,cost:0,opportunity:0,status:"running",receipt:0,paidPenalty:0});
 data.jobs=data.jobs.filter((j,i)=>i<64||j.status==="running");
 return ok("Contrat GPU signé avec "+o.client+". Le règlement n’interviendra qu’à la livraison complète.");
}
function gpuDispatch(s,limits,step){
 const jobs=gpuJobs(s).filter(j=>j.status==="running").sort((a,b)=>a.due-b.due||a.id-b.id);
 let own=0,buy=0,service=0;const work=[];
 for(const j of jobs){
  const r=gpuStock(s).find(x=>x.id===j.rack),m=GPU_BOOK[r?.model];
  if(!r||!m||!gpuReady(s,r)||r.mode==="off"||j.due<=s.t||!limits.served||r.energyIntegration&&limits.spotPaused)continue;
  const pqFactor=COMPUTE7.pqFactor(s,j,r.id,s.t,MUTATION7.pqDeadlineTick);
  const unitMW=m.kw/1000,maximum=Math.min(r.count,(j.volume-j.progress)/(step*pqFactor))*unitMW;
  const surplus=Math.max(0,limits.spare-own);
  const fromOwn=Math.max(0,Math.min(maximum,surplus));
  const extra=r.mode==="market"&&limits.tariff<=GPU_IMPORT_LIMIT?Math.max(0,Math.min(maximum-fromOwn,limits.importRoom-buy)):0;
  const mw=fromOwn+extra;if(!(mw>1e-10))continue;
  const physicalHours=mw/unitMW*step,hours=Math.min(j.volume-j.progress,physicalHours*pqFactor);
  const costService=physicalHours*m.service/1000,importCost=extra*step*limits.tariff/1000;
  const lostExport=Math.max(0,Math.min(limits.exportRoom,surplus)-Math.min(limits.exportRoom,surplus-fromOwn))*Math.max(0,limits.exportPrice)*step/1000;
  work.push({id:j.id,hours,energy:mw*step,cost:costService+importCost,opportunity:lostExport});
  own+=fromOwn;buy+=extra;service+=costService;
 }
 const supply={priority:!limits.served,ownKW:1000*Math.max(0,limits.spare-own),
  importKW:1000*Math.max(0,limits.importRoom-buy),tariff:limits.tariff};
 return {mw:own+buy,own,buy,service,work,supply};
}
function gpuSupplyKW(sample,mode){
 if(!sample||sample.priority||mode==="off")return 0;
 return (sample.ownKW??0)+(mode==="market"&&sample.tariff<=GPU_IMPORT_LIMIT?(sample.importKW??0):0);
}
function gpuContinuity(s,r,o,supply){
 if(!supply)return null;
 const perGPU=GPU_BOOK[r.model].kw,requiredKW=perGPU*r.count,needHours=o.volume/r.count,currentKW=gpuSupplyKW(supply,r.mode);
 const samples=(s.gpuSupply??[]).filter(x=>x.at<s.t&&x.at>=s.t-288);
 const usable=sample=>Math.min(r.count,gpuSupplyKW(sample,r.mode)/perGPU);
 const observed=samples.length,priorityStops=samples.filter(x=>x.priority).length;
 const powerStops=samples.filter(x=>!x.priority&&usable(x)<.0001).length;
 const enoughHistory=observed>=6;
 const projectedGPUh=enoughHistory?samples.reduce((sum,x)=>sum+usable(x),0)/observed*o.hours:null;
 let level="ok",reason="Le relevé actuel et l’historique récent sont compatibles avec cette charge.";
 if(currentKW<.0001){
  level="high";reason=supply.priority?"Le réseau ne couvre pas la demande de ses clients prioritaires. Aucun courant n’est disponible pour ce lot de calcul.":r.mode==="market"&&supply.tariff>GPU_IMPORT_LIMIT?"Le prix dépasse le plafond d’import GPU et le surplus ne suffit pas.":"Aucun surplus ni import utilisable pour cette baie au relevé actuel.";
 }else if(enoughHistory&&projectedGPUh+1e-6<o.volume){
  level="high";reason="Si les conditions des dernières heures se répètent, cette baie ne livrera pas tout le travail à temps.";
 }else if(currentKW+1e-6<requiredKW){
  level="watch";reason="Puissance partielle au relevé actuel : la baie est susceptible de ralentir.";
 }else if(!enoughHistory){
  level="unknown";reason="Le courant suffit à cet instant, mais il manque des observations pour juger de la continuité.";
 }else if(projectedGPUh<o.volume*1.15){
  level="watch";reason="Il reste peu de marge sur le délai si les conditions récentes se répètent.";
 }
 // Un pas défavorable ne suffit pas : la précaution forte exige aussi 12 relevés
 // horaires et moins de la moitié de la charge livrable à conditions répétées.
 if(currentKW<.0001&&observed>=12&&projectedGPUh<o.volume*.5){
  level="blocked";reason+=" Avec les conditions observées, moins de la moitié du travail pourrait être livrée à temps.";
 }
 const advice=supply.priority?"Rétablis d’abord la fourniture aux clients du réseau. Le calcul ne passe pas devant eux.":
  r.mode==="surplus"?"Compare le mode Surplus + import plafonné, puis relis la capacité de la baie.":
  supply.tariff>GPU_IMPORT_LIMIT?"L’import GPU est plafonné à "+GPU_IMPORT_LIMIT+" €/MWh. Attends un prix inférieur ou dégage du surplus.":
  "Vérifie la capacité d’interconnexion et les autres usages, puis rouvre le devis.";
 const workShortfallGPUh=projectedGPUh==null?null:Math.max(0,o.volume-projectedGPUh);
 return {level,reason,advice,requiredKW,currentKW,needHours,observed,priorityStops,powerStops,projectedGPUh,workShortfallGPUh};
}
const gpuContractRef=ref=>typeof ref==="string"&&/^gq-[0-9a-f]{32}$/.test(ref);
function gpuSettlementMatch(order,x){
 if(!order||order.status!=="signed"||!x||!Number.isSafeInteger(x.at)||!Number.isSafeInteger(order.signedAt)||x.at<order.signedAt)return false;
 const cents=toMoneyCents(x.status==="paid"?order.total:x.status==="penalty"?order.penalty:null);
 return cents!==null&&cents>=0&&x.cents===cents;
}
function gpuRecordSettlement(s,job,status,row){
 if(!gpuContractRef(job.ref))return;
 const order=s.gpuOrders?.find(o=>o.id===job.ref&&o.contract===job.id&&o.rack===job.rack&&o.offer===job.offer);
 const cents=toMoneyCents(status==="paid"?job.receipt:job.paidPenalty);
 const result={status,at:s.t,cents};
 if(!gpuSettlementMatch(order,result)||order.settlement)return;
 if(cents>0&&(!row||row.at!==s.t||toMoneyCents(row.amount)!==(status==="paid"?cents:-cents)))return;
 if(row)row.ref=order.id;
 order.settlement=result;
}
function gpuTick(s,p,post,notify){
 if(s.t%12===0&&p.supply){
  (s.gpuSupply??=[]).push({at:s.t,...p.supply});
  s.gpuSupply=s.gpuSupply.filter(x=>x.at>s.t-288).slice(-24);
 }
 const b=s.compute;if(!b)return;
 for(const row of p.work){
  const j=b.jobs.find(x=>x.id===row.id&&x.status==="running");if(!j)continue;
  j.progress=Math.min(j.volume,j.progress+row.hours);j.energy+=row.energy;j.cost+=row.cost;j.opportunity+=row.opportunity;
  b.direct=(b.direct??0)+row.cost;b.opportunity=(b.opportunity??0)+row.opportunity;
 }
 for(const j of b.jobs){
  if(j.status!=="running")continue;
  if(j.progress+1e-7>=j.volume){
   j.progress=j.volume;j.status="paid";j.receipt=j.total;b.receipts+=j.total;
   gpuRecordSettlement(s,j,"paid",post(j.total,"Calcul GPU · règlement · "+j.client));
   notify("Calcul GPU : contrat livré et réglé · "+j.client+".");
  }else if(j.due<=s.t+1){
   j.status="missed";j.paidPenalty=j.penalty;b.penalties+=j.penalty;
   gpuRecordSettlement(s,j,"penalty",post(-j.penalty,"Calcul GPU · pénalité · "+j.client));
   notify("Calcul GPU : délai dépassé · "+j.client+". Aucun règlement ; pénalité appliquée.");
  }
 }
}
function gpuView(s,p){
 const data=s.compute??{};
 const racks=gpuStock(s).map(r=>{
  const busy=gpuJobs(s).find(j=>j.rack===r.id&&j.status==="running");
  const work=busy?p.compute?.work?.find(w=>w.id===busy.id):null;
  const ready=gpuReady(s,r),powerKW=(work?.energy??0)*12000;
  const execution=work?"computing":!ready?"unavailable":r.mode==="off"?"paused":!busy?"no-job":
   p.compute?.supply?.priority?"network-first":r.mode==="market"&&p.importPrice>GPU_IMPORT_LIMIT?"tariff":
   r.mode==="surplus"?"surplus":"capacity";
  return {...r,spec:GPU_BOOK[r.model],ready,busy:!!busy,execution,powerKW,stepGPUh:work?.hours??0,
   retainedGPUh:gpuJobs(s).filter(j=>j.rack===r.id).reduce((sum,j)=>sum+j.progress,0)};
 });
 const offers=gpuOfferList(s).map(o=>{
  const candidates=racks.filter(r=>r.end==null||r.end>s.t).map(r=>{
   const reason=gpuEligibility(s,r,o),m=r.spec,unitCash=r.mode==="market"?m.kw*Math.min(GPU_IMPORT_LIMIT,Math.max(0,p.importPrice))/1000:0;
   const cost=o.volume*(m.service+unitCash)/1000;
   return {id:r.id,reason,cost,net:o.total-cost,priceNow:p.importPrice,continuity:reason?null:gpuContinuity(s,r,o,p.compute?.supply)};
  });
  return {...o,eligible:candidates.filter(x=>!x.reason),blocked:candidates.filter(x=>x.reason).map(({id,reason})=>({id,reason}))};
 });
 return {racks,offers,jobs:gpuJobs(s),marketAt:(Math.floor(s.t/GPU_WAVE)+1)*GPU_WAVE,
  book:Object.entries(GPU_BOOK).map(([key,v])=>({key,...v,quotes:GPU_COUNTS.flatMap(count=>["lease","buy"].map(deal=>gpuRackQuote(key,count,deal)))})),
  totals:{capex:data.capex??0,receipts:data.receipts??0,penalties:data.penalties??0,
   direct:data.direct??0,opportunity:data.opportunity??0},
  power:p.compute?.mw??0,own:p.compute?.own??0,imports:p.compute?.buy??0};
}
