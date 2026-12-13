// Civil management-game projects. No connection to external systems or real technology.
const MUTATION7=(()=>{
 const day=288, pqDeadlineTick=365*day;
 const fail=reason=>({ok:false,reason});
 const mature=Object.freeze(Object.fromEntries(Object.entries(MIX7.specs).filter(([k])=>k!=="tandem_demo")));
 const thorium=Object.freeze({name:"Pilote fictif à sels fondus",cap:35,cost:420000,days:600,site:"pilote civil"});
 const specs=Object.freeze({...mature,thorium});
 const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
 const projects=s=>s.mix7?.projects??[];
 const assets=s=>s.mix7?.assets??[];
 const store=s=>s.mix7??={projects:[],assets:[],next:1};
 const phase=s=>{
  const p=projects(s).find(x=>x.kind==="thorium");
  return p?.status==="online"&&p.testUntil>s.t?"experimental-online":["permitted","building","online"].includes(p?.status)?"licensed":"research";
 };
 function input(x){
  if(!x||typeof x!=="object")return null;
  if(x.kind==="file"&&Object.hasOwn(specs,x.asset)&&int(x.z,0,255))return {kind:x.kind,asset:x.asset,z:x.z};
  if(x.kind==="researchStart"&&Object.hasOwn(RESEARCH7.specs,x.asset)&&int(x.z,0,255))return {kind:x.kind,asset:x.asset,z:x.z};
  if(["start","thoriumRun"].includes(x.kind)&&int(x.id,1,1e8))return {kind:x.kind,id:x.id};
  if(x.kind==="stock"&&int(x.id,1,1e8)&&int(x.mwh,1,1e6))return {kind:x.kind,id:x.id,mwh:x.mwh};
  if(x.kind==="researchAction"&&int(x.id,1,1e8)&&["validate","run","stop"].includes(x.action))return {kind:x.kind,id:x.id,action:x.action};
  if(x.kind==="thoriumCredit"&&int(x.units,1,1e6))return {kind:x.kind,units:x.units};
  if(x.kind==="wasteReserve"&&int(x.amountCents,1,1e13))return {kind:x.kind,amountCents:x.amountCents};
  return null;
 }
 function isAllowed(s,z){return s.owned.includes(z)&&s.linked.includes(z);}
 function quote(s,q,c){
  const cashCents=Math.round(s.cash*100000);
  const b={...q,ok:true,tick:s.t,costCents:0,dueTick:null,message:"Aucun mouvement avant confirmation serveur."};
  let o;
  if(q.kind==="file"){
   if(!isAllowed(s,q.z)||projects(s).length>=64||projects(s).some(p=>p.kind===q.asset&&(p.z===q.z||q.asset==="thorium")&&p.status!=="denied"))return fail("Secteur non raccordé ou dossier déjà actif.");
   if(q.asset!=="thorium"){const fit=MIX7.siting(q.asset,c.site(q.z));if(!fit.ok)return fail(fit.reason);}
   if(q.asset==="thorium"&&q.z!==0&&!["high","hvdc"].includes(s.gridRoutes?.[q.z]?.voltage))return fail("Raccordement haute tension exigé par le pilote.");
   const a=specs[q.asset], totalCents=Math.round(a.cost*100000);
   o={...b,totalCents,costCents:Math.ceil(totalCents*.025),dueTick:s.t+(q.asset==="thorium"?160:45)*day,
    message:"Dépôt et instruction simulée du permis."};
  }else if(q.kind==="start"){
   const p=projects(s).find(x=>x.id===q.id);
   if(p?.status!=="permitted"||!isAllowed(s,p.z))return fail("Permis et raccordement requis.");
   o={...b,costCents:p.costCents-p.paidCents,dueTick:s.t+Math.ceil(specs[p.kind].days*day),message:"Solde de chantier, sans production avant la mise en service."};
  }else if(q.kind==="stock"){
   const a=assets(s).find(x=>x.id===q.id);if(!a)return fail("Installation non livrée.");
   const t=MIX7.stockQuote(a,{tick:s.t,amountMWh:q.mwh});if(!t.ok)return fail(t.reason);
   o={...b,costCents:t.costCents,stockToken:t.token,message:"Achat mesuré de matière première, sans production anticipée."};
  }else if(q.kind==="researchStart"){
   const t=RESEARCH7.quote(s.research7,{k:q.asset,z:q.z,t:s.t,eligible:isAllowed(s,q.z)&&c.researchSite(q.asset,q.z),seed:s.geoSeed??0});
   if(!t.allowed)return fail(t.reason);
   o={...b,costCents:Math.round(t.costK*100000),dueTick:t.due,researchToken:t.token,message:"Financement d’étude. Aucun revenu ni production avant validation et essai explicites."};
  }else if(q.kind==="researchAction"){
   const p=s.research7?.pilots.find(x=>x.id===q.id);
   if(!p||!isAllowed(s,p.z))return fail("Pilote indisponible.");
   const t=RESEARCH7.command(s.research7,{id:q.id,k:q.action,t:s.t});
   if(t===s.research7)return fail("Cette étape R&D n’est pas disponible.");
   o={...b,message:q.action==="validate"?"Revue scientifique simulée. Aucun nouveau flux automatique.":"Consigne d’essai enregistrée."};
  }else if(q.kind==="thoriumRun"){
   const p=projects(s).find(x=>x.id===q.id&&x.kind==="thorium");
   if(p?.status!=="online"||!isAllowed(s,p.z)||s.t<(p.testUntil??0)||s.t-p.onlineAt<30*day||p.tested)
    return fail("Livraison, 30 jours de mise à l’épreuve et un essai non encore réalisé requis.");
   if(!LOT7_FISSION_FINANCE.view(s.fission7,phase(s)).pilot.creditUnits)return fail("Prépaie des crédits expérimentaux avant l’essai.");
   o={...b,dueTick:s.t+3*day,message:"Essai civil fictif autorisé trois jours au plus, sans garantie de débit."};
  }else{
   const t=q.kind==="wasteReserve"?LOT7_FISSION_FINANCE.reserve(s.fission7,{amountCents:q.amountCents,cashCents}):
    LOT7_FISSION_FINANCE.buyCredits(s.fission7,{units:q.units,cashCents,phase:phase(s)});
   if(!t.ok)return fail(t.reason);
   o={...b,costCents:t.debitCents,message:q.kind==="wasteReserve"?"Dépôt de garantie cantonné, distinct de la provision.":"Crédits de cycle fictifs prépayés."};
  }
  if(!Number.isSafeInteger(o.costCents)||o.costCents<0||o.costCents>0&&o.costCents>cashCents)return fail("Trésorerie insuffisante.");
  return {...o,token:"m7:"+JSON.stringify([q,o.tick,o.costCents,o.dueTick,o.totalCents??null])};
 }
 function apply(s,q,o,c){
  const cashCents=Math.round(s.cash*100000);
  if(q.kind==="file"){
   const t=store(s);
   t.projects.push({id:t.next++,kind:q.asset,z:q.z,status:"review",costCents:o.totalCents,paidCents:o.costCents,dueTick:o.dueTick});
  }else if(q.kind==="start"){
   const p=projects(s).find(x=>x.id===q.id);p.status="building";p.paidCents=p.costCents;p.dueTick=o.dueTick;
  }else if(q.kind==="stock"){
   const i=assets(s).findIndex(a=>a.id===q.id);
   const t=MIX7.confirmStock(assets(s)[i],{tick:s.t,amountMWh:q.mwh,token:o.stockToken});
   if(!t.ok)return t;assets(s)[i]=t.next;
  }else if(q.kind==="researchStart"){
   const rq=RESEARCH7.quote(s.research7,{k:q.asset,z:q.z,t:s.t,eligible:true,seed:s.geoSeed??0});
   s.research7=RESEARCH7.start(s.research7,rq,s.t);
  }else if(q.kind==="researchAction")s.research7=RESEARCH7.command(s.research7,{id:q.id,k:q.action,t:s.t});
  else if(q.kind==="thoriumRun"){
   const p=projects(s).find(x=>x.id===q.id);p.testUntil=o.dueTick;p.tested=true;
  }else{
   const t=q.kind==="wasteReserve"?LOT7_FISSION_FINANCE.reserve(s.fission7,{amountCents:q.amountCents,cashCents}):
    LOT7_FISSION_FINANCE.buyCredits(s.fission7,{units:q.units,cashCents,phase:phase(s)});
   if(!t.ok)return t;s.fission7=t.state;
  }
  if(o.costCents)c.post(-o.costCents,({"file":"Filières · dépôt de permis","start":"Filières · règlement d’ouvrage","stock":"Biomasse · achat de stock PCI",
   researchStart:"R&D · dépenses d’étude","wasteReserve":"Fission civile · fonds déchets cantonnés","thoriumCredit":"Pilote fictif · achat de crédits-cycle"})[q.kind]);
  return {ok:true,message:o.message,costCents:o.costCents};
 }
 function milestones(s){
  for(const p of projects(s)){
   if(p.dueTick>s.t||!["review","building"].includes(p.status))continue;
   if(p.status==="review"){p.status=isAllowed(s,p.z)?"permitted":"denied";continue;}
   if(!isAllowed(s,p.z)){p.dueTick=s.t+12;continue;}
   p.status="online";p.onlineAt=s.t;
   if(p.kind!=="thorium")assets(s).push({id:p.id,kind:p.kind,z:p.z,stockMWh:0,onlineAt:s.t,costCents:p.costCents});
  }
 }
 return {pqDeadlineTick,specs,mature,projects,assets,phase,input,quote,apply,milestones};
})();
