// Strategic competition in the simulation. Uses cents, MW and 5-minute ticks.
const COMPETITION=(()=>{
 const DAY=288, money=(x)=>Number.isSafeInteger(x)?x:0, lim=(x,a,b)=>Math.max(a,Math.min(b,x));
 const blank=()=>({seq:1,lastTick:-1,positions:{},rights:{},offers:[],pacts:[],journal:[]});
 const rival=(f,i)=>f.rivals.find(r=>r.i===i);
 const position=(state,site,t)=>{const a=state?.positions?.[site];return a&&a.until>t?a:null;};
 const integer=x=>Math.round(x);
 function add(state,at,e){state.journal.push({id:state.seq++,at,...e});if(state.journal.length>128)state.journal.splice(0,state.journal.length-128);}
 function event(a,kind,headline,extra={}){return {kind,rivalIndex:a.i,rivalName:a.rivalName,site:a.site,z:a.z,place:a.siteName,headline,...extra};}
 function pressure(state,f,z){
  let activePowerMW=0, price=0;
  for(const a of Object.values(state?.positions??{})){
   if(a.state!=="pilot"||a.until<=f.tick||!rival(f,a.i))continue;
   const availablePowerMW=a.powerMW*lim((f.windAt?.(a.z)??8)/11,0,1);
   if(z===a.z){activePowerMW+=availablePowerMW;price+=availablePowerMW*.44;}
   else if(z===0)price+=availablePowerMW*.16;
   else price+=availablePowerMW*.075;
  }
  return {activePowerMW:Math.round(activePowerMW*1000)/1000,deltaEURPerMWh:Math.round(-Math.min(12,price)*100)/100||0};
 }
 function step(prev,f){
  if(prev?.lastTick===f.tick)return {state:prev,ledger:[],settlements:[]};
  const state=structuredClone(prev??blank()),ledger=[],settlements=[];
  state.lastTick=f.tick;
  state.offers=state.offers.filter(q=>q.expires>f.tick&&rival(f,q.i));
  for(const [site,a] of Object.entries(state.positions)){
   const r=rival(f,a.i);
   if(!r||a.until<=f.tick){
    delete state.positions[site];
    add(state,f.tick,event(a,"offshore","Option ou exploitation temporaire terminée : secteur maritime rouvert."));
   }else if(a.state==="reserved"&&a.readyAt<=f.tick){
    const affordable=r.cashCents>=a.pilotCostCents+250000000;
    if(!affordable||f.priceEURPerMWh<38){
     delete state.positions[site];
     add(state,f.tick,event(a,"offshore",affordable?"Option rendue : prix trop bas pour démarrer le pilote.":"Option rendue : trésorerie insuffisante pour démarrer le pilote."));
    }else{
     a.state="pilot";a.until=f.tick+18*DAY;
     ledger.push({i:a.i,deltaCents:-a.pilotCostCents});
     const powerAtShore=a.powerMW*lim((f.windAt?.(a.z)??8)/11,0,1);
     add(state,f.tick,event(a,"offshore","Pilote en service sur le marché régional, hors parc du joueur.",{
      powerMW:a.powerMW,amountCents:-a.pilotCostCents,deltaEURPerMWh:Math.round(-powerAtShore*.44*100)/100}));
    }
   }
  }
  for(const [site,t] of Object.entries(state.rights))if(t<=f.tick)delete state.rights[site];
  state.offers=state.offers.filter(q=>position(state,q.site,f.tick)?.i===q.i);
  for(const p of state.pacts){
   if(p.due>f.tick)continue;
   const a=position(state,p.site,f.tick), active=a?.i===p.i&&a.state==="pilot";
   const paid=active||!rival(f,p.i)?p.escrowCents:Math.round(p.principalCents*.8);
   settlements.push({i:p.i,playerDeltaCents:paid,rivalDeltaCents:p.escrowCents-paid,escrowDeltaCents:-p.escrowCents});
   add(state,f.tick,{kind:"partenariat",rivalIndex:p.i,rivalName:p.rivalName,site:p.site,z:p.z,place:p.place,headline:active?"Versement du partenariat : pilote exploité.":!rival(f,p.i)?"Partenariat clos : libération du séquestre en faveur du joueur.":"Pilote interrompu : restitution contractuelle partielle.",amountCents:paid});
  }
  state.pacts=state.pacts.filter(p=>p.due>f.tick);
  if(f.tick%DAY!==72||!f.sites.length||f.tick<3*DAY)return {state,ledger,settlements};
  const day=Math.floor(f.tick/DAY);
  if(day%4===3&&Object.keys(state.positions).length<2&&f.priceEURPerMWh>=45){
   const occupied=new Set(f.occupied);
   const candidates=f.sites.filter(s=>!position(state,s.id,f.tick)&&!state.rights[s.id]&&!occupied.has(s.id)).flatMap(s=>f.rivals
    .filter(r=>r.scope==="local"||r.gen==="wind").filter(r=>!Object.values(state.positions).some(a=>a.i===r.i))
    .map(r=>{
     const cost=10000000+s.km*350000;
     const powerMW=Math.min(s.cableLimitMW,Math.max(3,Math.round(s.windMeanMS*1.5-s.depthM*.015)));
     const pilotCostCents=65000000+powerMW*5500000+s.km*900000;
     const available=r.cashCents+ledger.filter(l=>l.i===r.i).reduce((a,l)=>a+l.deltaCents,0);
     const score=s.windMeanMS*10-s.km*.42-s.depthM*.038+(r.gen==="wind"?21:0)+(r.focus===s.shoreZone?12:0)+Math.min(9,Math.max(0,r.delivered??0));
     return {site:s.id,siteName:s.name,z:s.shoreZone,i:r.i,rivalName:r.name,optionCostCents:cost,pilotCostCents,powerMW,score,available};
    })).filter(a=>a.available>a.optionCostCents+a.pilotCostCents+250000000);
   candidates.sort((a,b)=>b.score-a.score||a.i-b.i||a.site.localeCompare(b.site));
   const a=candidates[0];
   if(a){const {score,available,...terms}=a;
    const row=state.positions[a.site]={...terms,state:"reserved",readyAt:f.tick+2*DAY,until:f.tick+3*DAY,startedAt:f.tick};
    ledger.push({i:a.i,deltaCents:-a.optionCostCents});
    add(state,f.tick,event(row,"offshore","Option portuaire et maritime réservée ; dépôt, vent et trajet câble comparés.",{amountCents:-row.optionCostCents}));
   }
  }
  for(const a of Object.values(state.positions)){
   const r=rival(f,a.i);
   if(a.state!=="pilot"||a.startedAt+3*DAY>f.tick||!r)continue;
   if(!state.offers.some(q=>q.site===a.site&&q.kind==="partnership")&&!state.pacts.some(q=>q.site===a.site)&&a.until>=f.tick+7*DAY&&(a.lastPartnership??-99999)+5*DAY<=f.tick&&f.priceEURPerMWh>=55&&r.cashCents>=300000000){
    const offer={id:state.seq++,kind:"partnership",i:a.i,rivalName:a.rivalName,site:a.site,z:a.z,place:a.siteName,amountCents:42000000,payoutCents:45360000,expires:f.tick+2*DAY};
    a.lastPartnership=f.tick;state.offers.push(offer);add(state,f.tick,event(a,"offre","Proposition de cofinancement du pilote (5 jours).",{amountCents:offer.amountCents}));
   }
   if(!state.offers.some(q=>q.site===a.site&&q.kind==="buyout")&&!state.pacts.some(q=>q.site===a.site)&&a.until>=f.tick+4*DAY&&(a.lastBuyout??-99999)+5*DAY<=f.tick&&
      (f.priceEURPerMWh<80||f.volatilityEURPerMWh>=10||r.cashCents<700000000)){
    const offer={id:state.seq++,kind:"buyout",i:a.i,rivalName:a.rivalName,site:a.site,z:a.z,place:a.siteName,amountCents:Math.round(a.optionCostCents*1.2),expires:f.tick+2*DAY};
    a.lastBuyout=f.tick;state.offers.push(offer);add(state,f.tick,event(a,"offre","Droit maritime proposé au rachat : aucun ouvrage transféré.",{amountCents:offer.amountCents}));
   }
  }
  return {state,ledger,settlements};
 }
 const token=q=>['ci1',q.id,q.i,q.site,q.amountCents,q.payoutCents??0,q.expires].join(':');
 function reason(state,f,q){
  if(!q||q.expires<=f.tick||!rival(f,q.i)||position(state,q.site,f.tick)?.i!==q.i)return "Offre expirée ou projet indisponible.";
  if(f.playerCashCents<q.amountCents)return "Trésorerie insuffisante.";
  if(q.kind==="partnership"&&rival(f,q.i).cashCents+q.amountCents<q.payoutCents)return "Le concurrent ne peut pas couvrir le séquestre.";
  return "";
 }
 function accept(prev,f,id,ticket,tick=f.tick){
  const q=prev?.offers?.find(q=>q.id===id);
  const no=reason(prev,f,q);
  if(no||ticket!==token(q))return {ok:false,reason:no||"Conditions modifiées : rouvre l’offre."};
  const state=structuredClone(prev),a=state.positions[q.site];
  state.offers=state.offers.filter(x=>x.site!==q.site);
  const escrowDeltaCents=q.kind==="partnership"?q.payoutCents:0;
  if(escrowDeltaCents)state.pacts.push({...q,principalCents:q.amountCents,escrowCents:escrowDeltaCents,due:tick+5*DAY});
  else{delete state.positions[q.site];state.rights[q.site]=tick+5*DAY;}
  add(state,tick,event(a,q.kind==="partnership"?"partenariat":"rachat",
   q.kind==="partnership"?"Partenariat signé, échéance à cinq jours.":"Droit d’instruction réservé au joueur pour cinq jours ; travaux non compris.",{amountCents:-q.amountCents}));
  return {ok:true,state,i:q.i,playerDeltaCents:-q.amountCents,rivalDeltaCents:q.amountCents-escrowDeltaCents,escrowDeltaCents,
   message:q.kind==="partnership"?"Partenariat signé. Montant de sortie placé sous séquestre.":"Droit d’instruction racheté. Lance la concession sous cinq jours ; aucun parc n’a été transféré."};
 }
 function tenderScore(r,o,min,{priceEURPerMWh=60,z=null}={}){
  const fit={renew:['solar','wind','hydro'],gas:['gas'],storage:['solar','hydro'],service:['gas','hydro'],flex:['wind','hydro']};
  const match=fit[o.k]?.includes(r.gen)?1:0;
  const exposed=o.k==='gas'&&r.gen!=='gas'?lim((priceEURPerMWh-70)/80,0,1):0;
  return (o.priority?8:o.followOn?4:0)+Math.min(3,r.cap/min)+.55*match-.65*exposed+(z===o.z?.2:0);
 }
 return {blank,step,accept,reason,token,position,pressure,add,tenderScore};
})();
