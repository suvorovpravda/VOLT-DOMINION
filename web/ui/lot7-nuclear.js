// Civil game simulation only. The authenticated server owns every quote, schedule and transition.
const vdNuclearStore="volt.nuclear.civil.pending.v1", vdNuclearDrafts=new Map();
const vdNuclearUI={busy:false,quote:null,pending:null,receipt:null,note:"",scope:null,draftVersion:0};
const vdNuclearText=x=>e(String(x??""));
const vdNuclearNum=(x,unit="",digits=2)=>Number.isFinite(x)?x.toLocaleString("fr-FR",{maximumFractionDigits:digits})+(unit?" "+unit:""):"—";
const vdNuclearEUR=x=>Number.isFinite(x)?(x/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"}):"—";
const vdNuclearWhen=x=>Number.isSafeInteger(x)?caseMoment(x):"—";
const vdNuclearRow=(label,value)=>'<div class="vd-nuclear-row"><dt>'+vdNuclearText(label)+'</dt><dd>'+vdNuclearText(value)+'</dd></div>';
const vdNuclearButton=(id,text,{disabled=false,primary=false}={})=>'<button type="button" class="btn '+(primary?"primary":"ghost")+'" data-nuclear-click="'+id+'" '+(disabled?"disabled":"")+'>'+vdNuclearText(text)+'</button>';
function vdNuclearPending(){
 try{return JSON.parse(localStorage.getItem(vdNuclearStore)||"null")??vdNuclearUI.pending;}
 catch{return vdNuclearUI.pending;}
}
function vdNuclearSave(p){
 vdNuclearUI.pending=p;
 try{if(p)localStorage.setItem(vdNuclearStore,JSON.stringify(p));else localStorage.removeItem(vdNuclearStore);}catch{}
}
function vdNuclearScope(g,u){return u?.nuclearAdvanced?.scope??g?.marketOrderScope??null;}
function vdNuclearOnDesk(){return document.querySelector("#vd-nuclear-admin,#vd-nuclear-scada");}
function vdNuclearRepaint(){
 if(vdNuclearOnDesk()&&snapshot)show(snapshot,true);
}
const vdNuclearNames={smr:"Réacteur civil modulaire (SMR)",base_tranche:"Tranche de base avancée"};
const vdNuclearStatuses={maintenance:"Maintenance planifiée en cours",unavailable:"Indisponible",emergency:"Arrêt de sûreté simulé","safety-hold":"Veille de sûreté","fuel-empty":"Crédit-cycle épuisé","cooling-derate":"Disponibilité météo réduite",producing:"En production",idle:"En veille",review:"Instruction",permitted:"Autorisé",building:"En construction",online:"En service",denied:"Refusé",ramping:"Montée / descente graduelle",reload:"Rechargement",reloading:"Rechargement",scheduled:"Arrêt programmé",fuel:"Crédit-cycle épuisé",cooling:"Disponibilité réduite",off:"À l’arrêt",available:"Disponible",running:"En production",standby:"En réserve"};
const vdNuclearActions={file:"Déposer le dossier",start:"Lancer la construction",nuclearPolicy:"Enregistrer la consigne",nuclearReload:"Confirmer la livraison et l’arrêt",nuclearService:"Planifier la maintenance"};
function vdNuclearForm(kind,{id,zones,asset,targetPct=100,busy=false,draftScope}={}){
 const ident=kind+":"+String(id??asset??"");
 const draft=vdNuclearDrafts.get(draftScope+":"+ident);
 return `<form class="vd-nuclear-form" data-nuclear-form="${kind}" data-nuclear-id="${vdNuclearText(id??"")}" data-nuclear-asset="${vdNuclearText(asset??"")}" data-nuclear-draft="${vdNuclearText(ident)}">
 ${kind==="file"?`<label>Secteur<select name="z" required ${busy?"disabled":""}>${(zones??[]).map(x=>`<option value="${vdNuclearText(x.z)}" ${Number(draft?.z)===x.z?"selected":""}>${vdNuclearText(x.name)}</option>`).join("")}</select></label>`:
 kind==="start"?`<label>Financement<select name="funding" ${busy?"disabled":""}><option value="cash" ${draft?.funding!=="bank"?"selected":""}>Trésorerie</option><option value="bank" ${draft?.funding==="bank"?"selected":""}>Demande de prêt nucléaire</option></select></label>`:
 kind==="nuclearPolicy"?`<label>Consigne cible (%)<input name="targetPct" type="number" min="0" max="100" step="1" value="${vdNuclearText(draft?.targetPct??targetPct)}" required ${busy?"disabled":""}></label>`:""}
 <button type="submit" class="btn ghost" ${busy||kind==="file"&&!zones?.length?"disabled":""}>${kind==="file"?"Chiffrer le dossier":kind==="start"?"Chiffrer le lancement":kind==="nuclearPolicy"?"Préparer la consigne":kind==="nuclearService"?"Chiffrer la maintenance":"Chiffrer la livraison et l’arrêt"}</button></form>`;
}
function vdNuclearPanels(g,u){
 const scope=vdNuclearScope(g,u), pending=vdNuclearPending();
 const draft=vdNuclearUI.quote?.scope===scope?vdNuclearUI.quote:null,q=draft?.quote;
 const receipt=vdNuclearUI.receipt?.scope===scope?vdNuclearUI.receipt.receipt:null;
 return `<p role="status">${vdNuclearText(vdNuclearUI.scope===scope?vdNuclearUI.note:"")}</p>
 ${pending?`<section class="card vd-nuclear-tile vd-nuclear-notice"><h4>Réponse à confirmer</h4><p>Référence ${vdNuclearText(pending.requestRef)}. N’envoie pas de nouvel ordre avant d’avoir retrouvé son résultat.</p><div class="vd-nuclear-actions">${pending.localScope===scope?vdNuclearButton("resume","Rejouer la même référence",{disabled:vdNuclearUI.busy,primary:true}):vdNuclearButton("forget","Écarter cette référence d’une autre campagne",{disabled:vdNuclearUI.busy})}</div></section>`:""}
 ${q&&q.ok!==false&&q.token&&!pending?`<section class="card vd-nuclear-tile" data-nuclear-quote><h4>Devis serveur · ${vdNuclearText(vdNuclearActions[draft.intent.kind])}</h4>
 <p>${vdNuclearText(q.message??"")}</p><dl>${vdNuclearRow("Débit à la confirmation",vdNuclearEUR(q.costCents))}
 ${q.totalCents?vdNuclearRow("Investissement total",vdNuclearEUR(q.totalCents)):""}
 ${q.loan?.principalCents?vdNuclearRow("Capital emprunté",vdNuclearEUR(q.loan.principalCents)):""}
 ${(q.loan?.rate??q.loan?.rateBps)!=null?vdNuclearRow("Taux annuel du prêt",vdNuclearNum(q.loan.rateBps!=null?q.loan.rateBps/100:q.loan.rate*100,"%")):""}
 ${q.loan?.feeCents?vdNuclearRow("Frais de dossier",vdNuclearEUR(q.loan.feeCents)):""}
 ${q.loan?.paymentCents?vdNuclearRow("Mensualité",vdNuclearEUR(q.loan.paymentCents)):""}
 ${(q.loan?.term??q.loan?.months)?vdNuclearRow("Durée du prêt",vdNuclearNum(q.loan.term??q.loan.months,"mois",0)):""}
 ${q.grantCents?vdNuclearRow("Aide prévue",vdNuclearEUR(q.grantCents)):""}
 ${q.startTick!=null?vdNuclearRow("Arrêt à partir de",vdNuclearWhen(q.startTick)):""}
 ${q.dueTick!=null?vdNuclearRow(q.startTick!=null?"Reprise au plus tôt":"Prochain jalon",vdNuclearWhen(q.dueTick)):""}
 ${q.reloadReadyAt!=null?vdNuclearRow("Fin d’arrêt prévue",vdNuclearWhen(q.reloadReadyAt)):""}
 ${q.targetPct!=null?vdNuclearRow("Consigne cible",vdNuclearNum(q.targetPct,"%")):""}</dl>
 <p class="meta">Aucun débit ni changement avant confirmation. Une modification du formulaire annule le devis. Mets la simulation en pause si l’horloge change avant la confirmation.</p>
 <div class="vd-nuclear-actions">${vdNuclearButton("confirm",vdNuclearActions[draft.intent.kind],{disabled:vdNuclearUI.busy,primary:true})}${vdNuclearButton("cancel","Annuler le devis",{disabled:vdNuclearUI.busy})}</div></section>`:""}
 ${receipt?`<section class="card vd-nuclear-tile" data-nuclear-receipt><h4>Reçu serveur</h4><p>${vdNuclearText(receipt.message??"Ordre enregistré.")}</p><dl>${vdNuclearRow("Référence",receipt.id??receipt.requestRef)}${vdNuclearRow("Débit",vdNuclearEUR(receipt.costCents))}</dl></section>`:""}`;
}
function vdLot7NuclearAdmin(g,u){
 const d=u?.nuclearAdvanced;if(!d)return "";
 const draftScope=vdNuclearScope(g,u), busy=vdNuclearUI.busy||!!vdNuclearPending();
 return `<section id="vd-nuclear-admin" class="vd-nuclear" aria-labelledby="vd-nuclear-admin-title">
 <header><p class="label">Administration / Infrastructures</p><h3 id="vd-nuclear-admin-title">Nucléaire civil · Nouveaux ouvrages</h3><p class="meta">Simulation fictive. Le dépôt lance l’instruction. La construction exige une autorisation et un ordre distinct ; les aides ne sont pas du crédit disponible.</p></header>
 ${vdNuclearPanels(g,u)}
 <div class="vd-nuclear-grid">${Object.keys(vdNuclearNames).map(asset=>{
  const spec=d.specs?.[asset]??{};
  return `<article class="card vd-nuclear-tile" data-nuclear-spec="${asset}"><h4>${vdNuclearText(spec.name??vdNuclearNames[asset])}</h4><dl>
  ${vdNuclearRow("Puissance nominale",vdNuclearNum(spec.nominalMW??spec.powerMW??spec.cap,"MW",1))}
  ${vdNuclearRow("Coût d’investissement simulé",vdNuclearEUR(spec.costCents??spec.capexCents??(spec.costK??spec.cost)*100000))}
  ${vdNuclearRow("Délai de construction après autorisation",vdNuclearNum(spec.buildDays??spec.days,"jours",0))}
  </dl>${vdNuclearForm("file",{asset,zones:d.zones,busy,draftScope})}</article>`;
 }).join("")}</div>
 <h4>Dossiers et chantiers</h4>
 ${d.projects?.length?`<div class="vd-nuclear-grid">${d.projects.map(p=>`<article class="card vd-nuclear-tile" data-nuclear-project="${vdNuclearText(p.id)}"><h4>${vdNuclearText(vdNuclearNames[p.kind]??p.kind)} · ${vdNuclearText(p.zoneName)}</h4><p class="vd-nuclear-tag">${vdNuclearText(vdNuclearStatuses[p.status]??p.status)}</p><dl>${vdNuclearRow("Échéance",vdNuclearWhen(p.dueTick))}${vdNuclearRow("Investissement prévu",vdNuclearEUR(p.costCents))}${vdNuclearRow("Déjà débité",vdNuclearEUR(p.paidCents))}${p.grantCents?vdNuclearRow("Aide attribuée",vdNuclearEUR(p.grantCents)):""}</dl>
 ${p.status==="permitted"?vdNuclearForm("start",{id:p.id,busy,draftScope}):""}</article>`).join("")}</div>`:"<p>Aucun dossier nucléaire avancé.</p>"}
 </section>`;
}
function vdLot7NuclearScada(g,u){
 const d=u?.nuclearAdvanced;if(!d)return "";
 const draftScope=vdNuclearScope(g,u), busy=vdNuclearUI.busy||!!vdNuclearPending();
 return `<section id="vd-nuclear-scada" class="vd-nuclear" aria-labelledby="vd-nuclear-scada-title">
 <header><p class="label">Conduite / Production &amp; stockage</p><h3 id="vd-nuclear-scada-title">Nucléaire civil · Pilotage de base</h3><p class="meta">La montée en puissance est progressive. La chaleur et le faible niveau d’eau peuvent réduire la disponibilité. Chaque unité reçoit un crédit-cycle fictif, exprimé en MWh dans le jeu.</p></header>
 ${vdNuclearPanels(g,u)}
 ${d.assets?.length?`<div class="vd-nuclear-grid">${d.assets.map(a=>{
 const scheduled=a.reloadAt!=null||a.reloadReadyAt!=null;
 return `<article class="card vd-nuclear-tile" data-nuclear-asset-card="${vdNuclearText(a.id)}"><h4>${vdNuclearText(a.name??vdNuclearNames[a.model])} · ${vdNuclearText(a.zoneName)}</h4>
 <p class="vd-nuclear-tag">${vdNuclearText(a.emergency?"Arrêt de sûreté simulé":vdNuclearStatuses[a.status]??a.status??"Au relevé")}</p>
 <dl>${vdNuclearRow("Nominal / puissance offerte",vdNuclearNum(a.nominalMW,"MW",1)+" / "+vdNuclearNum(a.offeredMW,"MW",2))}
 ${vdNuclearRow("Puissance précédente / cible",vdNuclearNum(a.previousMW,"MW",2)+" / "+vdNuclearNum(a.targetMW,"MW",2))}
 ${vdNuclearRow("Consigne",vdNuclearNum(a.targetPct,"%"))}
 ${vdNuclearRow("Plafond chaleur et eau",vdNuclearNum(a.coolingLimitMW,"MW",2)+(Number.isFinite(a.coolingFactor)?" · "+vdNuclearNum(100*a.coolingFactor,"%",1):""))}
 ${vdNuclearRow("Crédit-cycle restant",vdNuclearNum(a.fuelMWh,"MWh",2)+(Number.isFinite(a.fuelCapacityMWh)?" / "+vdNuclearNum(a.fuelCapacityMWh,"MWh",0):""))}
 ${vdNuclearRow("Consommation du cycle au pas",vdNuclearNum(a.fuelUsedMWh,"MWh",3))}
 ${vdNuclearRow("Coût variable simulé",vdNuclearNum(a.variableEURPerMWh,"€/MWh",2))}
 ${scheduled?vdNuclearRow("Arrêt programmé / reprise au plus tôt",vdNuclearWhen(a.reloadAt)+" / "+vdNuclearWhen(a.reloadReadyAt)):""}</dl>
 ${vdNuclearForm("nuclearPolicy",{id:a.id,targetPct:a.targetPct,busy,draftScope})}
 ${a.maintenance?vdNuclearRow("Maintenance : arrêt / fin",vdNuclearWhen(a.maintenance.startAt)+" / "+vdNuclearWhen(a.maintenance.readyAt)):vdNuclearForm("nuclearService",{id:a.id,busy,draftScope})}
 ${!scheduled?vdNuclearForm("nuclearReload",{id:a.id,busy,draftScope}):"<p>Livraison et arrêt déjà programmés.</p>"}</article>`;
 }).join("")}</div>`:"<p>Aucun ouvrage nucléaire modulaire ou de base avancée en service.</p>"}</section>`;
}
function vdNuclearCurrentScope(){return vdNuclearScope(snapshot?.game,snapshot?.ui);}
function vdNuclearNote(scope,note){
 vdNuclearUI.scope=scope;vdNuclearUI.note=note;
}
function vdNuclearIntent(form){
 const kind=form.dataset.nuclearForm,data=new FormData(form),raw=form.dataset.nuclearId;
 const id=/^\d+$/.test(raw)?Number(raw):raw;
 if(kind==="file")return {kind,asset:form.dataset.nuclearAsset,z:Number(data.get("z"))};
 if(kind==="start")return {kind,id,funding:String(data.get("funding")??"cash")};
 if(kind==="nuclearReload"||kind==="nuclearService")return {kind,id};
 if(kind==="nuclearPolicy")return {kind,id,targetPct:Number(data.get("targetPct"))};
 return null;
}
function vdNuclearView(){
 const root=vdNuclearOnDesk(),current=typeof tab==="string"?tab:"";
 return ["projects","plant","ops"].includes(current)?current:root?.id==="vd-nuclear-admin"?"projects":"plant";
}
async function vdNuclearOrder(p){
 vdNuclearSave(p);vdNuclearUI.busy=true;vdNuclearNote(p.localScope,"Confirmation serveur en cours…");vdNuclearRepaint();
 try{
  const x=await api("/api/play",{op:"infraOrder",view:vdNuclearView(),quote:p.quote,token:p.token,requestRef:p.requestRef,scope:p.scope});
  if(x?.ok&&x.receipt){
   vdNuclearSave(null);vdNuclearUI.quote=null;vdNuclearUI.receipt={scope:p.localScope,receipt:x.receipt};
   vdNuclearNote(p.localScope,(x.replayed||x.receipt.replayed)?"Reçu retrouvé. Aucun second débit.":"Reçu serveur confirmé.");
   if(vdNuclearOnDesk()&&vdNuclearCurrentScope()===p.localScope)await read(true);
  }else if(x?.ok===false&&(x.definitive===true||[400,422].includes(x.status))){
   vdNuclearSave(null);vdNuclearUI.quote=null;
   vdNuclearNote(p.localScope,x.error??x.reason??"Ordre refusé sans modification. Recalcule le devis.");
   if(vdNuclearOnDesk()&&vdNuclearCurrentScope()===p.localScope)await read(true);
  }else vdNuclearNote(p.localScope,x?.error??"Statut inconnu. Rejoue exactement la même référence.");
 }catch{vdNuclearNote(p.localScope,"Réponse interrompue. Rejoue exactement la même référence.");}
 finally{vdNuclearUI.busy=false;vdNuclearRepaint();}
}
function vdLot7NuclearClick(ev){
 const b=ev.target?.closest?.(".vd-nuclear [data-nuclear-click]");
 if(!b)return false;
 ev.preventDefault();ev.stopImmediatePropagation();
 if(b.disabled||vdNuclearUI.busy)return true;
 const scope=vdNuclearCurrentScope(), pending=vdNuclearPending(), act=b.dataset.nuclearClick;
 if(act==="forget"&&pending&&pending.localScope!==scope){vdNuclearSave(null);vdNuclearRepaint();}
 if(act==="resume"&&pending?.localScope===scope)void vdNuclearOrder(pending);
 if(!pending&&act==="cancel"){vdNuclearUI.quote=null;vdNuclearNote(scope,"Devis annulé. Aucun mouvement.");vdNuclearRepaint();}
 if(!pending&&act==="confirm"){
  const q=vdNuclearUI.quote;
  if(q?.scope===scope&&q.quote?.token&&q.quote?.ok!==false)
   void vdNuclearOrder({localScope:scope,scope:q.serverScope,quote:q.intent,token:q.quote.token,requestRef:crypto.randomUUID()});
 }
 return true;
}
if(typeof document!=="undefined"){
 document.addEventListener("click",vdLot7NuclearClick,true);
 document.addEventListener("input",ev=>{
  const form=ev.target?.closest?.("form[data-nuclear-form]");if(!form)return;
  const scope=vdNuclearCurrentScope(),key=form.dataset.nuclearDraft;
  vdNuclearUI.draftVersion++;
  vdNuclearDrafts.set(scope+":"+key,Object.fromEntries(new FormData(form)));
  if(vdNuclearUI.quote?.scope===scope){
   vdNuclearUI.quote=null;form.closest(".vd-nuclear")?.querySelector("[data-nuclear-quote]")?.remove();
   const note="Le formulaire a changé. Recalcule le devis.";
   vdNuclearNote(scope,note);
   const status=form.closest(".vd-nuclear")?.querySelector('[role="status"]');if(status)status.textContent=note;
  }
 },true);
 document.addEventListener("submit",async ev=>{
  const form=ev.target?.closest?.("form[data-nuclear-form]");if(!form)return;
  ev.preventDefault();ev.stopImmediatePropagation();if(vdNuclearUI.busy||vdNuclearPending())return;
  const scope=vdNuclearCurrentScope(),intent=vdNuclearIntent(form),view=vdNuclearView(),draftVersion=vdNuclearUI.draftVersion;if(!intent)return;
  vdNuclearDrafts.set(scope+":"+form.dataset.nuclearDraft,Object.fromEntries(new FormData(form)));
  vdNuclearUI.busy=true;vdNuclearUI.quote=null;vdNuclearNote(scope,"Calcul du devis serveur…");vdNuclearRepaint();
  try{
   const x=await api("/api/play",{op:"infraQuote",view,quote:intent});
   if(vdNuclearUI.draftVersion!==draftVersion){vdNuclearNote(scope,"Le formulaire a changé. Recalcule le devis.");return;}
   if(x?.ok&&x.quote?.ok!==false&&typeof x.quote?.token==="string"){
    vdNuclearUI.quote={scope,serverScope:x.scope??x.quote.scope??scope,quote:x.quote,intent};
    vdNuclearNote(scope,"Devis reçu. Aucun mouvement effectué.");
   }else vdNuclearNote(scope,x?.quote?.reason??x?.error??x?.reason??"Devis indisponible.");
  }catch{vdNuclearNote(scope,"Devis non reçu. Aucun mouvement.");}
  finally{vdNuclearUI.busy=false;vdNuclearRepaint();}
 },true);
}
