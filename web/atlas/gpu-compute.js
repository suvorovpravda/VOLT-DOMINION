const gpuModeLabels={surplus:"Surplus du réseau",market:"Surplus + import plafonné",off:"Production suspendue"};
const gpuEuros=k=>unit(k*1000,"€",2);
const gpuRiskLabel={blocked:"Signature bloquée par la capacité électrique",high:"Risque électrique élevé",watch:"Marge électrique faible",unknown:"Historique insuffisant",ok:"Aucun blocage électrique observé"};
function gpuContinuityDetails(d){
 if(!d)return "";
 const high=d.level==="high",blocked=d.level==="blocked";
 return `<section class="tile gpu-power-risk" aria-label="Vérification de l’alimentation"><h3>${e(gpuRiskLabel[d.level])}</h3>
 <p class="${high||blocked?"warn":"meta"}">${e(d.reason)}</p>
 ${row("Disponible maintenant",unit(d.currentKW,"kW",1))}${row("Pleine cadence",unit(d.requiredKW,"kW",1))}
 ${row("Temps minimal à pleine cadence",unit(d.needHours,"h simulées",1))}
 ${row("Relevés horaires sur les dernières 24 h",d.observed+" / 24")}
 ${d.observed?row("Relevés sans courant disponible",(d.priorityStops+d.powerStops)+" / "+d.observed)+(d.priorityStops?row("Dont clients prioritaires non servis",String(d.priorityStops)):""):""}
 ${d.projectedGPUh!=null?row("Travail possible si les conditions se répètent",unit(d.projectedGPUh,"GPU·h",0)):""}
 ${d.workShortfallGPUh>0?row("Travail susceptible de manquer",unit(d.workShortfallGPUh,"GPU·h",0)):""}
 ${(high||blocked||d.level==="watch")&&d.advice?`<p><strong>Avant de signer :</strong> ${e(d.advice)}</p>`:""}
 <p class=meta>Ce calcul ne réserve pas de courant et ne garantit pas la livraison. La demande, les prix et les autres usages peuvent changer.</p>
 ${high?'<label><input id="gpu-power-risk-ack" type=checkbox> Je signe malgré le risque de retard et de pénalité.</label>':""}</section>`;
}
if(typeof document!=="undefined")document.addEventListener("change",ev=>{
 if(ev.target?.id==="gpu-power-risk-ack"){
  const sign=document.querySelector('dialog [data-a="gpu-client-confirm"]');if(sign)sign.disabled=!ev.target.checked;
 }
});
const gpuExecLabel={computing:"En calcul",unavailable:"Pas en service",paused:"Alimentation suspendue", "no-job":"Sans contrat actif",
 "network-first":"Clients du réseau prioritaires",tariff:"Import au-dessus du plafond ; surplus insuffisant",surplus:"En attente de surplus",capacity:"Puissance disponible insuffisante"};
