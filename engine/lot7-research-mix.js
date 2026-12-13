// Fictional civil R&D for the game. The values are screening assumptions, not engineering designs.
const RESEARCH7=(()=>{
 const MWH_PER_TONNE=100/3, TICKS_PER_HOUR=12, MAX_PILOTS=48;
 const specs=Object.freeze(Object.fromEntries(Object.entries({
  fusion:{label:"Fusion · étude civile",costK:3200000,researchHours:70080,samples:24,kind:"research",input:null},
  osmosis:{label:"Osmose estuarienne",costK:3800,researchHours:72,samples:24,kind:"power",input:"estuary",ratedMW:1.5,testHours:72},
  wave:{label:"Pilote houlomoteur offshore",costK:6200,researchHours:96,samples:30,kind:"power",input:"wave",ratedMW:2.4,testHours:72},
  whiteH2:{label:"Hydrogène natif · exploration",costK:6800,researchHours:120,samples:36,kind:"white",input:"whiteSurvey",auxMW:2,testHours:60,pciPerAuxMWh:4,dryRiskPct:35},
  tandem:{label:"Tandem pérovskite · banc solaire",costK:4400,researchHours:72,samples:24,kind:"power",input:"sun",ratedMW:3.5,testHours:72},
  orbital:{label:"Solaire orbital · étude",costK:720000,researchHours:43800,samples:24,kind:"research",input:null},
  geothermal:{label:"Géothermie supercritique · pilote",costK:11400,researchHours:144,samples:36,kind:"power",input:"geothermal",ratedMW:4,testHours:96}
 }).map(([k,x])=>[k,Object.freeze(x)])));
 const create=()=>({seq:1,pilots:[],lastTick:-1});
 const own=(obj,k)=>Object.hasOwn(obj,k), validTick=t=>Number.isSafeInteger(t)&&t>=0;
 const amount=x=>Number.isFinite(x)?Math.max(0,x):0, unit=x=>Math.min(1,amount(x));
 const toTonnes=x=>amount(x)/MWH_PER_TONNE,fromTonnes=x=>amount(x)*MWH_PER_TONNE;
 const rows=s=>Array.isArray(s?.pilots)?s.pilots:[];
 const seq=s=>Number.isSafeInteger(s?.seq)&&s.seq>=1?s.seq:1;
 const key=(k,z,t,id)=>["r7",k,z,t,id].join(":");
 function quote(s,{k,z,t,eligible=false,seed=0}={}){
  const spec=own(specs,k)?specs[k]:null,id=seq(s),stamp=validTick(t)&&Number.isInteger(z)&&z>=0&&z<=255;
  const reason=!spec||!stamp?"Programme ou secteur inconnu.":eligible!==true?"Site non éligible au protocole scientifique.":
   rows(s).length>=MAX_PILOTS?"Capacité du registre R&D atteinte.":
   rows(s).some(x=>x.k===k&&(spec.kind==="research"||x.z===z))?"Un programme de ce type est déjà inscrit pour ce périmètre.":null;
  return {k,z,id,quotedAt:t,expiresAt:stamp?t+TICKS_PER_HOUR:null,costK:spec?.costK??null,
   due:stamp&&spec?t+spec.researchHours*TICKS_PER_HOUR:null,allowed:reason===null,reason,token:stamp&&spec?key(k,z,t,id):null,
   researchHours:spec?.researchHours??null,kind:spec?.kind??null,eligible,seed:Number.isSafeInteger(seed)?seed>>>0:0};
 }
 function start(s,q,t){
  if(!q||q.allowed!==true||!validTick(t)||!validTick(q.quotedAt)||t<q.quotedAt||t>=q.quotedAt+TICKS_PER_HOUR)return s;
  const check=quote(s,{...q,t:q.quotedAt});
  if(!check.allowed||check.token!==q.token||check.costK!==q.costK)return s;
  const spec=specs[q.k], due=t+spec.researchHours*TICKS_PER_HOUR;
  return {...(s??create()),seq:check.id+1,pilots:[...rows(s),{id:check.id,k:q.k,z:q.z,stage:"research",filedAt:t,due,
   seed:check.seed,observationCount:0,observationSum:0,runRemainingHours:0,
   auxMWh:0,outputMWh:0,whiteRemainingMWh:0,whiteStockMWh:0,whiteProducedMWh:0}]};
 }
 function whiteResult(x){
  // Deterministic fictional risk: a completed dry survey cannot be rerolled or reopened.
  const root=(Math.imul(x.seed>>>0,131)+(x.z>>>0)*73+17)>>>0,dry=root%100<specs.whiteH2.dryRiskPct;
  return dry?0:550+((Math.imul(root,521)+29)>>>0)%1800;
 }
 function command(s,{id,k,t}={}){
  if(!validTick(t))return s;
  const old=rows(s).find(p=>p.id===id);if(!old)return s;
  const spec=specs[old.k]; if(!spec)return s;
  let next;
  if(k==="validate"&&old.stage==="review"){
   const reserve=spec.kind==="white"?whiteResult(old):0;
   const failed=spec.kind==="white"&&reserve===0;
   next={...old,stage:failed?"failed":"validated",validatedAt:t,
    result:failed?"Prospection sèche · aucun stock exploitable.":spec.kind==="research"?"Étude validée · aucune production ni vente.":"Autorisation de démonstration limitée.",
    runRemainingHours:failed?0:spec.testHours??0,whiteRemainingMWh:reserve};
  }else if(k==="run"&&old.stage==="validated"&&spec.kind!=="research"&&old.runRemainingHours>1e-8){
   next={...old,stage:"running",firstRunAt:old.firstRunAt??t};
  }else if(k==="stop"&&old.stage==="running"){
   next={...old,stage:"validated"};
  }else return s;
  return {...s,pilots:rows(s).map(p=>p.id===id?next:p)};
 }
 function plan(s,{t,dt=1/TICKS_PER_HOUR,weather={}}={}){
  dt=validTick(t)&&t>(s?.lastTick??-1)?Math.min(1,amount(dt)):0;
  return {t,dt,rows:rows(s).map(p=>{
   const spec=specs[p.k],resource=spec?.input?unit(weather?.[spec.input]):1;
   const active=dt>0&&spec&&p.stage==="running"?Math.min(dt,amount(p.runRemainingHours)):0;
   const maxOutputMW=active&&spec.kind==="power"?spec.ratedMW*resource*active/dt:0;
   const maxAuxMW=active&&spec.kind==="white"?Math.min(
    spec.auxMW*active/dt,p.whiteRemainingMWh/(spec.pciPerAuxMWh*dt)):0;
   return {id:p.id,k:p.k,z:p.z,stage:p.stage,observation:resource,active, maxAuxMW,maxOutputMW};
  })};
 }
 function tick(s,p,{auxByPilot={},outputByPilot={}}={}){
  if(!p||!validTick(p.t)||p.t<=(s?.lastTick??-1)||!(p.dt>0))return {portfolio:s,flows:[]};
  const byId=new Map(p.rows.map(q=>[q.id,q])),flows=[];
  const pilots=rows(s).map(old=>{
   const spec=specs[old.k],q=byId.get(old.id);
   if(!spec||!q||old.stage!==q.stage)return old;
   let next=old;
   const outputMW=Math.min(q.maxOutputMW,amount(outputByPilot[old.id]));
   const auxMW=Math.min(q.maxAuxMW,amount(auxByPilot[old.id]));
   const outputMWh=outputMW*p.dt,auxMWh=auxMW*p.dt;
   const whiteProducedMWh=spec.kind==="white"?Math.min(old.whiteRemainingMWh,auxMWh*spec.pciPerAuxMWh):0;
   if(old.stage==="research"&&p.t>=old.due)next={...old,stage:"study",studyAt:p.t};
   if(next.stage==="study"&&q.observation>0){
    const observationCount=next.observationCount+1,ready=observationCount>=spec.samples;
    next={...next,stage:ready?"review":"study",observationCount,observationSum:next.observationSum+q.observation,
     ...(ready?{reviewAt:p.t}:{})};
   }
   if(old.stage==="running"){
    const runRemainingHours=Math.max(0,old.runRemainingHours-q.active);
    const whiteRemainingMWh=Math.max(0,old.whiteRemainingMWh-whiteProducedMWh);
    const complete=runRemainingHours<=1e-8||spec.kind==="white"&&whiteRemainingMWh<=1e-8;
    next={...old,stage:complete?"complete":"running",...(complete?{completedAt:p.t}:{}),
     runRemainingHours,whiteRemainingMWh,whiteStockMWh:old.whiteStockMWh+whiteProducedMWh,
     whiteProducedMWh:old.whiteProducedMWh+whiteProducedMWh,
     auxMWh:old.auxMWh+auxMWh,outputMWh:old.outputMWh+outputMWh};
   }
   flows.push({id:old.id,k:old.k,z:old.z,stage:next.stage,auxMW,outputMW,auxMWh,outputMWh,whiteProducedMWh,
    whiteProducedTonnes:toTonnes(whiteProducedMWh),whiteStockMWh:next.whiteStockMWh});
   return next;
  });
  return {portfolio:{...(s??create()),lastTick:p.t,pilots},flows};
 }
 return Object.freeze({specs,create,quote,start,command,plan,tick,toTonnes,fromTonnes,MWH_PER_TONNE});
})();
