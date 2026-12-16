// Fictional compute contracts: the Worker owns eligibility, metering and all writes.
const vdC7Storage="volt.compute7.pending.v1";
const vdC7Panel={drafts:{},pending:null,quote:null,receipt:null,busy:false,message:""};
const vdC7Label={hpc:"Calcul haute performance (HPC)",zk:"Preuves ZK",depin:"Infrastructure décentralisée (DePIN)"};
const vdC7Link={heat:"Valorisation de chaleur",curtailment:"Effacement réseau"};
const vdC7Unit=(n,u,d=2)=>Number.isFinite(n)?unit(n,u,d):"—";
const vdC7Money=n=>vdC7Unit(Number.isFinite(n)?n/100:null,"€");
const vdC7Date=t=>Number.isSafeInteger(t)?(typeof caseMoment==="function"?caseMoment(t):"Pas "+t):"—";
const vdC7Row=(k,v)=>'<div><dt>'+e(k)+'</dt><dd>'+e(v)+'</dd></div>';
const vdC7Btn=(k,l,disabled=false,attrs="")=>'<button type=button class="btn '+(k==="submit"?"primary":"ghost")+'" data-c7-action="'+k+'" '+attrs+(disabled?" disabled":"")+'>'+e(l)+'</button>';
const vdC7Scope=(g,d)=>g?.marketOrderScope??d?.scope??null;
function vdC7Pending(){
 try{return JSON.parse(localStorage.getItem(vdC7Storage)??"null")??vdC7Panel.pending;}catch{return vdC7Panel.pending;}
}
function vdC7Remember(p){
 vdC7Panel.pending=p;
 try{if(p)localStorage.setItem(vdC7Storage,JSON.stringify(p));else localStorage.removeItem(vdC7Storage);}catch{}
}
function vdC7Redraw(){if(document.getElementById("vd-c7-desk")&&snapshot)show(snapshot,true);}
function vdC7Call(op,payload={}){return api("/api/play",{view:typeof tab!=="undefined"&&tab==="ops"?"ops":"mining",op,...payload});}
const vdC7Tokens=n=>vdC7Unit(Number.isFinite(n)?n/1e6:null,"jetons simulés",6);
const vdC7State={active:"En cours",completed:"Livré",shortfall:"Livraison incomplète"};
const vdC7Kind=q=>q?.kind==="upgrade"?"Modernisation post-quantique":vdC7Label[q?.lot]??"Lot de calcul";
const vdC7Numbers=(source,k,u,d=2)=>vdC7Row(k,vdC7Unit(source,u,d));
function vdC7Terms(q){
 if(q.kind==="upgrade")return vdC7Row("Débit à la confirmation",vdC7Money(q.costCents))+vdC7Row("Échéance de transition PQ",vdC7Date(q.pqDeadlineTick));
 return vdC7Row("Couplage",vdC7Link[q.link]??q.link)+
 vdC7Row("Fenêtre simulée",vdC7Date(q.startTick)+" → "+vdC7Date(q.endTick))+
 vdC7Numbers(q.powerKW,"Puissance nominale","kW")+
 vdC7Numbers(q.bandwidthMbps,"Débit requis","Mbit/s",0)+vdC7Numbers(q.storageGB,"Stockage requis","Go",0)+
 (q.lot==="hpc"?vdC7Row("Recette maximale (service effectivement livré)",vdC7Money(q.maximumRewardCents))+
 vdC7Row("Pénalité SLA maximale",vdC7Money(q.maximumPenaltyCents)):
 vdC7Row("Récompense maximale hors caisse",vdC7Tokens(Number.isFinite(q.microtokensPerTick)&&Number.isFinite(q.durationTicks)?q.microtokensPerTick*q.durationTicks:null)))+
 (q.pqDegraded?vdC7Row("Risque de transition PQ","Activité dégradée après le "+vdC7Date(q.pqDeadlineTick)):"");
}
function vdC7Receipt(r){
 if(!r)return "";
 const v=r.result??r;
 return `<section class=vd-c7-box data-c7-receipt aria-label="Reçu serveur"><h3>Reçu · ${e(vdC7Kind(v))}</h3><dl>${vdC7Row("Référence",r.requestRef??r.requestId??v.requestId??v.id)}${vdC7Terms(v)}</dl>
 ${r.replayed||v.replayed?"<p>Reçu récupéré. Aucun second mouvement.</p>":""}</section>`;
}
function vdC7Rack(r,d,disabled){
 const id=r.id,idAttrs='data-id="'+e(id)+'"'+(typeof id==="number"?' data-numeric="1"':""),draft=vdC7Panel.drafts[id]??{},owned=(d.upgrades??[]).some(u=>u.rackId===id);
 const l=(d.links??[]).find(l=>l.sectorId===r.sectorId), capacity=(name,tag)=>vdC7Numbers(l?.[name],tag,"kW");
 const engaged=r.busy===true||(d.lots??[]).some(l=>l.rackId===r.id&&l.status==="active");
 const locked=disabled||r.ready===false||engaged;
 return `<article class=vd-c7-box data-c7-rack="${e(id)}"><h4>${e(r.label??"Baie nº "+id)} · ${e(r.zoneName??"Secteur "+r.sectorId)}</h4>
 <dl>${vdC7Row("Statut",r.ready===false?"Indisponible":engaged?"Engagée":"Disponible")}
 ${vdC7Numbers(r.powerKW,"Puissance disponible","kW")}
 ${vdC7Numbers(r.bandwidthMbps,"Débit de la baie","Mbit/s",0)}
 ${vdC7Numbers(r.storageGB,"Stockage de la baie","Go",0)}
 ${capacity("heatCapacityKW","Capacité de valorisation thermique")}${capacity("curtailmentCapacityKW","Capacité d’effacement")}
 ${vdC7Row("Compatibilité PQ",owned?"Modernisée":r.pqEnrolled?"Nouvelles conditions":"Parc historique · droits acquis")}</dl>
 <form class=vd-c7-form data-c7-form ${idAttrs}>
 <label>Activité<select name=lot>${Object.entries(vdC7Label).map(([value,label])=>'<option value="'+value+'" '+((draft.lot??"hpc")===value?"selected":"")+'>'+e(label)+'</option>').join("")}</select></label>
 <label>Couplage<select name=link>${Object.entries(vdC7Link).map(([value,label])=>'<option value="'+value+'" '+((draft.link??"heat")===value?"selected":"")+'>'+e(label)+'</option>').join("")}</select></label>
 <label>Durée en pas de 5 min<input type=number name=durationTicks min=12 max=2016 step=1 required value="${e(draft.durationTicks??288)}"></label>
 <button class="btn ghost" ${locked?"disabled":""}>Calculer le devis</button></form>
 ${owned?"":vdC7Btn("upgrade","Chiffrer la modernisation PQ",locked,idAttrs)}</article>`;
}
function vdC7Lot(l,d){
 const p=(d.lastRows??[]);const meter=Array.isArray(p)?p.find(r=>r.id===l.id):null;
 return `<article class=vd-c7-box data-c7-lot="${e(l.id)}"><h4>${e(vdC7Kind(l))} · ${e(vdC7State[l.status]??l.status)}</h4>
 <dl>${vdC7Row("Baie / couplage","nº "+l.rackId+" · "+(vdC7Link[l.link]??l.link))}
 ${vdC7Row("Fenêtre",vdC7Date(l.startTick)+" → "+vdC7Date(l.endTick))}
 ${vdC7Numbers(l.consumedWh/1000,"Électricité consommée cumulée","kWh",3)}
 ${vdC7Numbers(l.heatWh/1000,"Chaleur valorisée cumulée","kWh",3)}
 ${meter?vdC7Numbers(meter.powerKW,"Puissance au dernier pas","kW",3)+vdC7Numbers(meter.heatKW,"Chaleur au dernier pas","kW",3)+vdC7Row("Effet PQ au dernier pas",meter.pqDegraded?"Dégradé":"Non dégradé"):""}
 ${l.lot==="hpc"?vdC7Row("Recette encaissée",vdC7Money(l.rewardCents))+vdC7Row("Pénalité SLA débitée",vdC7Money(l.penaltyCents)):vdC7Row("Jetons crédités (hors caisse)",vdC7Tokens(l.microtokens))}
 </dl></article>`;
}
function vdCompute7Desk(g,u){
 const d=u?.compute7;
 if(!d)return '<section class=vd-c7 id=vd-c7-desk><h2>Calcul flexible et contrats</h2><p>Relevé serveur indisponible.</p></section>';
 const scope=vdC7Scope(g,d),p=vdC7Pending(),locked=vdC7Panel.busy||!!p;
 const q=vdC7Panel.quote?.scope===scope?vdC7Panel.quote.quote:null;
 const receipt=vdC7Panel.receipt?.scope===scope?vdC7Panel.receipt.receipt:null;
 const lots=d.lots??[],racks=d.racks??[],historic=lots.filter(l=>l.status!=="active").slice(-12).reverse();
 return `<section class="mkt-terminal vd-c7" id="vd-c7-desk">
 <p class=label>Calcul flexible</p><h2>Contrats IA/HPC, ZK et DePIN</h2>
 <p>Les baies GPU ne gagnent que sur le calcul mesuré ; le service électrique public garde la priorité. L’effacement utilise de l’énergie qui aurait été écrêtée. La chaleur n’est créditée que si elle est effectivement récupérée.</p>
 <div class=vd-c7-grid><section class=vd-c7-box><h3>Transition post-quantique (PQ)</h3>
 <p>Échéance : <strong data-c7-pq-deadline>${e(vdC7Date(d.pqDeadlineTick))}</strong>. Les lots et contrats historiques gardent leur rendement. À partir de ce jalon, seuls les nouveaux engagements, renouvellements et conversions volontaires non modernisés réalisent 60 % du travail pour la même énergie. Une modernisation reste possible sur devis, y compris pour le parc historique.</p></section>
 <section class=vd-c7-box><h3>Récompenses hors caisse</h3><dl>${vdC7Row("ZK",vdC7Tokens(d.tokens?.zk??0))}${vdC7Row("DePIN",vdC7Tokens(d.tokens?.depin??0))}</dl><p>Jetons fictifs non encaissés. Aucun transfert réel ni crédit en euros.</p><dl>${vdC7Numbers(d.miningRecoveredHeatMWh,"Chaleur minière récupérée sur le dernier pas (mesure instantanée)","MWh",4)}</dl></section></div>
 <p id=vd-c7-status role=status>${e(vdC7Panel.message)}</p>
 ${p?`<section class="vd-c7-box warn"><h3>Réponse non confirmée</h3><p>Référence : ${e(p.requestRef)}. Ne crée pas de deuxième ordre.</p>${p.scope===scope?vdC7Btn("resume","Rejouer la même référence",vdC7Panel.busy):vdC7Btn("discard","Écarter la référence de l’ancienne campagne",vdC7Panel.busy)}</section>`:""}
 ${q?`<section class=vd-c7-box data-c7-quote><h3>Devis · ${e(vdC7Kind(q))}</h3><dl>${vdC7Terms(q)}</dl><p>${e(q.message??"Aucun effet avant confirmation du serveur.")}</p><div class=vd-c7-actions>${vdC7Btn("submit","Confirmer le devis",locked)}${vdC7Btn("cancel","Annuler",locked)}</div></section>`:""}
 ${vdC7Receipt(receipt)}
 <details><summary>Exigences nominales par activité</summary><dl>
 ${Object.entries(d.specs??{}).map(([k,x])=>vdC7Row(vdC7Label[k]??k,vdC7Unit(x.powerKW,"kW")+" · "+vdC7Unit(x.bandwidthMbps,"Mbit/s",0)+" · "+vdC7Unit(x.storageGB,"Go",0))).join("")}</dl></details>
 <h3>Baies et prérequis</h3>
 ${racks.length?`<div class=vd-c7-grid>${racks.map(r=>vdC7Rack(r,d,locked)).join("")}</div>`:"<p>Aucune baie GPU : installe et raccorde une baie dans Minage avant de signer.</p>"}
 <h3>Lots et bilans</h3>
 ${lots.length?`<div class=vd-c7-grid>${lots.filter(l=>l.status==="active").concat(historic).map(l=>vdC7Lot(l,d)).join("")}</div>`:"<p>Aucun lot enregistré.</p>"}
 ${d.receipts?.length?`<details><summary>Derniers reçus serveur</summary><div class=vd-c7-grid>${d.receipts.slice(0,6).map(vdC7Receipt).join("")}</div></details>`:""}
 </section>`;
}
const vdC7NowScope=()=>vdC7Scope(snapshot?.game,snapshot?.ui?.compute7);
const vdC7Error=(r,x)=>r?.error??r?.reason??r?.message??x;
const vdC7RackId=el=>el.dataset.numeric==="1"?Number(el.dataset.id):el.dataset.id;
function vdC7Form(f){
 const d=new FormData(f);
 return {kind:"start",rackId:vdC7RackId(f),lot:d.get("lot"),link:d.get("link"),durationTicks:Number(d.get("durationTicks"))};
}
async function vdC7Preview(params){
 if(vdC7Panel.busy||vdC7Pending())return;
 const scope=vdC7NowScope();
 if(!scope){vdC7Panel.message="Campagne non identifiée. Actualise le relevé.";vdC7Redraw();return;}
 vdC7Panel.busy=true;vdC7Panel.quote=null;vdC7Panel.message="";
 try{
  const r=await vdC7Call("compute7Quote",{quote:params});
  if(vdC7NowScope()!==scope)return;
  const token=r?.quote?.token??r?.token;
  if(r?.ok&&r.quote?.ok!==false&&token&&r.scope===scope)vdC7Panel.quote={quote:r.quote,token,params,scope};
  else vdC7Panel.message=vdC7Error(r?.quote?.ok===false?r.quote:r,"Devis indisponible.");
 }catch{vdC7Panel.message="Impossible d’obtenir le devis. Aucun ordre n’a été envoyé.";}
 finally{vdC7Panel.busy=false;vdC7Redraw();}
}
async function vdC7Order(p){
 if(vdC7Panel.busy||p.scope!==vdC7NowScope())return;
 vdC7Remember(p);vdC7Panel.busy=true;vdC7Panel.message="Confirmation serveur en cours…";vdC7Redraw();
 try{
  const r=await vdC7Call("compute7Order",p);
  if(r?.ok&&r.receipt&&r.scope===p.scope){
   vdC7Remember(null);vdC7Panel.quote=null;
   vdC7Panel.receipt={receipt:r.receipt,scope:p.scope};
   vdC7Panel.message="Reçu serveur confirmé.";
   if(document.getElementById("vd-c7-desk")&&vdC7NowScope()===p.scope)await read(true);
  }else if(r?.definitive===true||[400,422].includes(r?.status)){
   vdC7Remember(null);vdC7Panel.quote=null;vdC7Panel.message=vdC7Error(r,"Ordre refusé. Demande un nouveau devis.");
  }else vdC7Panel.message="Statut inconnu. Rejoue exactement la même référence.";
 }catch{vdC7Panel.message=vdC7Pending()?"Réponse interrompue. Rejoue exactement la même référence.":"Reçu confirmé. Actualise le relevé si nécessaire.";}
 finally{vdC7Panel.busy=false;vdC7Redraw();}
}
if(typeof document!=="undefined"){
 document.addEventListener("input",ev=>{
  const f=ev.target?.closest?.("#vd-c7-desk [data-c7-form]");
  if(f)vdC7Panel.drafts[vdC7RackId(f)]=vdC7Form(f);
 });
 document.addEventListener("submit",ev=>{
  const f=ev.target?.closest?.("#vd-c7-desk [data-c7-form]");
  if(f){ev.preventDefault();void vdC7Preview(vdC7Form(f));}
 });
 document.addEventListener("click",ev=>{
  const b=ev.target?.closest?.("#vd-c7-desk [data-c7-action]");
  if(!b||b.disabled||vdC7Panel.busy)return;
  const action=b.dataset.c7Action,p=vdC7Pending(),scope=vdC7NowScope();
  if(action==="resume"&&p?.scope===scope){void vdC7Order(p);return;}
  if(action==="discard"&&p&&p.scope!==scope){vdC7Remember(null);vdC7Panel.message="Référence locale écartée. Aucun ordre envoyé.";vdC7Redraw();return;}
  if(p)return;
  if(action==="upgrade"){void vdC7Preview({kind:"upgrade",rackId:vdC7RackId(b)});return;}
  if(action==="cancel"){vdC7Panel.quote=null;vdC7Redraw();return;}
  const q=vdC7Panel.quote;
  if(action==="submit"&&q?.scope===scope&&q.token)void vdC7Order({quote:q.params,token:q.token,scope,requestRef:crypto.randomUUID()});
 });
}
