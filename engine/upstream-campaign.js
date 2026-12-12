const UPSTREAM_CAMPAIGN=(()=>{
 const {formations,spec,quote,idle,step,incident}=UPSTREAM_FUELS;
 const store=s=>s.upstream??={next:1,sites:[]};
 const used=(s,f,z)=>s.upstream?.sites?.some(x=>x.formation===f&&x.z===z)??false;
 const validQuote=(s,f,z,eligible)=>eligible(s,z)&&!used(s,f,z)?quote(f,z):null;
 const selectedDepot=(s,p,depot)=>typeof depot==="function"?depot(s,p.z,p.formation):null;
 function view(s,{eligible,zoneAt,depot}){
  return {sites:s.owned.filter(z=>eligible(s,z)).map(z=>({z,place:zoneAt(s,z)?.name,quotes:Object.keys(formations).map(f=>validQuote(s,f,z,eligible)).filter(Boolean)})),
   assets:(s.upstream?.sites??[]).map(q=>{
    const d=spec(q.formation),dest=selectedDepot(s,q,depot);
    return {...q,unit:d?.unit,logistics:d?.logistics,place:zoneAt(s,q.z)?.name,design:quote(q.formation,q.z),depot:dest?{id:dest.id,stock:dest.stock,capacity:dest.capacity,reserved:(dest.incoming??[]).reduce((a,b)=>a+(b.amount??0),0)}:null,
     stage:q.readyAt>s.t?"construction":q.repairUntil>s.t?"incident":q.on?"active":"stopped"};
   })};
 }
 function act(s,a,{eligible,pay}){
  const reject=msg=>({ok:false,msg});
  if(a.type==="upstreamBuild"){
   const q=validQuote(s,a.formation,a.z,eligible);
   if(!q||q.token!==a.quote)return reject("Devis indisponible ou secteur non côtier. Aucun débit.");
   if(!pay(q.capexCents/100000))return reject("Trésorerie insuffisante pour la construction.");
   const u=store(s);u.sites.push({id:u.next++,formation:q.formation,z:q.z,readyAt:s.t+q.ticks,on:false,raw:0,product:0,repairUntil:0,
    totals:{extract:0,treated:0,produced:0,loss:0,shipped:0,costCents:0,incidentCents:0}});
   return {ok:true,msg:"Chantier amont commandé. Mise en service manuelle après livraison."};
  }
  if(a.type!=="upstreamActivate"||typeof a.on!=="boolean")return reject("Action amont inconnue.");
  const p=s.upstream?.sites?.find(x=>x.id===a.id);
  if(!p||p.readyAt>s.t||!eligible(s,p.z)||a.on&&p.repairUntil>s.t||p.on===a.on)return reject("Installation indisponible ou déjà dans cet état.");
  p.on=a.on;return {ok:true,msg:a.on?"Installation amont démarrée.":"Installation amont arrêtée."};
 }
 function tick(s,{eligible,depot,bankPost}){
  for(const p of s.upstream?.sites??[]){
   const d=spec(p.formation);if(!d||p.lastTick===s.t)continue;p.lastTick=s.t;
   p.last=idle(p);
   if(!p.on||p.readyAt>s.t||p.repairUntil>s.t||!eligible(s,p.z))continue;
   const dest=selectedDepot(s,p,depot),key=p.formation==="oil"?"oilDepot":"depot";
   const compatible=dest?.key===key&&dest.z===p.z&&Number.isFinite(dest.stock)&&Number.isFinite(dest.capacity);
   const reserved=compatible?(dest.incoming??[]).reduce((a,x)=>a+(Number.isFinite(x.amount)?Math.max(0,x.amount):0),0):0;
   const room=compatible?Math.max(0,Math.floor((dest.capacity-dest.stock-reserved)*1000)):0;
   const o=step(p.formation,p,room);
   if((o.extract||o.treated||o.shipped)&&incident(s.geoSeed??491,p.id,s.t)){
    p.repairUntil=s.t+d.repairTicks;p.incidentAt=s.t;p.totals.incidentCents+=d.incidentCost;
    bankPost(s,-d.incidentCost/100000,"Amont · incident d’exploitation · "+d.output);continue;
   }
   p.last=o;p.raw=o.raw;p.product=o.product;
   if(o.shipped)dest.stock+=o.shipped/1000;
   for(const k of ["extract","treated","produced","loss","shipped","costCents"])p.totals[k]+=o[k];
   if(o.costCents)bankPost(s,-o.costCents/100000,"Amont · exploitation · "+d.output);
  }
 }
 return {view,act,tick};
})();
