// Civil energy-management gameplay only. Render server quotes and receipts; never settle in the client.
const vdMix7Store="volt.mix7.pending.v1";
const vdMix7Panel={drafts:new Map(),quote:null,pending:null,receipt:null,note:"",noteScope:null,busy:false,epoch:0};
const vdMix7Esc=value=>e(String(value??""));
const vdMix7Number=(value,suffix="",dp=2)=>Number.isFinite(value)?value.toLocaleString("fr-FR",{maximumFractionDigits:dp})+(suffix?" "+suffix:""):"—";
const vdMix7Cash=cents=>Number.isFinite(cents)?(cents/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"}):"—";
const vdMix7Date=tick=>Number.isSafeInteger(tick)?(typeof caseMoment==="function"?caseMoment(tick):"Pas "+tick):"—";
const vdMix7Row=(key,value)=>`<div class="vd-mix7-row"><dt>${vdMix7Esc(key)}</dt><dd>${vdMix7Esc(value)}</dd></div>`;
const vdMix7Button=(action,text,{disabled=false,primary=false}={})=>`<button type="button" data-mix7-click="${action}" class="btn ${primary?"primary":"ghost"}" ${disabled?"disabled":""}>${vdMix7Esc(text)}</button>`;
const vdMix7Root=()=>document.getElementById("vd-mix7-desk");
const vdMix7Scope=(g,u)=>u?.mix7?.scope??g?.marketOrderScope??null;
function vdMix7Pending(){
 try{return JSON.parse(localStorage.getItem(vdMix7Store)||"null")??vdMix7Panel.pending;}catch{return vdMix7Panel.pending;}
}
function vdMix7Remember(value){
 vdMix7Panel.pending=value;
 try{if(value)localStorage.setItem(vdMix7Store,JSON.stringify(value));else localStorage.removeItem(vdMix7Store);}catch{}
}
function vdMix7CurrentScope(){return vdMix7Scope(snapshot?.game,snapshot?.ui);}
function vdMix7Refresh(){if(vdMix7Root()&&snapshot)show(snapshot,true);}
function vdMix7Note(scope,note){vdMix7Panel.noteScope=scope;vdMix7Panel.note=note;}
function vdMix7View(){
 const current=typeof tab==="string"?tab:"";
 return ["projects","plant","ops"].includes(current)?current:vdMix7Root()?.dataset.mode==="admin"?"projects":"plant";
}
const vdMix7Acts={file:"Déposer le dossier",start:"Engager les travaux",researchStart:"Financer le démarrage de l’étude",thoriumCredit:"Acheter les crédits-cycle",thoriumRun:"Mettre en service le pilote",wasteReserve:"Verser à la réserve cantonnée",stock:"Commander l’approvisionnement"};
const vdMix7ActionText=intent=>intent.kind==="researchAction"?({validate:"Valider l’étude",run:"Lancer l’essai limité",stop:"Arrêter l’essai"}[intent.action]??"Confirmer le jalon"):vdMix7Acts[intent.kind]??"Confirmer l’ordre";
const vdMix7MatureKinds=new Set(["biomass_chp","biomethane","geothermal","geo_power","thalasso","tidal","hydrokinetic"]);
const vdMix7Sites={land:"Secteur terrestre raccordé",geothermal:"Ressource géothermale confirmée",coastal:"Littoral admissible",estuary:"Estuaire à marées",current:"Courant marin ou fluvial confirmé"};
function vdMix7Feedback(scope){
 const pending=vdMix7Pending(),active=vdMix7Panel.quote?.scope===scope?vdMix7Panel.quote:null;
 const receipt=vdMix7Panel.receipt?.scope===scope?vdMix7Panel.receipt.receipt:null,q=active?.terms;
 const debit=q?.costCents??q?.debitCents??q?.dueCents;
 return `<p role="status" data-mix7-status>${vdMix7Esc(vdMix7Panel.noteScope===scope?vdMix7Panel.note:"")}</p>
  ${pending?`<section class="card vd-mix7-tile vd-mix7-notice"><h4>Confirmation interrompue</h4>
  <p>Le serveur a peut-être exécuté l’ordre. Référence : ${vdMix7Esc(pending.requestRef)}.</p><div class="vd-mix7-actions">
  ${pending.localScope===scope?vdMix7Button("resume","Retrouver le reçu avec la même référence",{disabled:vdMix7Panel.busy,primary:true}):vdMix7Button("forget","Écarter une référence d’une autre campagne",{disabled:vdMix7Panel.busy})}
  </div></section>`:""}
  ${q&&!pending?`<section class="card vd-mix7-tile" data-mix7-quote><h4>Devis serveur</h4><p>${vdMix7Esc(q.message??q.label??"Vérifie les conditions avant de confirmer.")}</p>
  <dl>${vdMix7Row("Débit à la confirmation",vdMix7Cash(debit))}
  ${Number.isFinite(q.totalCents)&&q.totalCents!==debit?vdMix7Row("Investissement total",vdMix7Cash(q.totalCents)):""}
  ${Number.isFinite(q.grantCents)&&q.grantCents>0?vdMix7Row("Aide potentielle",vdMix7Cash(q.grantCents)):""}
  ${Number.isSafeInteger(q.startTick)?vdMix7Row("Début",vdMix7Date(q.startTick)):""}
  ${Number.isSafeInteger(q.dueTick)?vdMix7Row("Jalon prévu",vdMix7Date(q.dueTick)):""}
  ${Number.isFinite(q.mwh??q.amountMWh)?vdMix7Row("Volume",vdMix7Number(q.mwh??q.amountMWh,"MWh")):""}
  ${Number.isFinite(q.units)?vdMix7Row("Crédits-cycle achetés",vdMix7Number(q.units,"crédits",0)):""}</dl>
  <p class="meta">Aucun mouvement avant confirmation. Si l’horloge a fait expirer le devis, mets la campagne en pause et recalcule-le.</p>
  <div class="vd-mix7-actions">${vdMix7Button("confirm",vdMix7ActionText(active.intent),{disabled:vdMix7Panel.busy,primary:true})}${vdMix7Button("cancel","Annuler",{disabled:vdMix7Panel.busy})}</div></section>`:""}
  ${receipt?`<section class="card vd-mix7-tile" data-mix7-receipt><h4>Reçu serveur</h4><p>${vdMix7Esc(receipt.message??"Ordre enregistré.")}</p>
  <dl>${vdMix7Row("Référence",receipt.requestRef??receipt.id)}${vdMix7Row("Débit",vdMix7Cash(receipt.costCents??receipt.debitCents))}</dl></section>`:""}`;
}
async function vdMix7Order(p){
 vdMix7Remember(p);vdMix7Panel.busy=true;vdMix7Note(p.localScope,"Confirmation serveur en cours…");vdMix7Refresh();
 try{
  const x=await api("/api/play",{op:"mix7Order",view:vdMix7View(),quote:p.quote,token:p.token,requestRef:p.requestRef,scope:p.scope});
  if(x?.ok&&x.receipt){
   vdMix7Remember(null);vdMix7Panel.quote=null;vdMix7Panel.receipt={scope:p.localScope,receipt:x.receipt};
   vdMix7Note(p.localScope,x.replayed||x.receipt.replayed?"Reçu récupéré. Aucun second débit.":"Reçu serveur confirmé.");
   if(vdMix7Root()&&vdMix7CurrentScope()===p.localScope)await read(true);
  }else if(x?.ok===false&&(x.definitive===true||[400,422].includes(x.status))){
   vdMix7Remember(null);vdMix7Panel.quote=null;vdMix7Note(p.localScope,x.error??x.reason??"Ordre refusé. Recalcule le devis.");
   if(vdMix7Root()&&vdMix7CurrentScope()===p.localScope)await read(true);
  }else vdMix7Note(p.localScope,x?.error??"Statut indéterminé. Retrouve le reçu avec la même référence.");
 }catch{vdMix7Note(p.localScope,"Réponse interrompue. Retrouve le reçu avec la même référence.");}
 finally{vdMix7Panel.busy=false;vdMix7Refresh();}
}
if(typeof document!=="undefined"){
 document.addEventListener("click",ev=>{
  const button=ev.target?.closest?.("#vd-mix7-desk button[data-mix7-click]");if(!button)return;
  ev.preventDefault();ev.stopImmediatePropagation();
  if(button.disabled||vdMix7Panel.busy)return;
  const scope=vdMix7CurrentScope(),pending=vdMix7Pending(),action=button.dataset.mix7Click;
  if(action==="forget"&&pending&&pending.localScope!==scope){vdMix7Remember(null);vdMix7Refresh();return;}
  if(action==="resume"&&pending?.localScope===scope){void vdMix7Order(pending);return;}
  if(pending)return;
  if(action==="cancel"){vdMix7Panel.quote=null;vdMix7Note(scope,"Devis annulé. Aucun mouvement.");vdMix7Refresh();}
  if(action==="confirm"){
   const q=vdMix7Panel.quote;
   if(q?.scope===scope&&typeof q.terms?.token==="string")
    void vdMix7Order({localScope:scope,scope:q.terms.scope??q.serverScope,quote:q.intent,token:q.terms.token,requestRef:crypto.randomUUID()});
  }
 },true);
 document.addEventListener("input",ev=>{
  const form=ev.target?.closest?.("#vd-mix7-desk form[data-mix7-form]");if(!form)return;
  const scope=vdMix7CurrentScope();vdMix7Panel.epoch++;
  vdMix7Panel.drafts.set(scope+":"+form.dataset.mix7Draft,Object.fromEntries(new FormData(form)));
  if(vdMix7Panel.quote?.scope!==scope)return;
  vdMix7Panel.quote=null;
  vdMix7Note(scope,"Paramètres modifiés. Recalcule le devis.");
  const root=vdMix7Root();root.querySelector("[data-mix7-quote]")?.remove();const status=root.querySelector("[data-mix7-status]");if(status)status.textContent=vdMix7Panel.note;
 },true);
 document.addEventListener("submit",async ev=>{
  const form=ev.target?.closest?.("#vd-mix7-desk form[data-mix7-form]");if(!form)return;
  ev.preventDefault();ev.stopImmediatePropagation();if(vdMix7Panel.busy||vdMix7Pending())return;
  const scope=vdMix7CurrentScope(),fields=Object.fromEntries(new FormData(form)),intent=vdMix7Intent(form,fields),view=vdMix7View(),epoch=vdMix7Panel.epoch;
  if(!intent)return;
  vdMix7Panel.drafts.set(scope+":"+form.dataset.mix7Draft,fields);
  vdMix7Panel.busy=true;vdMix7Panel.quote=null;vdMix7Note(scope,"Calcul du devis serveur…");vdMix7Refresh();
  try{
   const x=await api("/api/play",{op:"mix7Quote",view,quote:intent}),q=x?.quote;
   if(epoch!==vdMix7Panel.epoch){vdMix7Note(scope,"Paramètres modifiés. Recalcule le devis.");return;}
   if(x?.ok&&q?.ok!==false&&typeof(q?.token??x.token)==="string"){
    vdMix7Panel.quote={scope,serverScope:x.scope??q.scope??scope,terms:{...q,token:q.token??x.token},intent};
    vdMix7Note(scope,"Devis reçu. Aucun mouvement effectué.");
   }else vdMix7Note(scope,q?.reason??x?.error??x?.reason??"Devis indisponible.");
  }catch{vdMix7Note(scope,"Devis non reçu. Aucun mouvement.");}
  finally{vdMix7Panel.busy=false;vdMix7Refresh();}
 },true);
}
const vdMix7Stages={study:"Mesures en cours",validated:"Étude validée",running:"Pilote en essai",complete:"Essai terminé",failed:"Étude défavorable",licensed:"Permis délivré","experimental-online":"Pilote expérimental en service","stock-empty":"Stock épuisé","gas-network-full":"Dépôt aval saturé","heat-no-electricity":"Auxiliaires non alimentés","heat-no-demand":"Sans demande de chaleur","marine-pause":"Arrêt météo","slack-water":"Courant insuffisant","site-blocked":"Site non admissible","no-sun":"Soleil indisponible",off:"Arrêt",review:"Instruction",permitted:"Autorisé",building:"En construction",ready:"Prêt pour mise en service",online:"En service",denied:"Refusé",research:"Recherche",pilot:"Pilote",prototype:"Prototype",commissioned:"En service",planned:"Planifié",active:"En cours",done:"Terminé",locked:"Bloqué",idle:"En veille",producing:"En production",unavailable:"Indisponible"};
const vdMix7Names={biomass_chp:"Cogénération biomasse",biomethane:"Biométhane",thalasso:"Thalassothermie",tidal:"Marémotrice",hydrokinetic:"Hydrolienne",whiteH2:"Hydrogène naturel (H₂ blanc)",biomass:"Biomasse",thorium:"Pilote civil fictif · thorium et sels fondus",white_h2:"Hydrogène naturel (H₂ blanc)",whiteHydrogen:"Hydrogène naturel (H₂ blanc)",fusion:"Fusion · programme de R&D",geothermal:"Géothermie",geothermie:"Géothermie",hydro:"Hydraulique"};
const vdMix7Entries=x=>Array.isArray(x)?x.map(s=>[s.kind??s.id??s.key,s]):Object.entries(x??{});
const vdMix7Title=(key,spec)=>spec?.name??spec?.label??vdMix7Names[key]??key;
const vdMix7Phase=s=>vdMix7Stages[s]??s??"Non lancé";
function vdMix7Controls(kind,{id,key,z,action,zones,numeric,scope,busy}={}){
 const draftKey=kind+":"+String(key??id??z??"")+":"+(action??"");
 const draft=vdMix7Panel.drafts.get(scope+":"+draftKey);
 return `<form class="vd-mix7-form" data-mix7-form="${vdMix7Esc(kind)}" data-mix7-id="${vdMix7Esc(id??"")}" data-mix7-key="${vdMix7Esc(key??"")}" data-mix7-z="${vdMix7Esc(z??"")}" data-mix7-command="${vdMix7Esc(action??"")}" data-mix7-draft="${vdMix7Esc(draftKey)}">
 ${zones?`<label>Secteur<select name="z" required ${busy?"disabled":""}>${zones.map(a=>`<option value="${vdMix7Esc(a.z)}" ${Number(draft?.z)===a.z?"selected":""}>${vdMix7Esc(a.name??a.zoneName)}</option>`).join("")}</select></label>`:""}
 ${numeric?`<label>${vdMix7Esc(numeric.label)}<input type="number" name="${vdMix7Esc(numeric.name)}" min="${numeric.min}" max="${numeric.max}" step="${numeric.step??1}" value="${vdMix7Esc(draft?.[numeric.name]??numeric.value)}" required ${busy?"disabled":""}></label>`:""}
 <button type="submit" class="btn ghost" ${busy||zones?.length===0?"disabled":""}>${kind==="file"?"Chiffrer le dépôt":kind==="researchStart"?"Chiffrer l’étude":kind==="researchAction"?({validate:"Examiner la validation",run:"Préparer l’essai",stop:"Préparer l’arrêt de l’essai"}[action]??"Préparer l’action"):kind==="start"?"Chiffrer les travaux":kind==="thoriumRun"?"Préparer la mise en service":kind==="thoriumCredit"?"Chiffrer les crédits-cycle":kind==="wasteReserve"?"Chiffrer le versement":"Chiffrer l’approvisionnement"}</button>
 </form>`;
}
function vdMix7Installations(d,scope,busy,admin){
 const projects=d.projects??[],specs=d.specs??{};
 return `<section class="vd-mix7-stack" data-mix7-mature><h4>Ouvrages et filières d’exploitation</h4>
 ${admin?`<p class="meta">Le dépôt et les travaux ne produisent aucun MWh. Seuls les ouvrages mis en service participent au réseau.</p>
 <div class="vd-mix7-grid">${vdMix7Entries(specs).filter(([key])=>vdMix7MatureKinds.has(key)).map(([key,spec])=>`<article class="card vd-mix7-tile" data-mix7-spec="${vdMix7Esc(key)}"><h5>${vdMix7Esc(vdMix7Title(key,spec))}</h5><dl>
 ${(spec.capMW??spec.nominalMW??spec.cap)>0?vdMix7Row("Puissance nominale",vdMix7Number(spec.capMW??spec.nominalMW??spec.cap,"MW")):""}
 ${spec.capHeatMW>0?vdMix7Row("Puissance thermique maximale",vdMix7Number(spec.capHeatMW,"MW thermiques")):""}
 ${spec.capGasMW>0?vdMix7Row("Injection aval maximale",vdMix7Number(spec.capGasMW,"MW PCI")):""}
 ${Number.isFinite(spec.costCents??spec.capexCents??spec.cost*100000)?vdMix7Row("Investissement simulé",vdMix7Cash(spec.costCents??spec.capexCents??spec.cost*100000)):""}
 ${Number.isFinite(spec.buildDays??spec.days)?vdMix7Row("Construction",vdMix7Number(spec.buildDays??spec.days,"jours",0)):""}
 ${vdMix7Sites[spec.site]?vdMix7Row("Implantation",vdMix7Sites[spec.site]):""}
 </dl>${spec.summary||spec.hint?`<p class="meta">${vdMix7Esc(spec.summary??spec.hint)}</p>`:""}
 ${vdMix7Controls("file",{key,zones:d.zones,scope,busy})}</article>`).join("")}</div>
 <h5>Dossiers et chantiers</h5>${projects.length?`<div class="vd-mix7-grid">${projects.map(p=>`<article class="card vd-mix7-tile" data-mix7-project="${vdMix7Esc(p.id)}">
 <h5>${vdMix7Esc(vdMix7Title(p.kind,specs[p.kind]))} · ${vdMix7Esc(p.zoneName??d.zones?.find(z=>z.z===p.z)?.name??p.z)}</h5><p class="vd-mix7-tag">${vdMix7Esc(vdMix7Phase(p.status))}</p>
 <dl>${vdMix7Row("Prochain jalon",vdMix7Date(p.dueTick))}${Number.isFinite(p.paidCents)?vdMix7Row("Déboursé",vdMix7Cash(p.paidCents)):""}</dl>
 ${p.status==="permitted"?vdMix7Controls("start",{id:p.id,scope,busy}):""}
 </article>`).join("")}</div>`:"<p>Aucun dossier déposé.</p>"}`:""}
 </section>`;
}
function vdMix7Research(d,scope,busy,admin){
 const book=d.research??{},projects=Array.isArray(book.projects)?book.projects:Object.values(book.projects??{}),specs=book.specs??{};
 return `<section class="vd-mix7-stack" data-mix7-research><h4>Recherche et démonstrateurs</h4>
 <p class="meta">Une étude financée ou validée n’ajoute aucune capacité au réseau. Seuls les essais autorisés peuvent produire, avec un volume limité. La fusion et le solaire orbital restent des études sans production ni recette.</p>
 <div class="vd-mix7-grid">${vdMix7Entries(specs).map(([key,spec])=>{
  const rows=projects.filter(x=>(x.k??x.kind??x.asset??x.key)===key);
  return `<article class="card vd-mix7-tile" data-mix7-program="${vdMix7Esc(key)}"><h5>${vdMix7Esc(vdMix7Title(key,spec))}</h5>
  <p class="vd-mix7-tag">${spec.kind==="research"?"Étude uniquement":"Démonstration limitée"}</p>
  <dl>${Number.isFinite(spec.researchHours)?vdMix7Row("Durée de l’étude",vdMix7Number(spec.researchHours,"h",0)):""}
  ${Number.isFinite(spec.costK)?vdMix7Row("Budget de l’étude",vdMix7Cash(spec.costK*100000)):""}
  ${Number.isFinite(spec.ratedMW)?vdMix7Row("Plafond d’essai",vdMix7Number(spec.ratedMW,"MW")):""}</dl>
  ${rows.length?rows.map(p=>vdMix7Pilot(d,key,spec,p,scope,busy)).join(""):"<p>Aucune étude déposée.</p>"}
  ${admin&&!(spec.kind==="research"&&rows.length)?vdMix7Controls("researchStart",{key,zones:d.zones??[],scope,busy}):""}
  </article>`;
 }).join("")}</div></section>`;
}
function vdMix7Pilot(d,key,spec,p,scope,busy){
 const phase=p.stage??p.status, due=p.dueTick??p.due, zone=p.zoneName??d.zones?.find(x=>x.z===p.z)?.name??p.z;
 const command=phase==="review"?"validate":phase==="running"?"stop":phase==="validated"&&spec.kind!=="research"&&p.runRemainingHours>0?"run":null;
 const progress=spec.samples>0&&Number.isFinite(p.observationCount)?Math.max(0,Math.min(100,100*p.observationCount/spec.samples)):null;
 return `<section class="vd-mix7-stack vd-mix7-pilot" data-mix7-pilot="${vdMix7Esc(p.id)}">
 <p><strong>${vdMix7Esc(zone)}</strong> · ${vdMix7Esc(phase==="review"?"Validation requise":vdMix7Phase(phase))}</p>
 ${p.result?`<p class="meta">${vdMix7Esc(p.result)}</p>`:""}
 <dl>${phase==="research"&&due!=null?vdMix7Row("Échéance de l’étude",vdMix7Date(due)):""}
 ${progress!=null?vdMix7Row("Observations",vdMix7Number(p.observationCount,"",0)+" / "+spec.samples):""}
 ${["validated","running","complete"].includes(phase)&&spec.kind!=="research"?vdMix7Row("Durée restante de l’essai",vdMix7Number(p.runRemainingHours,"h")):""}
 ${spec.kind==="power"?vdMix7Row("Électricité d’essai cumulée",vdMix7Number(p.outputMWh,"MWh")):""}
 ${key==="whiteH2"?vdMix7Row("Appoint électrique cumulé",vdMix7Number(p.auxMWh,"MWh"))+
   vdMix7Row("Hydrogène extrait · cumul",vdMix7Number(p.whiteProducedMWh,"MWh PCI"))+
   vdMix7Row("Stock blanc",vdMix7Number(p.whiteStockMWh,"MWh PCI")+(Number.isFinite(p.whiteStockMWh)?" · "+vdMix7Number(p.whiteStockMWh*.03,"t",3):""))+
   vdMix7Row("Ressource restante",vdMix7Number(p.whiteRemainingMWh,"MWh PCI")):""}</dl>
 ${progress!=null?`<progress class="vd-mix7-progress" aria-label="Avancement des observations" max="100" value="${progress}"></progress>`:""}
 ${command?vdMix7Controls("researchAction",{id:p.id,action:command,scope,busy}):""}
 </section>`;
}
function vdMix7Runtime(d,scope,busy){
 const list=d.assets??[];
 return `<section class="vd-mix7-stack" data-mix7-runtime><h4>Stocks et flux mesurés au dernier pas</h4>
 ${list.length?`<div class="vd-mix7-grid">${list.map(a=>{
  const spec=d.specs?.[a.kind]??{},f=a.lastFlow,capacity=spec.stockCapacityMWh??a.stockCapacityMWh;
  const room=Number.isFinite(capacity)&&Number.isFinite(a.stockMWh)?Math.floor(Math.max(0,capacity-a.stockMWh)):0;
  const status=a.status??f?.status;
  const stats=[
   ["Électricité produite",f?.generatedMWh??f?.outputMWh,"MWh"],
   ["Chaleur livrée",f?.heatDeliveredMWh??f?.heatMWh,"MWh thermiques"],
   ["Gaz injecté",f?.gasInjectedMWh??f?.gasMWh,"MWh PCI"],
   ["Appoint électrique",f?.electricInputMWh,"MWh"],
   ["Intrants consommés",f?.usedStockMWh??f?.stockUseMWh,"MWh PCI"],
   ["Pertes",f?.lossMWh,"MWh"]
  ].filter(([,value])=>Number.isFinite(value));
  return `<article class="card vd-mix7-tile" data-mix7-asset="${vdMix7Esc(a.id)}"><h5>${vdMix7Esc(vdMix7Title(a.kind,spec))} · ${vdMix7Esc(a.zoneName??d.zones?.find(x=>x.z===a.z)?.name??a.z)}</h5>
  <p class="vd-mix7-tag">${vdMix7Esc(status==="ready"?"Disponible":vdMix7Phase(status??"online"))}</p>
  <dl>${capacity>0?vdMix7Row("Stock d’intrants",vdMix7Number(a.stockMWh,"MWh PCI")+" / "+vdMix7Number(capacity,"MWh PCI")):""}
  ${stats.map(([label,value,unit])=>vdMix7Row(label,vdMix7Number(value,unit,4))).join("")}</dl>
  ${!stats.length?"<p class=meta>Aucun flux mesuré.</p>":""}
  ${room>0?vdMix7Controls("stock",{id:a.id,numeric:{name:"mwh",label:"Intrants à commander (MWh PCI)",min:1,max:room,value:Math.min(100,room)},scope,busy}):""}
  </article>`;
 }).join("")}</div>`:"<p>Aucun ouvrage mis en service. Les dossiers et chantiers ne contribuent pas à la production.</p>"}
 </section>`;
}
function vdMix7Fission(d,scope,busy,admin){
 const data=d.fission;
 if(!data||data.ok===false)return "";
 const pilot=data.pilot??{},unfunded=data.unfundedCents;
 const creditRoom=Math.floor(1000000-(pilot.creditUnits??0));
 const dossiers=(d.projects??[]).filter(p=>p.kind==="thorium");
 const complete=dossiers.filter(p=>p.kind==="thorium"&&["online","ready","built","licensed"].includes(p.status));
 const launch=complete.filter(p=>pilot.phase!=="experimental-online"&&p.experimentalOnline!==true&&p.phase!=="experimental-online"&&p.canRun!==false);
 return `<section class="vd-mix7-stack" data-mix7-fission><h4>Fission civile simulée · provisions et crédits</h4>
 <div class="vd-mix7-grid"><article class="card vd-mix7-tile"><h5>Provision déchets et démantèlement</h5>
 <dl>${vdMix7Row("Obligation cumulée",vdMix7Cash(data.obligationCents))}${vdMix7Row("Réserve cantonnée",vdMix7Cash(data.reserveCents))}
 ${vdMix7Row("Crédit-cycle uranium civil",vdMix7Number(data.uraniumCreditCycleMWh,"MWh électriques"))}
 ${vdMix7Row("Solde à couvrir",vdMix7Cash(unfunded))}${vdMix7Row("Couverture",vdMix7Number(data.coveragePct,"%"))}</dl>
 <p class="meta">Le cantonnement réduit la caisse disponible et ne paie pas encore l’obligation. Le crédit-cycle uranium des réacteurs avancés n’est pas un stock de matière en tonnes.</p>
 ${unfunded>0?vdMix7Controls("wasteReserve",{numeric:{name:"euros",label:"Montant à cantonner (€)",min:.01,max:unfunded/100,step:.01,value:Math.min(100,unfunded/100)},scope,busy}):""}
 </article><article class="card vd-mix7-tile"><h5>${vdMix7Esc(pilot.name??vdMix7Names.thorium)}</h5>
 <p class="vd-mix7-tag">${vdMix7Esc(vdMix7Phase(pilot.phase))}</p>
 <dl>${vdMix7Row("Crédits-cycle disponibles",vdMix7Number(pilot.creditUnits,"crédits"))}
 ${vdMix7Row("Coût unitaire",vdMix7Cash(pilot.creditPriceCents))}
 ${vdMix7Row("Production possible sur crédit",vdMix7Number(pilot.capacityMWh,"MWh"))}</dl>
 <p class="meta">Crédits fictifs de gestion, sans équivalence de masse. Sans autorisation et mise en service explicite : aucune injection.</p>
 ${admin?'<p class="meta">Démonstrateur fictif, distinct des ouvrages industriels : permis, construction et essai de trois jours au plus.</p>':""}
 ${admin&&!dossiers.some(p=>p.status!=="denied")?vdMix7Controls("file",{key:"thorium",zones:d.zones,scope,busy}):""}
 ${pilot.canBuy&&creditRoom>0?vdMix7Controls("thoriumCredit",{numeric:{name:"units",label:"Crédits-cycle à acheter",min:1,max:creditRoom,value:Math.min(100,creditRoom)},scope,busy}):""}
 ${launch.map(p=>`<div class="vd-mix7-stack"><p>${vdMix7Esc(p.zoneName??d.zones?.find(z=>z.z===p.z)?.name??p.z)} · dossier nº ${vdMix7Esc(p.id)}</p>${vdMix7Controls("thoriumRun",{id:p.id,scope,busy})}</div>`).join("")}
 </article></div></section>`;
}
function vdMix7Intent(form,fields){
 const kind=form.dataset.mix7Form,id=Number(form.dataset.mix7Id),asset=form.dataset.mix7Key,z=Number(fields.z);
 if(kind==="file"||kind==="researchStart")return {kind,asset,z};
 if(kind==="start"||kind==="thoriumRun")return {kind,id};
 if(kind==="stock")return {kind,id,mwh:Number(fields.mwh)};
 if(kind==="researchAction")return {kind,id,action:form.dataset.mix7Command};
 if(kind==="thoriumCredit")return {kind,units:Number(fields.units)};
 if(kind==="wasteReserve")return {kind,amountCents:Math.round(Number(fields.euros)*100)};
 return null;
}
function vdMix7Desk(g,u,mode){
 const d=u?.mix7;if(!d)return "";
 const admin=mode?mode==="admin":typeof tab==="string"&&tab==="projects",scope=vdMix7Scope(g,u);
 const busy=vdMix7Panel.busy||!!vdMix7Pending();
 return `<section id="vd-mix7-desk" class="vd-mix7" data-mode="${admin?"admin":"operations"}" aria-labelledby="vd-mix7-title">
 <header><p class="label">${admin?"Administration / Nouveaux ouvrages":"Conduite / Production &amp; stockage"}</p>
 <h3 id="vd-mix7-title">Mix avancé et recherche</h3><p class="meta">Les ouvrages autorisés, les démonstrateurs et les études sont des catégories distinctes. Les flux et montants affichés relèvent de la simulation.</p></header>
 ${vdMix7Feedback(scope)}
 ${admin?vdMix7Installations(d,scope,busy,true):vdMix7Runtime(d,scope,busy)}
 ${vdMix7Fission(d,scope,busy,admin)}${vdMix7Research(d,scope,busy,admin)}
 </section>`;
}
