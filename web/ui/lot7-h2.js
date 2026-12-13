// Industrial hydrogen: this desk renders server custody, quotes and action receipts only.
const vdH2Panel={busy:false,drafts:{},quote:null,receipt:null,message:"",pending:null};
const vdH2Store="volt.h2.pending.v1";
const vdH2Unit=(value,label,digits=2)=>Number.isFinite(value)?unit(value,label,digits):"—";
const vdH2Money=cents=>vdH2Unit(Number.isFinite(cents)?cents/100:null,"€");
const vdH2Date=t=>Number.isSafeInteger(t)?(typeof caseMoment==="function"?caseMoment(t):"Pas "+t):"—";
const vdH2Row=(k,v)=>'<div class=vd-h2-row><dt>'+e(k)+'</dt><dd>'+e(v)+'</dd></div>';
const vdH2Btn=(id,label,disabled=false)=>'<button class="btn '+(id==="order"?"primary":"ghost")+'" type="button" data-h2-action="'+id+'" '+(disabled?"disabled":"")+'>'+e(label)+'</button>';
const vdH2State={ready:"En service",building:"En construction",permit:"Autorisation requise",online:"En service",off:"Arrêt",pending:"En attente",approved:"Autorisé",none:"Non installé",built:"En service"};
function vdH2Pending(){
 try{return JSON.parse(localStorage.getItem(vdH2Store)??"null")??vdH2Panel.pending;}catch{return vdH2Panel.pending;}
}
function vdH2Remember(p){
 vdH2Panel.pending=p;
 try{if(p)localStorage.setItem(vdH2Store,JSON.stringify(p));else localStorage.removeItem(vdH2Store);}catch{}
}
const vdH2Scope=(g,d)=>g?.marketOrderScope??d?.scope??null;
function vdH2OnDesk(){return !!document.getElementById("vd-h2-desk");}
function vdH2Redraw(){if(vdH2OnDesk()&&snapshot)show(snapshot,true);}
function vdH2Body(op,payload={}){return api("/api/play",{view:"fuels",op,...payload});}
function vdH2Receipt(r){
 if(!r)return "";
 const v=r.result??r;
 return '<section class=vd-h2-box data-h2-receipt aria-label="Reçu serveur"><h3>Reçu serveur</h3><dl>'+
 vdH2Row("Référence",r.requestRef??r.requestId??v.requestId??v.id)+
 (Number.isFinite(v.amountCents??v.costCents)?vdH2Row("Montant",vdH2Money(v.amountCents??v.costCents)):"")+'</dl>'+
 ((r.replayed||v.replayed)?"<p>Reçu récupéré. Aucun second mouvement.</p>":"")+'</section>';
}
const vdH2Modes={
 chargeMode:[["off","Arrêt"],["surplus","Surplus local uniquement"],["market","Surplus et import sous plafond"]],
 dischargeMode:[["off","Arrêt"],["backup","Secours réseau"],["price","Au-dessus du seuil spot"],["auto","Secours ou seuil spot"]]
};
const vdH2PolicyFields=["chargeMode","dischargeMode","buyMaxEUR","sellMinEUR","reservePct"];
function vdH2Policy(h,disabled){
 const defaults={chargeMode:"off",dischargeMode:"off",buyMaxEUR:45,sellMinEUR:140,reservePct:15};
 const d={...defaults,...h,...vdH2Panel.drafts[h.z]};
 const select=(name,label)=>'<label>'+label+'<select name="'+name+'">'+vdH2Modes[name].map(([v,l])=>'<option value="'+v+'" '+(d[name]===v?"selected":"")+'>'+l+'</option>').join("")+'</select></label>';
 const input=(name,label,min,max)=>'<label>'+label+'<input name="'+name+'" type="number" min="'+min+'" max="'+max+'" step=".01" required value="'+e(d[name])+'"></label>';
 return '<form class=vd-h2-form data-h2-policy data-z="'+e(h.z)+'">'+
 select("chargeMode","Alimentation de l’électrolyseur")+select("dischargeMode","Reconversion électrique")+
 input("buyMaxEUR","Plafond d’achat spot (€/MWh)",-500,5000)+input("sellMinEUR","Seuil de reconversion spot (€/MWh)",-500,5000)+
 input("reservePct","Réserve minimale (% de la capacité)",0,100)+
 '<button class="btn primary" '+(disabled?"disabled":"")+'>Prévisualiser la consigne</button></form>';
}
const vdH2Kind={electrolyser:"Électrolyseur industriel",cavern:"Cavité saline",reconverter:"Reconversion électrique"};
const vdH2IsZone=z=>Number.isInteger(z)&&z>=0;
function vdH2Hub(h,projects,disabled){
 const f=h.flow??{},stock=(h.greenMWh??0)+(h.otherMWh??0);
 const works=projects.filter(p=>p.z===h.z);
 return `<article class=vd-h2-box data-h2-hub="${e(h.z)}"><h3>${e(h.zoneName??"Secteur "+h.z)}</h3><dl>
 ${vdH2Row("Ouvrages en service",Object.keys(vdH2Kind).map(k=>vdH2Kind[k]+" ×"+(h.units?.[k]??0)).join(" · "))}
 ${vdH2Row("Stock / capacité",vdH2Unit(stock,"MWh PCI")+" / "+vdH2Unit(h.capacityMWh??0,"MWh PCI")+" · "+vdH2Unit(stock*.03,"t H₂",3))}
 ${vdH2Row("Origine renouvelable / non tracée",vdH2Unit(h.greenMWh??0,"MWh PCI")+" / "+vdH2Unit(h.otherMWh??0,"MWh PCI"))}
 ${vdH2Row("Charge / reconversion au dernier pas",vdH2Unit(f.chargeMW,"MW",3)+" / "+vdH2Unit(f.dischargeMW,"MW",3))}
 </dl>
 <details><summary>Bilan physique du dernier pas</summary><dl>
 ${vdH2Row("Électricité consommée",vdH2Unit(f.inputMWh,"MWh",4))}
 ${vdH2Row("Hydrogène produit (dont tracé renouvelable)",vdH2Unit(f.producedMWh,"MWh PCI",4)+" (dont "+vdH2Unit(f.greenProducedMWh,"MWh PCI",4)+")")}
 ${vdH2Row("Pertes d’électrolyse",vdH2Unit(f.electrolysisLossMWh,"MWh",4))}
 ${vdH2Row("Pertes de stockage",vdH2Unit(f.leakedMWh,"MWh PCI",6))}
 ${vdH2Row("Hydrogène reconverti",vdH2Unit(f.usedMWh,"MWh PCI",4))}
 ${vdH2Row("Électricité réinjectée",vdH2Unit(f.outputMWh,"MWh",4))}
 ${vdH2Row("Pertes de reconversion",vdH2Unit(f.reconversionLossMWh,"MWh",4))}
 </dl></details>
 ${vdH2Policy(h,disabled)}
 <form class=vd-h2-form data-h2-project data-z="${e(h.z)}"><label>Ouvrage<select name=asset>${Object.entries(vdH2Kind).map(([k,l])=>'<option value="'+k+'" '+(vdH2Panel.drafts["asset:"+h.z]===k?"selected":"")+'>'+l+'</option>').join("")}</select></label><button class="btn ghost" ${disabled?"disabled":""}>Chiffrer le dossier</button></form>
 ${works.length?`<h4>Dossiers administratifs</h4>${works.map(w=>{
 const state={review:"En instruction",permitted:"Autorisé, travaux à lancer",building:"En construction",online:"En service",denied:"Refusé"}[w.status]??w.status;
 return `<section class=vd-h2-box data-h2-project-id="${e(w.id)}"><h4>${e(vdH2Kind[w.kind]??w.kind)} · <span class=vd-h2-pill>${e(state)}</span></h4><dl>
 ${vdH2Row("Échéance",vdH2Date(w.dueTick))}
 ${vdH2Row("Investissement",vdH2Money(w.costCents))}
 ${vdH2Row("Déjà payé",vdH2Money(w.paidCents))}
 ${Number.isFinite(w.grantCents)?vdH2Row("Montant d’aide au dossier",vdH2Money(w.grantCents)):""}
 </dl>${w.status==="permitted"?'<button class="btn ghost" type=button data-h2-action="start" data-id="'+e(w.id)+'" '+(disabled?"disabled":"")+'>Chiffrer le lancement</button>':""}</section>`;
 }).join("")}`:""}
 </article>`;
}
function vdH2Quote(q,params,disabled){
 if(!q)return "";
 if(q.ok===false)return '<p class=warn data-h2-quote>'+e(q.reason??q.error??"Devis indisponible.")+'</p>';
 return '<section class=vd-h2-box data-h2-quote><h3>'+e(q.title??(params?.kind==="h2Policy"?"Nouvelle consigne d’exploitation":params?.kind==="file"?"Dossier · "+(vdH2Kind[params.asset]??"Ouvrage"):"Lancement des travaux"))+'</h3><dl>'+
 (Number.isFinite(q.costCents)?vdH2Row("Montant de l’ordre",vdH2Money(q.costCents)):"")+
 (Number.isFinite(q.grantCents)?vdH2Row("Aide indicative, non encaissée",vdH2Money(q.grantCents)):"")+
 (q.dueTick!=null?vdH2Row("Mise en service prévue",vdH2Date(q.dueTick)):"")+
 (params?.kind==="h2Policy"?vdH2Row("Alimentation",Object.fromEntries(vdH2Modes.chargeMode)[params.chargeMode])+
 vdH2Row("Reconversion",Object.fromEntries(vdH2Modes.dischargeMode)[params.dischargeMode])+
 vdH2Row("Plafond d’achat / seuil de reconversion",vdH2Unit(params.buyMaxEUR,"€/MWh")+" / "+vdH2Unit(params.sellMinEUR,"€/MWh"))+
 vdH2Row("Réserve minimale",vdH2Unit(params.reservePct,"%")):"")+
 (q.permit!=null?vdH2Row("Autorisation",typeof q.permit==="string"?vdH2State[q.permit]??q.permit:q.permit?"Obligatoire":"Pas requise"):"")+
 '</dl><p>'+e(q.message??"Aucun effet avant confirmation du serveur.")+'</p>'+
 vdH2Btn("order","Confirmer",disabled)+vdH2Btn("cancel","Annuler",disabled)+'</section>';
}
function vdH2Desk(g,u){
 const d=u?.greenH2;
 if(!d)return '<section id=vd-h2-desk class=mkt-terminal><h2>Hydrogène industriel</h2><p>Relevé serveur indisponible.</p></section>';
 const scope=vdH2Scope(g,d),p=vdH2Pending(),locked=vdH2Panel.busy||!!p;
 const pendingQuote=vdH2Panel.quote?.scope===scope?vdH2Panel.quote:null;
 const receipt=vdH2Panel.receipt?.scope===scope?vdH2Panel.receipt.receipt:null;
 const reported=new Map((d.hubs??[]).map(h=>[h.z,h]));
 const hubs=(d.zones??[]).map(z=>({...reported.get(z.z),z:z.z,zoneName:z.name}));
 const listed=new Set(hubs.map(h=>h.z));
 for(const h of reported.values())if(!listed.has(h.z))hubs.push(h);
 const greenMWh=hubs.reduce((n,h)=>n+(h.greenMWh??0),0);
 const stockMWh=greenMWh+hubs.reduce((n,h)=>n+(h.otherMWh??0),0);
 const total={stockMWh,stockTonnes:stockMWh*.03,greenMWh}, specs=d.specs??{};
 return `<section class="mkt-terminal vd-h2" id="vd-h2-desk">
 <p class=label>Conduite / Combustibles</p><h2>Hydrogène industriel</h2>
 <p>Produire de l’H₂ par électrolyse, le stocker en cavité saline puis le reconvertir en électricité. L’énergie de l’hydrogène est exprimée en MWh PCI.</p>
 <div class=vd-h2-kpis>
 <div><span>Stock physique</span><strong>${e(vdH2Unit(total.stockMWh,"MWh PCI"))}</strong><small>${e(vdH2Unit(total.stockTonnes,"t H₂",3))}</small></div>
 <div><span>Stock renouvelable tracé</span><strong>${e(vdH2Unit(total.greenMWh,"MWh PCI"))}</strong></div>
 <div><span>Électrolyseur · rendement PCI</span><strong>${e(vdH2Unit(Number.isFinite(specs.electrolyser?.efficiency)?100*specs.electrolyser?.efficiency:null,"%",1))}</strong></div>
 <div><span>Reconversion · rendement électrique</span><strong>${e(vdH2Unit(Number.isFinite(specs.reconverter?.efficiency)?100*specs.reconverter?.efficiency:null,"%",1))}</strong></div>
 </div>
 <p class=meta>Dimension nominale : ${e(vdH2Unit(specs.electrolyser?.powerMW,"MW",0))} par électrolyseur, ${e(vdH2Unit(specs.cavern?.capacityMWh,"MWh PCI",0))} par cavité et ${e(vdH2Unit(specs.reconverter?.powerMW,"MW",0))} par reconvertisseur. Dépose un dossier, attends l’autorisation avant de lancer les travaux et vérifie l’aide dans le dossier.</p><p class=meta>Seul le surplus renouvelable local effectivement mesuré peut alimenter le stock étiqueté renouvelable. Importer de l’électricité, même à bas prix, ne donne pas ce label. Une production ou un transfert de stock n’est pas une recette.</p>
 <p id=vd-h2-status role=status>${e(vdH2Panel.message)}</p>
 ${p?`<section class="vd-h2-box warn"><h3>Réponse non confirmée</h3><p>Référence : ${e(p.requestRef)}. Ne crée pas un deuxième ordre.</p>${p.scope===scope?vdH2Btn("resume","Rejouer la même référence",vdH2Panel.busy):vdH2Btn("discard","Écarter la référence de l’ancienne campagne",vdH2Panel.busy)}</section>`:""}
 ${vdH2Quote(pendingQuote?.quote,pendingQuote?.params,locked)}${vdH2Receipt(receipt)}
 <div class=vd-h2-columns>${hubs.map(h=>vdH2Hub(h,d.projects??[],locked)).join("")}</div>
 ${hubs.length?"":"<p>Aucun site industriel disponible.</p>"}
 </section>`;
}
function vdH2NowScope(){return vdH2Scope(snapshot?.game,snapshot?.ui?.greenH2);}
const vdH2Reasons=(r,d)=>r?.error??r?.reason??r?.message??d;
async function vdH2Preview(params){
 if(vdH2Panel.busy||vdH2Pending())return;
 const scope=vdH2NowScope();
 if(!scope){vdH2Panel.message="Campagne non identifiée. Actualise le relevé.";vdH2Redraw();return;}vdH2Panel.busy=true;vdH2Panel.quote=null;vdH2Panel.message="";
 try{
  const r=await vdH2Body("infraQuote",{quote:params});
  if(vdH2NowScope()!==scope)return;
  if(r?.ok&&r.quote?.token&&r.scope===scope){
   vdH2Panel.quote={quote:r.quote,params,scope};
  }else vdH2Panel.message=vdH2Reasons(r,"Devis indisponible.");
 }catch{vdH2Panel.message="Impossible d’obtenir le devis. Aucun ordre n’a été envoyé.";}
 finally{vdH2Panel.busy=false;vdH2Redraw();}
}
async function vdH2Apply(p){
 if(vdH2Panel.busy||p.scope!==vdH2NowScope())return;
 vdH2Remember(p);vdH2Panel.busy=true;vdH2Panel.message="Confirmation serveur en cours…";vdH2Redraw();
 try{
  const r=await vdH2Body("infraOrder",p);
  if(r?.ok&&r.receipt&&r.scope===p.scope){
   vdH2Remember(null);vdH2Panel.quote=null;
   if(p.quote.kind==="h2Policy")delete vdH2Panel.drafts[p.quote.z];
   vdH2Panel.receipt={receipt:r.receipt,scope:p.scope};
   vdH2Panel.message=vdH2Reasons(r.receipt,"Reçu serveur confirmé.");
   if(vdH2OnDesk()&&vdH2NowScope()===p.scope)await read(true);
  }else if(r?.definitive===true||[400,422].includes(r?.status)){
   vdH2Remember(null);vdH2Panel.quote=null;
   vdH2Panel.message=vdH2Reasons(r,"Ordre refusé. Demande un nouveau devis.");
  }else vdH2Panel.message="Statut inconnu. Rejoue exactement la même référence.";
 }catch{vdH2Panel.message=vdH2Pending()?"Réponse interrompue. Rejoue exactement la même référence.":"Reçu confirmé. Actualise le relevé si nécessaire.";}
 finally{vdH2Panel.busy=false;vdH2Redraw();}
}
function vdH2Input(form){
 const data=new FormData(form),z=Number(form.dataset.z);
 return Object.fromEntries([["kind","h2Policy"],["z",z],...vdH2PolicyFields.map(k=>[k,k.endsWith("Mode")?data.get(k):Number(data.get(k))])]);
}
if(typeof document!=="undefined"){
 document.addEventListener("input",ev=>{
  const f=ev.target?.closest?.("#vd-h2-desk form");if(!f)return;
  if(f.matches("[data-h2-policy]"))vdH2Panel.drafts[f.dataset.z]=vdH2Input(f);
  if(f.matches("[data-h2-project]"))vdH2Panel.drafts["asset:"+f.dataset.z]=new FormData(f).get("asset");
 });
 document.addEventListener("submit",ev=>{
  const form=ev.target?.closest?.("#vd-h2-desk form");if(!form)return;
  const z=Number(form.dataset.z);if(!vdH2IsZone(z))return;
  ev.preventDefault();
  if(form.matches("[data-h2-policy]"))void vdH2Preview(vdH2Input(form));
  if(form.matches("[data-h2-project]"))void vdH2Preview({kind:"file",asset:new FormData(form).get("asset"),z});
 });
 document.addEventListener("click",ev=>{
  const t=ev.target?.closest?.("#vd-h2-desk [data-h2-action]");if(!t||t.disabled||vdH2Panel.busy)return;
  const action=t.dataset.h2Action, pending=vdH2Pending(), scope=vdH2NowScope();
  if(action==="resume"&&pending?.scope===scope){void vdH2Apply(pending);return;}
  if(action==="discard"&&pending&&pending.scope!==scope){vdH2Remember(null);vdH2Panel.message="Référence locale écartée. Aucun ordre envoyé.";vdH2Redraw();return;}
  if(pending)return;
  if(action==="start"){void vdH2Preview({kind:"start",id:Number(t.dataset.id)});return;}
  if(action==="cancel"){vdH2Panel.quote=null;vdH2Redraw();return;}
  const q=vdH2Panel.quote;
  if(action==="order"&&q?.scope===scope&&q.quote?.token){
   void vdH2Apply({requestRef:crypto.randomUUID(),scope,quote:q.params,token:q.quote.token});
  }
 });
}
