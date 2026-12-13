// Civil infrastructure progression for the simulation, not a construction model.
const LOT7_INFRA=(()=>{
 const H2=["electrolyser","cavern","reconverter"], NUC=["smr","base_tranche"], day=288;
 const fail=reason=>({ok:false,reason});
 const projects=s=>s.lot7Infra?.projects??[];
 const journal=s=>s.lot7Infra?.receipts??[];
 const hubs=s=>s.greenH2Hubs??[];
 const spec=k=>H2.includes(k)?H2_ADV.specs[k]:NUCLEAR_ADV.specs[k];
 const nuclear=k=>NUC.includes(k);
 const pName=k=>spec(k)?.name??spec(k)?.label??({electrolyser:"Électrolyseur industriel",cavern:"Cavité saline H₂",reconverter:"Reconvertisseur H₂"}[k]??k);
 const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
 const precise=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b&&Math.abs(x*100-Math.round(x*100))<1e-7;
 const site=(s,z)=>s.owned.includes(z)&&s.linked.includes(z);
 const readySite=(s,z,k)=>site(s,z)&&(!nuclear(k)||z===0||["high","hvdc"].includes(s.gridRoutes?.[z]?.voltage));
 const active=(s,k,z)=>projects(s).filter(p=>p.kind===k&&p.z===z&&p.status!=="denied");
 const cash=s=>Math.round(s.cash*100000);
 const record=(s)=>s.lot7Infra??={projects:[],receipts:[],nextId:1};
 function input(q){
  if(!q||typeof q!=="object")return null;
  if(q.kind==="file"&&[...H2,...NUC].includes(q.asset)&&int(q.z,0,255))return {kind:q.kind,asset:q.asset,z:q.z};
  if(q.kind==="start"&&int(q.id,1,1e8)&&[undefined,"cash","bank"].includes(q.funding))return {kind:q.kind,id:q.id,funding:q.funding??"cash"};
  if(q.kind==="h2Policy"&&int(q.z,0,255)&&["off","surplus","market"].includes(q.chargeMode)&&["off","backup","price","auto"].includes(q.dischargeMode)&&
      precise(q.buyMaxEUR,-500,5000)&&precise(q.sellMinEUR,-500,5000)&&precise(q.reservePct,0,100))
   return {kind:q.kind,z:q.z,chargeMode:q.chargeMode,dischargeMode:q.dischargeMode,buyMaxEUR:q.buyMaxEUR,sellMinEUR:q.sellMinEUR,reservePct:q.reservePct};
  if(q.kind==="nuclearPolicy"&&int(q.id,1,2e9)&&int(q.targetPct,0,100))return {kind:q.kind,id:q.id,targetPct:q.targetPct};
  if(["nuclearReload","nuclearService"].includes(q.kind)&&int(q.id,1,2e9))return {kind:q.kind,id:q.id};
  return null;
 }
 function quote(s,q,{finance}={}){
  const at=s.t,base={...q,ok:true,at,costCents:0,grantCents:0,dueTick:null};
  let out;
  if(q.kind==="file"){
   if(!readySite(s,q.z,q.asset))return fail("Secteur détenu et raccordé requis ; haute tension obligatoire pour le nucléaire hors siège.");
   if(active(s,q.asset,q.z).length>=1)return fail("Ce palier dispose déjà d’un dossier actif sur ce secteur.");
   if(projects(s).length>=64)return fail("Registre de chantiers plein.");
   const x=spec(q.asset),costCents=Math.round((x.costK??x.cost)*100000),isNuclear=nuclear(q.asset);
   const depositCents=Math.ceil(costCents*(isNuclear?.015:.03));
   const grantCents=Math.floor(costCents*(q.asset==="cavern"?.12:isNuclear?.07:.08));
   const reviewDays=isNuclear?(q.asset==="smr"?120:240):q.asset==="cavern"?75:30;
   const buildTicks=isNuclear?x.days*day:Math.ceil(x.hours*12);
   out={...base,depositCents,costCents:depositCents,totalCents:costCents,grantCents,buildTicks,dueTick:at+reviewDays*day,
    message:"Dépôt du dossier et instruction réglementaire. Aide potentielle non encaissée."};
  }else if(q.kind==="start"){
   const p=projects(s).find(x=>x.id===q.id);
   if(!p||p.status!=="permitted"||!readySite(s,p.z,p.kind))return fail("Permis et secteur raccordé requis pour engager les travaux.");
   const remaining=p.costCents-p.paidCents;
   const loan=q.funding==="bank"&&nuclear(p.kind)&&finance?finance(s,p,remaining):null;
   if(q.funding==="bank"&&!loan?.ok)return fail(loan?.reason??"Ce projet ne dispose pas d’un financement nucléaire dédié.");
   out={...base,z:p.z,asset:p.kind,totalCents:p.costCents,costCents:remaining-(loan?.principalCents??0),
    ...(loan?{loan}:{}),grantCents:p.grantCents,dueTick:at+p.buildTicks,message:"Travaux engagés ; aide versée seulement après mise en service."};
  }else if(q.kind==="h2Policy"){
   if(!hubs(s).some(x=>x.z===q.z))return fail("Aucune installation H₂ mise en service sur ce secteur.");
   out={...base,message:"Consigne hydrogène enregistrée."};
  }else{
   const a=s.plants.find(x=>x.id===q.id&&NUC.includes(x.model));
   if(!a)return fail("Ouvrage nucléaire avancé introuvable.");
   if(q.kind==="nuclearService"){
    const startTick=at+day,dueTick=startTick+day*(a.model==="smr"?1:2),r=a.nuclearAdvanced?.reload;
    if(a.lot7Maintenance?.readyAt>at||r&&r.startAt<dueTick&&r.readyAt>startTick)return fail("Un arrêt est déjà réservé ou chevauche la maintenance.");
    out={...base,startTick,dueTick,costCents:Math.round(NUCLEAR_ADV.specs[a.model].cap*150000),
     message:"Maintenance planifiée : le réacteur est indisponible pendant la fenêtre puis reprend progressivement."};
   }else if(q.kind==="nuclearReload"){
    const v=NUCLEAR_ADV.contractQuote(a,{tick:at});
    if(!v.ok)return fail(v.reason);
    const m=a.lot7Maintenance;
    if(m&&v.startAt<m.readyAt&&v.readyAt>m.startAt)return fail("Le rechargement chevaucherait la maintenance planifiée.");
    out={...base,costCents:v.costCents,dueTick:v.readyAt,reloadToken:v.token,startTick:v.startAt,message:"Crédit-cycle réservé ; arrêt et reprise planifiés."};
   }else{
    const v=NUCLEAR_ADV.setting(a,{targetPct:q.targetPct});
    if(!v.ok)return fail(v.reason);
    out={...base,message:"Consigne de puissance enregistrée ; montée et descente progressives."};
   }
  }
  if(!Number.isSafeInteger(out.costCents)||out.costCents<0||out.costCents>0&&cash(s)<out.costCents)return fail("Trésorerie disponible insuffisante.");
  // Deterministic quote id held to the same simulated tick, conditions and cents.
  const tokenData=[q,at,out.costCents,out.grantCents,out.dueTick,out.totalCents??null,
   out.loan??null,out.reloadToken??null,out.startTick??null];
  return {...out,token:"vd7i:"+JSON.stringify(tokenData)};
 }
 function action(s,q,token,ref,ctx){
  const intent=JSON.stringify(q),old=journal(s).find(r=>r.id===ref);
  if(old)return old.intent===intent?{ok:true,receipt:old,replayed:true}:fail("Référence déjà utilisée pour une autre opération.");
  if(journal(s).length>=512)return fail("Registre plein, aucun ordre exécuté.");
  const offer=quote(s,q,ctx);if(!offer.ok)return offer;
  if(offer.token!==token)return fail("Le devis a changé. Calcule un nouveau devis.");
  let projectId=null;
  if(q.kind==="file"){
   const d=record(s);projectId=d.nextId++;
   d.projects.push({id:projectId,kind:q.asset,z:q.z,status:"review",dueTick:offer.dueTick,buildTicks:offer.buildTicks,
    costCents:offer.totalCents,paidCents:offer.depositCents,grantCents:offer.grantCents});
   ctx.post(-offer.costCents,"Lot 7 · dépôt de dossier · "+pName(q.asset));
  }else if(q.kind==="start"){
   const p=projects(s).find(x=>x.id===q.id);projectId=p.id;
   if(offer.loan)ctx.fund(s,p,offer.loan);
   ctx.post(-offer.costCents,"Lot 7 · apport payé au chantier · "+pName(p.kind));
   p.paidCents=p.costCents;p.status="building";p.dueTick=offer.dueTick;
  }else if(q.kind==="h2Policy"){
   const h=hubs(s).find(x=>x.z===q.z);
   const {kind,z,...setting}=q;Object.assign(h,setting);
  }else if(q.kind==="nuclearService"){
   const a=s.plants.find(x=>x.id===q.id);
   a.lot7Maintenance={startAt:offer.startTick,readyAt:offer.dueTick};
   ctx.post(-offer.costCents,"Nucléaire civil · maintenance planifiée");
  }else{
   const a=s.plants.find(x=>x.id===q.id);
   const v=q.kind==="nuclearReload"?NUCLEAR_ADV.commitReload(a,{tick:s.t,token:offer.reloadToken}):NUCLEAR_ADV.setting(a,{targetPct:q.targetPct});
   if(!v.ok)return fail(v.reason);
   if(offer.costCents)ctx.post(-offer.costCents,"Nucléaire civil · contrat de crédit-cycle");
   a.nuclearAdvanced=v.next;
  }
  const receipt={id:ref,projectId,kind:q.kind,costCents:offer.costCents,grantCents:offer.grantCents,at:s.t,message:offer.message,intent};
  record(s).receipts.push(receipt);
  return {ok:true,receipt};
 }
 function tick(s,ctx){
  for(const p of projects(s)){
   if((p.status!=="review"&&p.status!=="building")||p.dueTick>s.t)continue;
   if(p.status==="review"){
    p.status=readySite(s,p.z,p.kind)?"permitted":"denied";p.decisionAt=s.t;
    ctx.note(pName(p.kind)+(p.status==="permitted"?" : permis obtenu.":" : permis refusé, secteur non raccordé ou cédé."));
    continue;
   }
   if(!readySite(s,p.z,p.kind)){p.dueTick=s.t+12;continue;}
   if(nuclear(p.kind)){
    const id=s.uid++;s.plants.push({id,k:"nuclear",model:p.kind,z:p.z,on:true,readyAt:s.t,wireAt:s.t,wear:0,repairUntil:0,lot7ProjectId:p.id});
    p.assetId=id;
   }else{
    const a=s.greenH2Hubs??=[];
    let h=a.find(x=>x.z===p.z);if(!h){h=H2_ADV.create(p.z);a.push(h);}
    h.units[p.kind]++;
   }
   p.status="online";p.onlineAt=s.t;
   if(p.grantCents>0)ctx.post(p.grantCents,"Lot 7 · aide encaissée · "+pName(p.kind));
   ctx.note(pName(p.kind)+" : chantier terminé, raccordement validé.");
  }
 }
 return {H2,NUC,nuclear,spec,pName,projects,hubs,input,quote,action,tick};
})();
