// Campaign adapter: only an explicit successful stage command may mutate the save.
function offshoreCampaignSites(s){
 return Object.values(offshoreSites).filter(x=>x.hub===s.hq);
}
function offshoreCampaignQuote(s,siteId,foundation,units){
 const site=offshoreCampaignSites(s).find(x=>x.id===siteId);
 if(!site)return {ok:false,reason:'Cette concession simulée ne dépend pas de ton siège.'};
 const occupied=s.rule==='rivals'&&typeof COMPETITION!=='undefined'?COMPETITION.position(s.competition,siteId,s.t):null;
 if(occupied&&!s.rivals[occupied.i]?.acquired&&!s.offshoreProjects?.[siteId])return {ok:false,reason:'Option détenue par '+occupied.rivalName+' : consulte le journal de la concurrence.'};
 const p=s.offshoreProjects?.[siteId],progress=p?offshoreCampaignProgress(s,p):{next:'award'};
 if(!progress.next)return {ok:false,reason:'Aucun lot n’est disponible à ce stade.'};
 if(p&&(foundation!==undefined&&foundation!==p.quote.foundation||units!==undefined&&units!==p.quote.units))
  return {ok:false,reason:'Les dimensions de la concession attribuée ne peuvent pas changer.'};
 const q=p?.quote??offshoreQuote(siteId,foundation,units);
 if(!q.ok)return q;
 const current=q.steps.find(x=>x.id===progress.next);
 const state=p?.journal.at(-1)?.due??'initial';
 const token=['offshore-1',q.site,q.foundation,q.units,state,current.id,current.costCents,current.ticks].join(':');
 return {...q,token,current};
}
function offshoreCampaignProgress(s,project){
 const leg=project.journal.at(-1);
 if(!leg)return {stage:'unassigned',next:'award',due:null};
 if(leg.due>s.t)return {stage:leg.id,pending:true,next:null,due:leg.due};
 const next=offshoreSteps[offshoreSteps.indexOf(leg.id)+1];
 return next?{stage:leg.id,pending:false,next,due:null}:{stage:'online',pending:false,next:null,due:null};
}
function offshoreCampaignAct(s,a,{post}={}){
 if(!a||!['offshoreApply','offshoreAdvance'].includes(a.type))return [s,'Ordre offshore inconnu.'];
 const old=Object.hasOwn(s.offshoreProjects??{},a.site)?s.offshoreProjects[a.site]:null;
 let q,id;
 if(a.type==='offshoreApply'){
  if(old)return [s,'Un dossier existe déjà pour cette concession.'];
  q=offshoreCampaignQuote(s,a.site,a.foundation,a.units);id='award';
 }else{
  if(!old)return [s,'Concession introuvable.'];
  q=offshoreCampaignQuote(s,a.site);id=offshoreCampaignProgress(s,old).next;
  if(!id||a.step!==id)return [s,'Ce lot n’est pas disponible ou a déjà été enregistré.'];
 }
 if(!q?.ok)return [s,q?.reason??'Devis offshore non disponible.'];
 if(a.quote!==q.token)return [s,'Devis ancien ou absent. Aucun débit effectué.'];
 const leg=q.current;
 if(!leg||typeof post!=='function')return [s,'Comptabilisation offshore indisponible.'];
 if(!Number.isFinite(s.cash)||Math.round(s.cash*100000)<leg.costCents)return [s,'Trésorerie insuffisante pour ce lot.'];
 const n=structuredClone(s), reference='offshore:'+q.site+':'+id;
 if(post(n,leg.costCents,{ref:reference,site:q.site,step:id,label:leg.name})===false)return [s,'Le lot n’a pas été débité.'];
 const projects=n.offshoreProjects??={}, {token,current,...lockedQuote}=q,p=projects[q.site]??={quote:lockedQuote,journal:[]};
 p.journal.push({id,paidCents:leg.costCents,started:n.t,due:n.t+leg.ticks,ref:reference});
 return [n,leg.name+' : lot enregistré.'];
}
function offshoreCampaignSupply(s,{windAt}={}){
 return offshoreCampaignSites(s).flatMap(site=>{
  const p=s.offshoreProjects?.[site.id];if(!p)return [];
  const q=p.quote, {stage}=offshoreCampaignProgress(s,p);
  const windMS=offshoreWind(site,s.t,typeof windAt==='function'?windAt(q.shoreZone,site.id):undefined);
  const power=stage==='online'?offshorePower(q,windMS):{grossMW:0,lossMW:0,curtailedMW:0,offeredMW:0};
  const shoreConnected=Array.isArray(s.linked)&&s.linked.includes(q.shoreZone);
  return [{site:site.id,shoreZone:q.shoreZone,stage,windMS,capacityMW:q.capacityMW,cableLimitMW:q.cableLimitMW,
   maintenanceCentsPerHour:q.maintenanceCentsPerHour,navalBase:q.navalBase,...power,shoreConnected,
   disconnectedMW:shoreConnected?0:power.offeredMW,offeredMW:shoreConnected?power.offeredMW:0}];
 });
}
function offshoreCampaignView(s,options={}){
 const supply=Object.fromEntries(offshoreCampaignSupply(s,options).map(x=>[x.site,x]));
 return {simulated:true,sites:offshoreCampaignSites(s).map(x=>{
  const p=s.offshoreProjects?.[x.id], foundations=Object.keys(offshoreFoundation).filter(f=>offshoreQuote(x.id,f,1).ok);
  const nextQuote=p?offshoreCampaignQuote(s,x.id):null;
  const pvt=s.rule==='rivals'&&typeof COMPETITION!=='undefined'?COMPETITION.position(s.competition,x.id,s.t):null;
  const competition=pvt&&!s.rivals[pvt.i]?.acquired?{rivalName:pvt.rivalName,until:pvt.until,state:pvt.state}:null;
  return {...x,foundations,competition,project:p?{quote:p.quote,journal:p.journal,...offshoreCampaignProgress(s,p),
   token:nextQuote.ok?nextQuote.token:null,nextQuote:nextQuote.ok?nextQuote:null,supply:supply[x.id]}:null};
 })};
}