const gpuStatusLabel={issued:"Devis ouvert · statut à vérifier",signed:"Contrat confirmé",refused:"Signature refusée",expired:"Devis expiré",missing:"Reçu indisponible"};
const gpuOrderActions=q=>button("gpu-status","Vérifier le statut",`type="button" data-quote="${e(q.id)}"`,"ghost");
let gpuUiBusy=false;
function gpuOrderModal(q,allowConfirm=false){
 const signed=q.status==="signed", issue=q.status==="issued", high=q.continuity?.level==="high",blocked=q.continuity?.level==="blocked";
 modal(`<section class=tile><div class=label>DEVIS GPU · ${e(gpuStatusLabel[q.status]??"Statut à vérifier")}</div><h2>${e(q.client??"Contrat GPU")}</h2>
  ${row("Baie réservée au devis","Nº "+q.rack)}${row("Travail et délai",unit(q.volume,"GPU·h",0)+" · "+unit(q.hours,"h simulées",0))}
  ${row("Règlement à la livraison",gpuEuros(q.total))}${row("Pénalité",gpuEuros(q.penalty))}
  ${row("Valable jusqu’au",caseMoment(q.expires))}
  ${signed?row("Contrat enregistré","Nº "+q.contract):""}
  ${issue?'<p class="meta">Nouveau contrat : dès le jalon post-quantique, le débit de travail d’une baie non modernisée tombe à 60 %. Les contrats déjà signés gardent leurs conditions.</p>':""}
  <p id=gpu-order-status role=status>${e(q.message??(allowConfirm?"La baie et les montants de ce devis ne changent pas avec la navigation.":"Statut à vérifier. Cette consultation ne signe rien."))}</p>
  ${issue&&allowConfirm?gpuContinuityDetails(q.continuity)+(blocked?button("view","Ouvrir la conduite réseau",'type="button" data-v="ops"',"primary"):button("gpu-client-confirm","Signer ce devis",`type="button" data-quote="${e(q.id)}"${high?" disabled":""}`,"primary")):""}
  ${gpuOrderActions(q)}${button("close","Fermer",'type="button"',"ghost")}</section>`);
}
const gpuValidRef=id=>typeof id==="string"&&/^gq-[0-9a-f]{32}$/.test(id);
const gpuPendingKey="vd.gpu.pending";
let gpuPendingMemory=null;
function gpuPending(){
 try{const id=sessionStorage.getItem(gpuPendingKey);if(gpuValidRef(id))return id;}catch{}
 return gpuPendingMemory;
}
function gpuRemember(id){
 gpuPendingMemory=id;
 try{if(id)sessionStorage.setItem(gpuPendingKey,id);else sessionStorage.removeItem(gpuPendingKey);}catch{}
}
const gpuTerminal=status=>["signed","refused","expired"].includes(status);
async function gpuIssueUi(a,opener){
 if(gpuUiBusy)return;
 const pending=gpuPending();
 if(pending){await gpuStatusUi(pending,opener);return;}
 const intent=voltBeginDialogIntent(opener);gpuUiBusy=true;
 try{
  const result=await api("/api/play",{op:"gpuIssue",view:"mining",id:Number(a.id),offer:Number(a.offer)}),q=result?.order;
  if(!voltDialogIsCurrent(intent))return;
  if(q?.status==="issued"&&gpuValidRef(q.id)&&tab==="mining"&&mineTab==="compute")
   voltUseDialogIntent(intent,()=>gpuOrderModal(q,true));
  else toast(q?.message??result?.error??"Aucun devis émis. Aucune signature envoyée.");
 }catch{if(voltDialogIsCurrent(intent))toast("Devis indisponible. Aucune signature envoyée.");}
 finally{gpuUiBusy=false;}
}
async function gpuConfirmUi(control){
 if(gpuUiBusy)return;
 const id=control.dataset.quote, ack=$("gpu-power-risk-ack")?.checked===true,previous=gpuPending();
 if(!gpuValidRef(id))return;
 if(previous&&previous!==id){await gpuStatusUi(previous,control);return;}
 const intent=voltBeginDialogIntent(control);
 gpuUiBusy=true;control.disabled=true;gpuRemember(id);
 const unknown=()=>{
  if(!voltDialogIsCurrent(intent))return;
  if(control.isConnected&&$("gpu-order-status"))$("gpu-order-status").textContent="Statut à vérifier. Reprends cette référence dans le suivi avant toute nouvelle signature.";
  toast("Statut à vérifier. Reprends le même devis.");
 };
 try{
  const r=await api("/api/play",{op:"gpuConfirm",view:"mining",id,acceptPowerRisk:ack}),q=r?.order;
  if(!voltDialogSameSession(intent))return;
  if(q?.id===id&&gpuTerminal(q.status)){
   if(gpuPending()===id)gpuRemember(null);
   if(voltUseDialogIntent(intent,()=>gpuOrderModal(q)))toast(q.message??gpuStatusLabel[q.status]);
  }else unknown();
 }catch{unknown();}
 finally{
  gpuUiBusy=false;
  if(control.isConnected&&voltDialogIsCurrent(intent))control.disabled=false;
  if(!busy&&voltDialogSameSession(intent))void read();
 }
}
async function gpuStatusUi(id,opener){
 if(gpuUiBusy||!gpuValidRef(id))return;
 const intent=voltBeginDialogIntent(opener);gpuUiBusy=true;
 try{
  const r=await api("/api/gpu/status",{id}),q=r?.order;
  if(!voltDialogSameSession(intent))return;
  if(q?.id===id&&gpuTerminal(q.status)&&gpuPending()===id)gpuRemember(null);
  if(!voltDialogIsCurrent(intent))return;
  if(q?.id===id&&tab==="mining"&&mineTab==="compute")
   voltUseDialogIntent(intent,()=>gpuOrderModal(q,q.status==="issued"&&gpuPending()===id));
  else toast(q?.message??"Statut à vérifier. Aucun nouvel ordre envoyé.");
 }catch{if(voltDialogIsCurrent(intent))toast("Statut à vérifier. Aucun nouvel ordre envoyé.");}
 finally{gpuUiBusy=false;}
}
const gpuDomKey=n=>n.nodeType===1?(n.dataset.gpuKey??(n.dataset.a?JSON.stringify([n.dataset.a,n.dataset.k,n.dataset.id,n.dataset.offer,n.dataset.quote,n.dataset.deal,n.dataset.count]):null)):null;
function gpuPatchDom(old,next){
 if(old.nodeType===3){if(old.data!==next.data)old.data=next.data;return;}
 if(old.nodeType!==1)return;
 for(const a of Array.from(old.attributes))if(!next.hasAttribute(a.name))old.removeAttribute(a.name);
 for(const a of Array.from(next.attributes))if(old.getAttribute(a.name)!==a.value)old.setAttribute(a.name,a.value);
 const existing=[...old.childNodes], used=new Set();
 const same=(a,b)=>a.nodeType===b.nodeType&&a.nodeName===b.nodeName;
 let cursor=old.firstChild;
 for(const n of next.childNodes){
  const key=gpuDomKey(n);
  let live=key!=null?existing.find(x=>!used.has(x)&&same(x,n)&&gpuDomKey(x)===key):
   cursor&&!used.has(cursor)&&same(cursor,n)&&gpuDomKey(cursor)==null?cursor:null;
  if(!live)live=n.cloneNode(true);
  if(live!==cursor)old.insertBefore(live,cursor);
  used.add(live);if(live!==n)gpuPatchDom(live,n);
  cursor=live.nextSibling;
 }
 for(const n of existing)if(!used.has(n)&&n.parentNode===old)n.remove();
}
function gpuReplacePanel(panel,html,force){
 const old=panel.querySelector("#gpu-compute");
 if(old&&vdBankGestureActive()&&!force)return;
 const t=panel.ownerDocument.createElement("template");t.innerHTML=html;
 const fresh=t.content.querySelector("#gpu-compute");
 if(!old||!fresh){panel.replaceChildren(t.content);return;}
 const newer=t.content.querySelector("#vd-c7-desk"), earlier=panel.querySelector("#vd-c7-desk");
 if(earlier&&newer)gpuPatchDom(earlier,newer);
 else if(newer)panel.prepend(newer);
 else earlier?.remove();
 gpuPatchDom(old,fresh);
}
function gpuStartPanel(g,b){
 const active=b.racks.filter(r=>r.end==null||r.end>g.t);
 const first=b.book.find(m=>m.key==="studio24")?.quotes.find(q=>q.deal==="lease"&&q.count===16);
 const commission=active.find(r=>!r.online&&r.at<=g.t);
 const pending=active.filter(r=>r.at>g.t).sort((a,b)=>a.at-b.at)[0];
 const ready=active.some(r=>r.ready);
 const hasMatch=b.offers.some(o=>o.eligible.length>0);
 const jump=(target,label)=>button("gpu-jump",label,`type="button" data-target="${target}"`,"primary");
 let contents;
 if(!active.length)contents='<p><strong>Aucune baie en service.</strong> Le marché est consultable mais aucun client ne peut encore être signé. Commence par un devis de location au siège.</p>'+
  (first?button("gpu-order-review","Voir le premier devis de location · "+gpuEuros(first.cost),'type="button" data-k="studio24" data-count="16" data-deal="lease"',"primary"):"")+
  '<p class=meta>Aucun débit avant confirmation. Après la livraison, la mise en service est manuelle.</p>';
 else if(commission)contents='<p>Baie nº '+commission.id+' livrée. Mets-la en service si le siège est raccordé.</p>'+
  button("gpu-commission","Mettre en service la baie nº "+commission.id,`type="button" data-id="${commission.id}"`,"primary");
 else if(!ready&&pending)contents='<p>En installation : baie nº '+pending.id+'. Attends la livraison : '+e(remain(pending.at,g.t))+'.</p>'+jump("gpu-installed","Voir les baies et leurs délais");
 else if(!ready)contents='<p>Les baies sont installées, mais aucune ne peut travailler. Vérifie leur état et le raccordement du siège.</p>'+jump("gpu-installed","Vérifier mes baies");
 else if(!b.offers.length)contents='<p>Aucune offre disponible pour ce cycle. Renouvellement : '+e(caseMoment(b.marketAt))+'. Les contrats déjà signés se suivent dans « Livraisons et règlements ».</p>'+jump("gpu-results","Suivre mes livraisons");
 else if(!hasMatch)contents='<p>Le marché contient des contrats, mais aucune baie ne remplit leurs conditions. Chaque offre indique pourquoi : mémoire, disponibilité, courant ou durée restante du bail.</p>'+jump("gpu-client-market","Lire les conditions des contrats");
 else contents='<p>Au moins une baie répond aux conditions d’un contrat. Examine le délai, la mémoire et le risque électrique avant de signer.</p>'+jump("gpu-client-market","Voir les contrats à examiner");
 return '<section id="gpu-start" class="tile" aria-labelledby="gpu-start-title"><h3 id="gpu-start-title">Prochaine action</h3>'+contents+'</section>';
}
function gpuPanel(g,b,hardwarePanel=""){
 if(!b)return "";
 const pending=gpuPending(), resume=pending?'<section class=tile aria-label="Suivi de la signature GPU"><p class=meta>Vérifie le même devis avant de signer un autre contrat.</p>'+button("gpu-status","Reprendre la vérification GPU",'type="button" data-quote="'+e(pending)+'"',"ghost")+'</section>':"";
 const metric=(title,value,note)=>'<div><span>'+e(title)+'</span><strong>'+e(value)+'</strong><small>'+e(note)+'</small></div>';
 const racks=b.racks.map(r=>{
  const current=b.jobs.find(j=>j.rack===r.id&&j.status==="running"),expired=r.end!=null&&r.end<=g.t;
  const status=expired?"Bail expiré":r.at>g.t?"En installation":r.ready?"En service":r.online?"Réseau indisponible":"À mettre en service";
  return `<article class=tile data-gpu-key="rack-${r.id}"><p class=label>BAIE Nº ${r.id} · ${e(status)}</p><h3>${e(r.spec.label)} × ${r.count}</h3>
  ${row("Mémoire par GPU",unit(r.spec.vram,"Go",0))}${row("Puissance de pointe",unit(r.count*r.spec.kw,"kW",1))}
  ${r.at>g.t?row("Disponible dans",remain(r.at,g.t)):""}${r.end!=null?row("Fin du bail",caseMoment(r.end)):""}
  ${current?row("Client actuel",e(current.client)):""}${row("Exécution",e(gpuExecLabel[r.execution]??"Non mesurée"))}${row("Au pas courant",unit(r.powerKW??0,"kW",1)+" · "+unit(r.stepGPUh??0,"GPU·h",2))}${row("Cumul des contrats conservés",unit(r.retainedGPUh??0,"GPU·h",1))}${r.deal==="lease"?row("Location payée à la commande",money(r.cost)):""}${row("Alimentation",e(gpuModeLabels[r.mode]??"—"))}
  <div class=group>${!expired&&r.at<=g.t&&!r.online?button("gpu-commission","Mettre en service",`type="button" data-id="${r.id}"`,"primary"):""}
  ${r.ready?Object.entries(gpuModeLabels).filter(([k])=>k!==r.mode).map(([k,label])=>button("gpu-power-review",e(label),`type="button" data-k="${k}" data-id="${r.id}"`,"ghost")).join(""):""}</div></article>`;
 }).join("");
 const offers=b.offers.map(o=>`<article class=tile data-gpu-key="offer-${o.id}"><p class=label>${e(o.task)}</p><h3>${e(o.client)}</h3>
 ${row("Volume à rendre",unit(o.volume,"GPU·h",0))}${row("Mémoire requise par GPU",unit(o.vram,"Go",0))}
 ${row("Délai après signature",unit(o.hours,"h simulées",0))}${row("Règlement à la livraison",gpuEuros(o.total))}
 ${row("Pénalité en cas de retard",gpuEuros(o.penalty))}
 <div class=group>${o.eligible.map(r=>button("gpu-client-review","Examiner avec la baie nº "+r.id+(r.continuity?.level==="blocked"?" · signature bloquée":r.continuity?.level==="high"?" · risque élevé":""),`type="button" data-id="${r.id}" data-offer="${o.id}"`,"primary")).join("")}</div>
 ${o.blocked.length?`<p class=meta>${o.blocked.map(r=>"Baie nº "+r.id+" : "+e(r.reason)).join(" · ")}</p>`:o.eligible.length?"":"<p class=meta>Installe une baie GPU pour accéder à ce contrat.</p>"}</article>`).join("");
 const jobs=b.jobs.slice(0,16).map(j=>`<article class=tile data-gpu-key="job-${j.id}"><p class=label>${e(j.task)} · BAIE Nº ${j.rack}</p><h3>${e(j.client)}</h3>
 ${row("État",j.status==="paid"?"Livré et payé":j.status==="missed"?"Délai dépassé":"En production")}
 ${row("Échéance",caseMoment(j.due))}${row("Travail livré",unit(j.progress,"GPU·h",1)+" / "+unit(j.volume,"GPU·h",0))}
 <progress aria-label="Avancement du contrat GPU" value="${j.progress}" max="${j.volume}"></progress>
 ${row("Énergie consommée",unit(j.energy,"MWh",3))}${row("Coûts directs engagés",gpuEuros(j.cost))}
 ${row("Vente d’électricité sacrifiée estimée",gpuEuros(j.opportunity))}${row("Encaissé",gpuEuros(j.receipt))}
 ${j.paidPenalty?row("Pénalité payée",gpuEuros(j.paidPenalty)):""}${j.status!=="running"?row("Résultat du contrat, hors achat/location de la baie",gpuEuros(j.receipt-j.paidPenalty-j.cost-j.opportunity)):""}</article>`).join("");
 const orders=(b.orders??[]).map(q=>`<article class=tile data-gpu-key="${e(q.id)}"><h3>${e(q.client)} · baie nº ${q.rack}</h3>
  ${row("État",e(gpuStatusLabel[q.status]??"Statut à vérifier"))}${q.contract?row("Contrat","Nº "+q.contract):""}${gpuOrderActions(q)}</article>`).join("");
 return `<section class=mine-portfolio id=gpu-compute aria-labelledby=gpu-title><header class=mine-portfolio-hero><div><p class=label>VOLT DOMINION / CALCUL PROFESSIONNEL</p><h2 id=gpu-title tabindex=-1>Calcul GPU · services aux entreprises</h2>
 <p>Installe une baie séparée du minage au siège. Une GPU·h, c’est une carte en calcul pendant une heure. Le client paie en euros quand tout le travail promis est livré.</p></div></header>
 ${gpuStartPanel(g,b)}
 <div class=mine-portfolio-kpis>${metric("Puissance appelée",unit(b.power*1000,"kW",1),unit(b.imports*1000,"kW importés",1))}
 ${metric("Ventes encaissées",gpuEuros(b.totals.receipts),"Hors crypto et hors contrats en cours")}
 ${metric("Coûts directs et pénalités",gpuEuros(b.totals.direct+b.totals.penalties),"Énergie importée, service et retards")}
 ${metric("Dépenses de matériel",gpuEuros(b.totals.capex),"Achats et locations de baies")}
 ${metric("Solde d’activité encaissé",gpuEuros(b.totals.receipts-b.totals.direct-b.totals.penalties-b.totals.capex),"Avant électricité non exportée et charges de groupe")}</div>
 <div id="gpu-client-market" tabindex="-1">${card("Contrats clients",`<p>Prochaines offres : ${e(caseMoment(b.marketAt))}. Un contrat actif par baie. Les clients du réseau électrique restent prioritaires sur le calcul.</p><div class=tiles>${offers||"<p>Aucune nouvelle offre ce cycle.</p>"}</div>`,"1 · MARCHÉ")}</div>
 ${orders?card("Suivi des devis GPU",`<p>Retrouve tes devis après un rechargement. Vérifier ne signe rien.</p><div class=tiles>${orders}</div>`):""}
 <div id="gpu-installed" tabindex="-1">${card("Tes baies GPU",`<p>« Surplus » utilise le courant restant après les usages prioritaires. Le mode import complète au plus jusqu’à 250 €/MWh et dans la limite d’interconnexion. Suspendre le courant n’arrête pas l’horloge du contrat.</p><div class=tiles>${racks||"<p>Aucune baie installée. Tu peux louer une première baie pour tester la demande.</p>"}</div>`,"2 · CAPACITÉ ET COURANT")}</div>
 <div id="gpu-results" tabindex="-1">${card("Livraisons et règlements",`<div class=tiles>${jobs||"<p>Aucun contrat signé. Les coûts et les règlements apparaîtront ici.</p>"}</div>`,"3 · RÉSULTATS")}</div>
 ${resume}${hardwarePanel}
 ${card("Commander une baie",`<div class=tiles>${b.book.map(m=>`<article class=tile><h3>${e(m.label)}</h3>
 ${row("Mémoire par GPU",unit(m.vram,"Go",0))}${row("Puissance par GPU, auxiliaires inclus",unit(m.kw,"kW",2))}
 <div class=group>${m.quotes.map(q=>button("gpu-order-review",(q.deal==="buy"?"Acheter ":"Louer ")+q.count+" · "+money(q.cost),`type="button" data-k="${e(m.key)}" data-count="${q.count}" data-deal="${q.deal}"`,"ghost")).join("")}</div></article>`).join("")}</div>`,"4 · MATÉRIEL")}
 </section>`;
}
const hardwareOrderLabel={issued:"Devis à confirmer",completed:"Commande enregistrée",refused:"Commande refusée",expired:"Devis expiré",missing:"Référence indisponible",pending:"Statut à vérifier"};
let hardwareBusy=false,hardwareMemory=null;
function hardwarePending(){
 try{return localStorage.getItem("vd.hardware.pending")??hardwareMemory;}catch{return hardwareMemory;}
}
function hardwareRemember(id){
 hardwareMemory=id;try{if(id)localStorage.setItem("vd.hardware.pending",id);else localStorage.removeItem("vd.hardware.pending");}catch{}
}
function hardwareStatusButton(id,label="Vérifier le statut"){
 return button("hardware-status",label,`type="button" data-quote="${e(id)}"`,"ghost");
}
function hardwareOrderPanel(v){
 const entries=v.hardwareOrders??[], pending=hardwarePending();
 if(!entries.length&&!pending)return "";
 return card("Suivi des achats et locations de matériel",`<p>Le statut se consulte sans passer de nouvelle commande.</p>
 ${pending?hardwareStatusButton(pending,"Reprendre la vérification en attente"):""}
 <div class=tiles>${entries.map(q=>`<article class=tile><strong>${e(q.model)} × ${q.quantity}</strong>
 ${row("Montant",gpuEuros(q.cost))}${row("Statut",e(hardwareOrderLabel[q.status]??"À vérifier"))}
 ${hardwareStatusButton(q.id)}</article>`).join("")}</div>`);
}
const hardwareEurosExact = value => new Intl.NumberFormat("fr-FR",{
 style:"currency",currency:"EUR",minimumFractionDigits:2,maximumFractionDigits:2
}).format(value);
function hardwareOrderModal(q,bankView=false){
 const open=q.status==="issued", completed=q.status==="completed", gpu=q.family==="gpu";
 const chia=q.family==="chia", tax=q.tax;
 const name=chia?"Farming Chia · "+q.capacityTB+" To":`${q.deal==="lease"?"Location":"Achat"} · ${q.quantity} × ${q.model}`;
 modal(`<section class=tile><p class=label>MATÉRIEL · ${e(hardwareOrderLabel[q.status]??"À vérifier")}</p>
 <h2>${e(name)}</h2>${row(completed?"Débit enregistré":"Montant à confirmer",bankView?hardwareEurosExact(q.cost*1000):gpuEuros(q.cost))}
 ${bankView?row("Référence du reçu",e(q.id))+row("Date du débit",e(caseMoment(q.chargedAt))):""}
 ${tax?row("Prix HT",hardwareEurosExact(tax.ht))+row("TVA · "+e(tax.country)+" · "+unit(tax.rate,"%",1),hardwareEurosExact(tax.vat))+row("Total TTC",hardwareEurosExact(tax.ttc)):""}
 ${row("Implantation",e(q.supply))}${chia?row("Récompenses",q.settle==="store"?"Conserver les XCH":"Vendre chaque jour"):""}
 ${q.hardware?row("Processeur et RAM",e(q.hardware.cpuName)+" · "+q.hardware.ram+" Go")+row("Refroidissement",e(q.hardware.coolingName))+row("Puissance lors du plotting",unit(q.plotKW*1000,"W",0))+row("Puissance en farming",unit(q.farmKW*1000,"W",0)):""}
 ${row(chia?(q.hardware?.media==="ready"?"Livraison des disques préparés":"Création des plots, durée estimée"):"Délai",unit(q.hours,"h simulées",1))}
 ${completed?(chia?row("Matériel installé",unit(q.capacityTB,"To",0)):row(gpu?"Baie créée":"Lot créé","Nº "+q.assetId)):""}
 <p role=status id=hardware-order-status>${e(q.message??(open?"Aucun débit avant confirmation. L’électricité et les frais d’exploitation restent séparés.":""))}</p>
 ${open?button("hardware-confirm","Confirmer la commande",`type="button" data-quote="${e(q.id)}"`,"primary"):""}
 ${bankView?"":hardwareStatusButton(q.id)}${button("close","Fermer",'type="button"',"ghost")}</section>`);
}
const hardwareTerminal=status=>["completed","refused","expired"].includes(status);
async function hardwareIssueUi(purchase,opener){
 if(hardwareBusy)return;
 const pending=hardwarePending();
 if(pending){await hardwareStatusUi(pending,opener);return;}
 const intent=voltBeginDialogIntent(opener);hardwareBusy=true;
 try{
  const x=await api("/api/play",{op:"hardwareIssue",view:"mining",purchase}),q=x?.order;
  if(!voltDialogIsCurrent(intent))return;
  if(q?.id&&tab==="mining")voltUseDialogIntent(intent,()=>hardwareOrderModal(q));
  else toast(q?.message??x?.error??"Aucun devis émis. Aucune commande envoyée.");
 }catch{if(voltDialogIsCurrent(intent))toast("Le devis n’a pas été reçu. Aucune commande n’a été envoyée.");}
 finally{hardwareBusy=false;if(!busy&&voltDialogSameSession(intent))void read();}
}
async function hardwareStatusUi(id,opener){
 if(hardwareBusy)return;
 const intent=voltBeginDialogIntent(opener);hardwareBusy=true;
 try{
  const q=(await api("/api/hardware/status",{id}))?.order;
  if(!voltDialogSameSession(intent))return;
  if(q?.id===id&&hardwareTerminal(q.status)&&hardwarePending()===id)hardwareRemember(null);
  if(!voltDialogIsCurrent(intent))return;
  if(q?.id===id&&tab==="mining")voltUseDialogIntent(intent,()=>hardwareOrderModal(q));
  else toast(q?.message??"Statut indisponible. Aucun nouvel ordre envoyé.");
 }catch{if(voltDialogIsCurrent(intent))toast("Statut indisponible. Aucune nouvelle commande envoyée.");}
 finally{hardwareBusy=false;if(!busy&&voltDialogSameSession(intent))void read();}
}
async function hardwareConfirmUi(control){
 if(hardwareBusy)return;
 const id=control.dataset.quote,previous=hardwarePending();
 if(!/^hw-[0-9a-f]{32}$/.test(id??""))return;
 if(previous&&previous!==id){await hardwareStatusUi(previous,control);return;}
 const intent=voltBeginDialogIntent(control);
 hardwareBusy=true;control.disabled=true;hardwareRemember(id);
 function unknown(){
  if(!voltDialogIsCurrent(intent))return;
  const m=$("hardware-order-status");
  if(control.isConnected&&m)m.textContent="Statut inconnu. Vérifie ce reçu avant de repasser commande.";
  toast("Statut inconnu. Vérifie le même reçu.");
 }
 try{
  const q=(await api("/api/play",{op:"hardwareConfirm",view:"mining",id}))?.order;
  if(!voltDialogSameSession(intent))return;
  if(q?.id===id&&hardwareTerminal(q.status)){
   if(hardwarePending()===id)hardwareRemember(null);
   if(voltUseDialogIntent(intent,()=>hardwareOrderModal(q)))toast(q.message??hardwareOrderLabel[q.status]);
  }else unknown();
 }catch{unknown();}
 finally{
  hardwareBusy=false;
  if(control.isConnected&&voltDialogIsCurrent(intent))control.disabled=false;
  if(!busy&&voltDialogSameSession(intent))void read();
 }
}
function gpuReview(g,b,kind,a){
 const no=()=>toast("Ce devis n’est plus disponible. Consulte le dernier relevé.");
 if(!b)return no();
 const id=Number(a.id),count=Number(a.count),code=Number(a.offer),rack=b.racks.find(r=>r.id===id);
 if(!rack)return no();
 if(!Object.hasOwn(gpuModeLabels,a.k))return no();
 modal(`<h2>Alimentation GPU · baie nº ${id}</h2><p>Nouvelle consigne : ${e(gpuModeLabels[a.k])}. ${rack.busy?"Un contrat est en cours. Toute période sans courant réduit le délai restant sans annuler la pénalité.":""}</p>
 ${button("gpu-power-confirm","Appliquer la consigne",`type="button" data-id="${id}" data-k="${e(a.k)}"`,"primary")}${button("close","Annuler",'type="button"',"ghost")}`);
}
