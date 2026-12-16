let lot4MaritimeScope="coast",lot4MaritimeSite=null;
const lot4Money=c=>unit(c/100,"€",2);
const lot4Time=t=>unit(t/288,"j simulés",2);
const lot4Volume=(n,u)=>unit((n??0)/1000,u,3);
const lot4Flow=(n,u)=>unit((n??0)*.012,u+"/h",2);
const lot4Stage={award:"Concession attribuée",port:"Base portuaire prête",windfarm:"Parc construit",cable:"Raccordée, essais à commander",commission:"En essais",online:"En service",construction:"En construction",active:"En exploitation",stopped:"À l’arrêt",incident:"Incident d’exploitation"};
const lot4Legs={award:"Instruction de concession",port:"Base portuaire",windfarm:"Fondations et parc",cable:"Raccordement sous-marin",commission:"Mise en service"};
function lot4StageText(site){
 const p=site.project;
 if(!p)return site.competition?(site.competition.state==="pilot"?"Pilote concurrent · ":"Option concurrente · ")+site.competition.rivalName:"Consultation maritime";
 if(p.pending)return (lot4Legs[p.stage]??"Lot")+" · en cours";
 if(p.stage==="online"&&!p.supply?.shoreConnected)return "En service · poste côtier hors réseau";
 return lot4Stage[p.stage]??"En instruction";
}
function lot4OffshoreTable(rows){
 if(!rows?.length)return "";
 return '<div class=mkt-scroll role=region tabindex=0 aria-label="Puissances offshore"><table class=mkt-table><thead><tr><th scope=col>Site</th><th scope=col>Vent</th><th scope=col>Brute</th><th scope=col>Pertes câble</th><th scope=col>Écrêtage câble</th><th scope=col>Rive hors réseau</th><th scope=col>À la côte</th><th scope=col>Injectée après réseau</th></tr></thead><tbody>'+
  rows.map(r=>'<tr><th scope=row>'+e(r.name??r.site)+'</th><td>'+unit(r.windMS,"m/s",1)+'</td><td>'+unit(r.grossMW,"MW",3)+'</td><td>'+unit(r.lossMW,"MW",3)+'</td><td>'+unit(r.curtailedMW,"MW",3)+'</td><td>'+unit(r.disconnectedMW,"MW",3)+'</td><td>'+unit(r.offeredMW,"MW",3)+'</td><td>'+unit(r.deliveredMW,"MW",3)+'</td></tr>').join("")+'</tbody></table></div>';
}
function lot4MaritimeMap(sites,id){
 const scale={europe:[-12,40,19,58],france:[-5,42,9,53],coast:[4.55,42.4,6.75,43.58]}[lot4MaritimeScope];
 const position=geo=>[(geo[0]-scale[0])/(scale[2]-scale[0])*100,(scale[3]-geo[1])/(scale[3]-scale[1])*100];
 // Simplified schematic coastline, no real bathymetry or concession boundaries.
 const coastline=[[-10,58],[19,58],[16,45],[10,44],[7.6,43.75],[6.24,43.10],[5.73,43.07],[5.37,43.26],[4.96,43.42],[4.45,43.32],[3,42.75],[1.4,41.2],[-2.0,43.22],[-1.3,46.8],[-4.95,48.4],[-5.2,49.4],[-3.2,50.1],[-6,55.3]];
 const line=coastline.map(x=>position(x).join(",")).join(" ");
 return '<div class=vd-maritime-map data-scope="'+e(lot4MaritimeScope)+'">'+
  '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id=volt-sea-grid width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 0H10M0 0V10" stroke="#8bd8fa" stroke-width=".18" opacity=".26"/></pattern></defs><rect width="100" height="100" fill="url(#volt-sea-grid)"/><polygon points="'+line+'" fill="#213342" stroke="#6a8e9c" stroke-width=".35"/></svg>'+
  '<p class=vd-maritime-water>MER MÉDITERRANÉE · SITES SIMULÉS</p>'+
  sites.map(s=>{const [x,y]=position(s.geo),positionText='--map-x:'+Math.max(4,Math.min(96,x)).toFixed(3)+'%;--map-y:'+Math.max(12,Math.min(88,y)).toFixed(3)+'%';
   return '<button type=button class="vd-maritime-pin" style="'+positionText+'" data-a="lot4-site" data-site="'+e(s.id)+'" aria-pressed="'+String(id===s.id)+'" aria-label="'+e(s.name+' · '+lot4StageText(s))+'"><i aria-hidden=true></i><span>'+e(s.name)+'</span></button>';}).join("")+
  '</div>';
}
function lot4OffshoreScreen(g,u){
 const data=u.offshore;
 if(!data)return '<p role=status>Lecture des concessions maritimes…</p>';
 const site=data.sites.find(s=>s.id===lot4MaritimeSite)??data.sites[0];
 if(!site)return card("Atlas maritime","<p>Aucune concession simulée n’est ouverte pour ton siège dans ce lot. Les scénarios du Golfe de Fos et du Var sont liés au siège Aix.</p>");
 const p=site.project, power=(data.power??[]).map(x=>({...x,name:data.sites.find(s=>s.id===x.site)?.name}));
 const scopes=[["europe","Europe"],["france","France"],["coast","Secteurs côtiers"]].map(([k,label])=>button("lot4-sea-scope",label,'data-k="'+k+'" aria-pressed="'+String(lot4MaritimeScope===k)+'"',lot4MaritimeScope===k?"primary":"ghost")).join("");
 const roster=data.sites.map(x=>'<tr><th scope=row>'+button("lot4-site",e(x.name),'data-site="'+e(x.id)+'" aria-pressed="'+String(site.id===x.id)+'"',site.id===x.id?"primary":"ghost")+'</th><td>'+e(lot4StageText(x))+'</td><td>'+unit(x.depthM,"m",0)+'</td><td>'+unit(x.km,"km",0)+'</td><td>'+unit(x.windMeanMS,"m/s",1)+'</td></tr>').join("");
 const defaults=site.competition&&!p?'<p class=warn>Le concurrent détient le droit jusqu’au ' + e(caseMoment(site.competition.until)) + '. Consulte le journal : les offres sont facultatives.</p>':p?'<p class=meta>Dimensions figées après attribution.</p>':
  '<div class=vd-lot4-form><label>Fondations<select id=vd-offshore-foundation>'+site.foundations.map(x=>'<option value="'+e(x)+'">'+(x==="fixed"?"Posées":"Flottantes")+'</option>').join("")+
  '</select></label><label>Nombre d’éoliennes<input id=vd-offshore-units type=number min=1 max="'+site.maxUnits+'" value=1></label></div>'+
  button("lot4-quote","Étudier l’implantation",'data-op="offshoreApply" data-site="'+e(site.id)+'"',"primary");
 const step=p?.nextQuote?.current;
 const file='<section class=card><p class=label>IMPLANTATION MARITIME · '+e(site.port)+'</p><h2>'+e(site.name)+'</h2><p><span class="chip '+(p?.stage==="online"?"good":"")+'">'+e(lot4StageText(site))+'</span></p>'+
   row("Profondeur d’eau simulée",unit(site.depthM,"m",0))+row("Distance sous-marine",unit(site.km,"km",0))+row("Limite du câble à la côte",unit(site.cableLimitMW,"MW",0))+
   row("Port et accès",e(site.port+" · "+site.portClass))+row("Vent maritime moyen simulé",unit(site.windMeanMS,"m/s",1))+
   (p?row("Fondations retenues",e(p.quote.foundationName))+row("Puissance nominale",unit(p.quote.capacityMW,"MW",0))+row("Entretien portuaire / naval",lot4Money(p.quote.maintenanceCentsPerHour)+"/h")+
     (p.pending?row("Échéance du lot",e(caseMoment(p.due))):"")+(step?button("lot4-quote","Examiner : "+e(step.name),'data-op="offshoreAdvance" data-site="'+e(site.id)+'" data-step="'+e(step.id)+'"',"primary"):"")+
     '<details data-live-details="offshore-journal"><summary>Lots réglés et références</summary>'+p.journal.map(q=>row(e(lot4Legs[q.id]),lot4Money(q.paidCents)+" · "+e(q.ref))).join("")+'</details>':defaults)+'</section>';
 return '<header class=vd-lot4-head><div><p class=label>ATLAS / CONCESSIONS</p><h2>Implantations maritimes</h2><p>Consultation, concession, poste côtier et injection : quatre états à vérifier séparément.</p></div><div class=group>'+scopes+'</div></header>'+
  '<div class=vd-lot4-columns><div class=stack>'+lot4MaritimeMap(data.sites,site.id)+'<div class=mkt-scroll><table class=mkt-table><thead><tr><th scope=col>Zone</th><th scope=col>État</th><th scope=col>Profondeur</th><th scope=col>Câble</th><th scope=col>Vent</th></tr></thead><tbody>'+roster+'</tbody></table></div>'+
  (power.length?card("Injection suivie par Conduite",lot4OffshoreTable(power)):"")+'</div><section class=stack>'+file+'</section></div>';
}
function lot4AvalLink(){
 return '<section class="card vd-lot4-switch"><div><p class=label>CHAÎNE COMBUSTIBLES / AVAL</p><h3>Négoce, livraisons et dépôts</h3><p>Les cuves contiennent uniquement du combustible traité et livrable aux centrales.</p></div>'+
  button("view","Ouvrir l’amont · extraction et traitement",'data-v="upstream"',"ghost")+'</section>';
}
function lot4UpstreamScreen(g,u){
 const m=u.upstream;if(!m)return '<p role=status>Lecture de l’amont…</p>';
 const projects=m.assets.map(a=>{
  const d=a.design,last=a.last??{},tot=a.totals;
  const btn=a.stage==="stopped"||a.stage==="active"?button("lot4-quote",a.on?"Arrêter":"Mettre en service",'data-op="upstreamActivate" data-id="'+a.id+'" data-enable="'+(!a.on?1:0)+'"',"primary"):"";
  return '<section class=card id="vd-upstream-'+a.id+'" tabindex="-1"><p class=label>'+e(a.place)+' · '+e(a.logistics)+'</p><h3>'+e(d.label)+' · nº '+a.id+'</h3><p><span class="chip '+(a.stage==="active"?"good":a.stage==="incident"?"warn":"")+'">'+e(lot4Stage[a.stage]??a.stage)+'</span></p>'+
   (a.stage==="construction"?row("Livraison",e(caseMoment(a.readyAt))):a.stage==="incident"?row("Reprise après réparation",e(caseMoment(a.repairUntil))):"")+
   '<div class=vd-lot4-kpis><div><small>Brut non combustible</small><strong>'+lot4Volume(a.raw,a.unit+" équiv.")+'</strong></div><div><small>Traité en attente d’évacuation</small><strong>'+lot4Volume(a.product,a.unit)+'</strong></div><div><small>Entré dans le dépôt</small><strong>'+lot4Volume(tot.shipped,a.unit)+'</strong></div></div>'+
   row("Extraction au dernier pas",lot4Flow(last.extract,a.unit))+row("Traitement au dernier pas",lot4Flow(last.produced,a.unit))+row("Évacuation au dernier pas",lot4Flow(last.shipped,a.unit))+
   row("Pertes de traitement cumulées",lot4Volume(tot.loss,a.unit+" équiv."))+row("Exploitation et incidents",lot4Money(tot.costCents)+" · "+lot4Money(tot.incidentCents))+
   (a.depot?row("Dépôt aval nº "+a.depot.id,unit(a.depot.stock,a.unit,3)+" / "+unit(a.depot.capacity,a.unit,0)):'<p class=warn>Pas de dépôt aval compatible disponible. L’évacuation attend ; le brut ne peut pas alimenter une centrale.</p>')+btn+'</section>';
 }).join("");
 const opportunities=m.sites.flatMap(site=>site.quotes.map(q=>'<section class=card><p class=label>'+e(site.place)+' · '+e(q.logistics)+'</p><h3>'+e(q.label)+'</h3>'+
  row("Investissement",lot4Money(q.capexCents))+row("Débit d’extraction maximal",lot4Flow(q.extractMilliPerTick,q.unit))+
  row("Débit d’évacuation maximal",lot4Flow(q.haulMilliPerTick,q.unit))+row("Rendement du traitement",unit(q.yieldPermille/10,"%",0))+
  button("lot4-quote","Étudier ce gisement",'data-op="upstreamBuild" data-formation="'+e(q.formation)+'" data-z="'+site.z+'"',"primary")+'</section>')).join("");
 return '<header class=vd-lot4-head><div><p class=label>CONDUITE / AMONT</p><h2>Extraction et traitement</h2><p>Brut → traitement → évacuation → dépôt aval. Aucun stock brut n’est brûlé.</p></div>'+
  button("pc-part","Aval · dépôts et livraisons",'data-v="fuels" data-k="depot"',"ghost")+'</header>'+
  '<div class=vd-lot4-columns><div class=stack>'+(projects||card("Aucune installation amont","<p>Étudie une formation côtière. Les achats et stocks historiques restent dans les dépôts aval.</p>"))+'</div><section class=stack>'+
  (opportunities||card("Aucun gisement disponible","<p>Les formations amont de ce scénario sont ouvertes dans les secteurs côtiers détenus.</p>"))+'</section></div>';
}
function lot4ConduitePanels(u){
 const rows=(u.offshore?.power??[]).map(x=>({...x,name:u.offshore.sites.find(s=>s.id===x.site)?.name}));
 let text=rows.length?card("Offshore · du câble au réseau public",lot4OffshoreTable(rows)+button("view","Voir les concessions",'data-v="offshore"',"ghost")):"";
 const a=u.upstream?.assets??[];
 if(a.length)text+=card("Amont · flux vers les dépôts",a.map(x=>row(e(x.place+" · "+x.logistics),lot4Flow(x.last?.shipped,x.unit))).join("")+button("view","Voir extraction et traitement",'data-v="upstream"',"ghost"));
 return text;
}
const lot4IsOff=type=>type==="offshoreApply"||type==="offshoreAdvance";
const lot4IsInfra=type=>lot4IsOff(type)||type==="upstreamBuild"||type==="upstreamActivate"||type==="privateLinkBuild";
function lot4Payload(p){
 const type=p?.op??p?.k??p?.type;
 if(!lot4IsInfra(type))return null;
 if(type==="privateLinkBuild"){
  const capacityMW=Number(p.capacityMW??p.capacity);
  return typeof privateLinkKey==="function"&&privateLinkKey(p.sourceKey)&&privateLinkKey(p.targetKey)&&
   Number.isFinite(capacityMW)&&capacityMW>0?{type,sourceKey:p.sourceKey,targetKey:p.targetKey,capacityMW}:null;
 }
 if(lot4IsOff(type)&&/^(fos|var|provence)$/.test(p.site??""))
  return type==="offshoreApply"?{type,site:p.site,foundation:p.foundation,units:Number(p.units)}:{type,site:p.site,step:p.step};
 if(type==="upstreamBuild"&&["oil","gas"].includes(p.formation))return {type,formation:p.formation,z:Number(p.z)};
 if(type==="upstreamActivate"&&Number.isSafeInteger(Number(p.id))&&Number(p.id)>0)return {type,id:Number(p.id),on:typeof p.on==="boolean"?p.on:p.enable==="1"};
 return null;
}
function lot4OrderButton(p,token,label){
 const parts=Object.entries(p).filter(([k])=>k!=="type").map(([k,v])=>'data-'+(k==="on"?"enable":k)+'="'+e(k==="on"?(v?1:0):v)+'"').join(" ");
 return button("market-order-confirm",label,'data-k="'+e(p.type)+'" '+parts+(token?' data-q="'+e(token)+'"':""),"primary");
}
async function lot4QuoteUi(btn,a){
 if(busy||marketOrderBusy||btn.disabled)return;
 const pending=marketPending();
 if(pending?.invalid){toast("Référence locale indisponible. Aucun ordre envoyé.");return;}
 if(pending&&pending.scope===snapshot?.game?.marketOrderScope){marketPendingModal(pending);return;}
 const order=lot4Payload({...a,foundation:$("vd-offshore-foundation")?.value,units:$("vd-offshore-units")?.value});if(!order)return;
 const cancel=button("close","Annuler","","ghost");
 if(order.type==="upstreamActivate"){
  modal('<div class=label>CONDUITE / AMONT</div><h2>'+(order.on?"Démarrer":"Arrêter")+' l’installation nº '+order.id+'</h2><p>Pas de débit à la commande. Extraction, traitement et transport sont comptabilisés aux pas réellement exécutés.</p>'+lot4OrderButton(order,null,"Confirmer")+cancel);return;
 }
 const intent=voltBeginDialogIntent(btn);btn.disabled=true;
 try{
  const r=await api("/api/play",{op:"lot4Quote",view:lot4IsOff(order.type)?"offshore":"upstream",quote:order}),q=r?.ui?.lot4Quote;
  if(!voltDialogIsCurrent(intent))return;
  if(!q?.ok){toast(q?.reason??r?.error??"Devis non disponible.");return;}
  if(lot4IsOff(order.type)){
   modal('<div class=label>ATLAS / DEVIS OFFSHORE</div><h2>'+e(q.siteName)+'</h2><p>Simulation. Un poste disponible ne garantit pas toute la capacité du réseau public.</p>'+
    row("Profondeur et fondations",unit(q.depthM,"m",0)+" · "+e(q.foundationName))+row("Câble et plafond marin",unit(q.cableKm,"km",0)+" · "+unit(q.cableLimitMW,"MW",0))+
    row("Pertes du câble à ce barème",unit(q.cableLossRate*100,"%",2))+row("Base portuaire",e(q.port+" · "+q.portClass))+row("Surcoût logistique",lot4Money(q.portSurchargeCents))+
    row("Vent et puissance nominale",unit(q.windMeanMS,"m/s",1)+" · "+unit(q.capacityMW,"MW",0))+
    row("Budget total prévu, lots séparés",lot4Money(q.totalCents))+row("Ce lot : "+e(q.current.name),lot4Money(q.current.costCents)+" · "+lot4Time(q.current.ticks))+
    lot4OrderButton(order,q.token,"Engager ce lot")+cancel);
  }else modal('<div class=label>CONDUITE / DEVIS AMONT</div><h2>'+e(q.label)+'</h2>'+
   row("Investissement",lot4Money(q.capexCents))+row("Délai avant démarrage",lot4Time(q.ticks))+
   row("Extraction",lot4Flow(q.extractMilliPerTick,q.unit)+" équiv. · "+lot4Money(q.extractionCentsPerUnit)+"/unité brut")+
   row("Traitement",lot4Flow(q.treatMilliPerTick,q.unit)+" brut · "+unit(q.yieldPermille/10,"%",0)+" de rendement")+
   row("Évacuation du produit traité",lot4Flow(q.haulMilliPerTick,q.unit)+" · "+e(q.logistics))+
   row("Incident simulé",lot4Money(q.incidentCents)+" · "+unit(q.repairTicks/12,"h de réparation",1))+
   '<p>Ce devis n’inclut ni dépôt aval ni centrale. Le brut reste dans le tampon amont.</p>'+lot4OrderButton(order,q.token,"Commander la construction")+cancel);
 }catch{if(voltDialogIsCurrent(intent))toast("Devis interrompu. Aucun ordre envoyé.");}
 finally{if(btn.isConnected)btn.disabled=false;}
}
