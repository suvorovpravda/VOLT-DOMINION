// Read-only, per-workspace selection. Cross-pane details use only the current public index.
const workspaceInspectorKinds={
 quote:["Devis de minage","mining","configure","Ouvrir le devis complet"],
 asset:["Installation","plant","","Voir l’installation"],
 lot:["Lot de minage","mining","fleet","Ouvrir la salle du lot"],
 project:["Dossier énergétique","projects","files","Ouvrir le dossier"],
 contract:["Contrat","tenders","","Ouvrir le contrat"],
 loan:["Prêt","market","credit","Ouvrir Financements"],
 hq:["Solde du siège","market","property","Voir le contrat du siège"],
 depot:["Dépôt","fuels","depot","Ouvrir le dépôt"]
};
const workspaceInspectorAliases={installation:"asset",plant:"asset",mining:"lot",mine:"lot",dossier:"project",tender:"contract",credit:"loan",fuel:"depot"};
let workspaceInspectorSelection=null,workspaceInspectorSnapshot=null,workspaceLastInspection=null;
const workspaceInspectorHost=()=>document.getElementById("vd-work-inspector");
const workspaceInspectorMoney=n=>Number.isFinite(n)?money(n):null;
const workspaceInspectorUnit=(n,u,d=2)=>Number.isFinite(n)?unit(n,u,d):null;
const workspaceInspectorTime=(n,t)=>Number.isFinite(n)&&Number.isFinite(t)?n>t?remain(n,t):"Échéance atteinte":null;
const workspaceInspectorID=n=>typeof n==="string"||Number.isSafeInteger(n)?/^[a-zA-Z0-9_-]{1,80}$/.test(String(n))?String(n):null:null;
const workspaceInspectorKind=k=>Object.hasOwn(workspaceInspectorKinds,k)?k:Object.hasOwn(workspaceInspectorAliases,k)?workspaceInspectorAliases[k]:null;
function workspaceInspectorFindRows(rows,id,key="id"){return Array.isArray(rows)?rows.find(x=>x&&workspaceInspectorID(x[key])===id):null;}
function workspaceInspectorRoute(kind,id,view,part,label,action="workspace-inspector-route"){
 return {kind,id,view,part,label,action};
}
function workspaceInspectorDetails(current, sel){
 const {kind,id}=sel, u=current?.ui??{},g=current?.game??{},t=g.t, [type,view,part,next]=workspaceInspectorKinds[kind];
 const go=(v=view,k=part,l=next,a)=>workspaceInspectorRoute(kind,id,v,k,l,a);
 const index=Array.isArray(g.commandBar?.index)?g.commandBar.index.find(x=>x&&workspaceInspectorKind(x.kind)===kind&&workspaceInspectorID(x.id)===id):null;
 const base={type,title:index?.label??type+" nº "+id,detail:index?.detail??"Cette sélection n’est pas renseignée dans le poste courant.",facts:[],
  go:go(index&&["plant","connections","mining","projects","tenders","powerdesk","market","fuels"].includes(index.view)?index.view:view,index&&/^[a-z][a-z0-9-]{0,25}$/.test(index.part??"")?index.part:part),complete:false};
 const pack=(title,status,detail,facts,route=go())=>({...base,title:title??base.title,status,detail,facts:facts.filter(([,v])=>v!=null),go:route,complete:true});
 if(kind==="quote"){
  const j=typeof mineStudy!=="undefined"&&typeof minePayload==="function"&&mineStudy?.key===JSON.stringify(minePayload())?mineStudy.result?.main?.fullCost:null;
  if(!j)return {...base,title:"Devis de minage",detail:"Calcule le devis pour cette configuration : une modification rend le relevé précédent caduc."};
  return pack("Devis de minage","Estimation avant engagement","Le résultat inclut la mise chiffrée. Ni la revente ni la valeur des jetons conservés ne sont des encaissements.",
   [["Horizon",workspaceInspectorUnit(j.quoteHours,"h")],["Central · résultat net",workspaceInspectorMoney(j.central?.total)],
    ["Défavorable · résultat net",workspaceInspectorMoney(j.downside?.total)],["Trésorerie à prévoir (postes chiffrés)",workspaceInspectorMoney(j.cashNeed)],
    ["Valeur résiduelle · hors trésorerie",j.residue?workspaceInspectorMoney(j.residue.value):"Aucune · location"]],
    go("mining","configure","Ouvrir le devis complet","workspace-inspector-quote"));
 }
 if(kind==="asset"){
  const x=workspaceInspectorFindRows(u.plants,id)??workspaceInspectorFindRows(u.assets,id), b=workspaceInspectorFindRows(u.batteries,id);
  if(!x)return base;
  const k=x.diagnosis?.key??(x.needsHighVoltage?"high-line":x.needsWire?"no-wire":null), rule=typeof plantExplanations!=="undefined"&&Object.hasOwn(plantExplanations,k)?plantExplanations[k]:null;
  const name=rule?.[0]??(x.on?"En service":"À l’arrêt");
  const live=u.liveAssets?.[id];
  const route=["no-sector","no-wire","high-line","wire","line-limit"].includes(k)?go("connections","","Vérifier le raccordement"):
   ["fuel-link","fuel-works","fuel-depot","fuel-empty"].includes(k)?go("fuels","depot","Vérifier l’approvisionnement"):
   k==="inspection-restart"&&u.inspections?.restart?.some(r=>workspaceInspectorID(r.id)===id&&r.canStart)?
   go("plant","","Remettre en service","inspectionRestart"):go("plant","","Voir la télémétrie","asset-live");
  return pack(x.name,name,rule?.[1]??"L’état affiché ne suffit pas à identifier un blocage.",
   [["Secteur",x.place??(typeof x.z==="string"?x.z:null)],["Injection mesurée",workspaceInspectorUnit(b?b.discharging:x.output,"MW")],
    ["Puissance nominale",workspaceInspectorUnit(b?.maxMW??x.power??x.cap,"MW")],["Réserve électrique",workspaceInspectorUnit(b?.stored,"MWh")],
    ["Coût d’exploitation estimé",workspaceInspectorUnit(live?.costHour,"€/h")],["Usure",workspaceInspectorUnit(x.wear,"%",1)],
    ["Câble à construire",k==="no-wire"?workspaceInspectorMoney(x.wireCost):null],
    ["Coût du raccordement combustible",k==="fuel-link"?workspaceInspectorMoney(x.feed?.fee):null],
    ["Temps restant",workspaceInspectorTime(x.diagnosis?.until,t)],
    ["Imports évitables",!b&&x.output===0?"Non calculés : dépendent de la demande et du réseau":null]],route);
 }
 if(kind==="lot"){
  const w=u.workshop,x=workspaceInspectorFindRows(w?.fleet,id), dossier=workspaceInspectorFindRows(u.mineProjects,id);
  if(!x&&!dossier)return base;
  const machine=workspaceInspectorFindRows(w?.machines,workspaceInspectorID(x?.machine))?.label??dossier?.machine;
  const token=x?.productionTicker??x?.asset??"",asset=x?.splitAssets?x.groupAssets.pool+" + "+x.groupAssets.solo:workspaceInspectorFindRows(w?.assets,workspaceInspectorID(token))?.label??token;
  const margin=[x?.valuePerHour,x?.runningCostPerHour,x?.opportunityHour].every(Number.isFinite)?x.valuePerHour-x.runningCostPerHour-x.opportunityHour:null;
  const explanation=x&&typeof mineStateNote==="function"?mineStateNote(x,w,g):"Ouvre la salle du lot pour examiner son alimentation et ses commandes.";
  return pack("Lot "+id+(machine?" · "+machine:""),x?.state??dossier?.state,explanation,
   [["Secteur ou site",x?.siteLabel??dossier?.place],["Actif miné",asset||null],
    ["Puissance appelée",workspaceInspectorUnit(Number.isFinite(x?.mw)?x.mw*1000:null,"kW")],
    ...(x?.splitAssets?[["Pool · cadence payée",workspaceInspectorUnit(x.poolUnitsPerHour,x.groupAssets.pool+"/h",6)],["Solo · moyenne",workspaceInspectorUnit(x.soloUnitsPerHour,x.groupAssets.solo+"/h",6)]]:[["Production",workspaceInspectorUnit(x?.unitsPerHour,token?token+"/h":"unité/h",6)]]),
    ["Produit valorisé",workspaceInspectorUnit(x?.valuePerHour,"€/h")],["Encaissement",workspaceInspectorUnit(x?.cashPerHour,"€/h")],
    ["Coût d’exploitation",workspaceInspectorUnit(x?.runningCostPerHour,"€/h")],
    ["Marge après coût d’opportunité",workspaceInspectorUnit(margin,"€/h")]],go(view,part,next,"mine-open-room"));
 }
 if(kind==="project"){
  const x=workspaceInspectorFindRows(u.projects,id,"seq");
  if(!x)return base;
  const status={blocked:"Financement bloqué",finance:"Montage financier",permit:"Permis et avis municipal",approved:"Permis accordé",build:"Chantier",done:"Livré",refused:"Permis refusé",cancelled:"Dossier annulé"}[x.stage];
  const c=x.capital,funding=c&&typeof projectFundingRoom==="function"?projectFundingRoom(x):c?{
   usable:c.creditPending||c.bankHold||x.credit||!(c.creditAvailable>=100)?0:c.creditAvailable,
   afterDraw:null
  }:null;
  const gap=Number.isFinite(c?.gap)?Math.max(0,c.gap-(funding?.usable??0)):null;
  const detail=c?.creditPending?"Les aides en instruction ne sont pas déduites du budget.":c?.status==="cash-gap"||x.stage==="blocked"&&c?.gap>0?
   gap>0?"La trésorerie et le tirage disponible ne couvrent pas encore le coût du dossier.":"Le tirage disponible peut couvrir l’écart, mais rien n’est réservé sans confirmation.":x.detail;
  return pack(x.name,status,detail,[["Secteur",x.place],["Budget du chantier",workspaceInspectorMoney(x.cost)],
   ["Reste à réserver",workspaceInspectorMoney(c?.needed)],["Tirage affectable maintenant",workspaceInspectorMoney(funding?.usable)],
   ["Manque après tirage",c?.creditPending?null:workspaceInspectorMoney(gap)],["Aides confirmées",workspaceInspectorMoney(c?.aidApproved)],["Prochaine échéance",workspaceInspectorTime(x.at>0?x.at:null,t)]]);
 }
 if(kind==="contract"){
  if(id==="supply"&&u.contract){
   const x=u.contract;
   return pack(x.name,"Contrat de fourniture en cours","La prime dépend de la continuité de fourniture sur la période contractuelle.",
    [["Objectif de continuité",workspaceInspectorUnit(Number.isFinite(x.target)?x.target*100:null,"%")],
     ["Continuité mesurée",workspaceInspectorUnit(x.cover,"%")],
     ["Prime conditionnelle",workspaceInspectorMoney(x.reward)],["Échéance",workspaceInspectorTime(x.at,t)]],go("powerdesk","","Ouvrir la fourniture"));
  }
  const active=u.active&&Number.isFinite(u.active.at)&&(id==="active"||(workspaceInspectorID(u.active.id)??"public")===id)?u.active:null,offer=workspaceInspectorFindRows(u.offers,id);
  const x=active??offer;
  if(!x)return base;
  const rate=x.unit==="%", progress=active&&rate?x.need>0?100*x.value/x.need:null:x.value;
  return pack(x.name,active?"Contrat en cours":"Marché à examiner",x.readiness??x.desc??(active?"Le règlement dépend du respect de l’objectif à l’échéance.":"La signature n’est pas automatique."),
   [["Objectif",workspaceInspectorUnit(rate&&Number.isFinite(x.target)?x.target*100:x.target,x.unit??"unités")],
    ["Avancement",active?workspaceInspectorUnit(progress,x.unit??"unités"):null],
    ["Reste à livrer",active&&!rate&&[x.target,x.value].every(Number.isFinite)?workspaceInspectorUnit(Math.max(0,x.target-x.value),x.unit??"unités"):null],
    ["Échéance de réception",active?workspaceInspectorTime(x.at,t):null],["Délai après signature",!active?workspaceInspectorUnit(x.hours,"h"):null],
    ["Règlement si livré",workspaceInspectorMoney(x.award)],["Caution",workspaceInspectorMoney(x.bond)],["Stock au point de réception",active&&!rate?workspaceInspectorUnit(x.directStock,x.unit??"unités"):null]]);
 }
 if(kind==="loan"){
  const l=workspaceInspectorFindRows(u.credit?.termBank?.loans,id);
  if(!l)return base;
  const late=l.lateSince!=null;
  return pack(index?.label??"Prêt nº "+id,late?"Échéance impayée":l.balance===0?"Prêt remboursé":"Prêt en cours",
   late?"Consulte le financement avant de prévoir un nouvel emprunt.":"Le capital restant et la prochaine échéance sont distincts.",
   [["Banque",l.lenderName],["Capital restant",workspaceInspectorMoney(l.balance)],["Prochaine échéance",workspaceInspectorMoney(l.next?.total)],
    ["Capital de cette échéance",workspaceInspectorMoney(l.next?.principal)],["Intérêts de cette échéance",workspaceInspectorMoney(l.next?.interest)],
    ["Date de la prochaine échéance",Number.isFinite(l.due)?(typeof caseMoment==="function"?caseMoment(l.due):workspaceInspectorTime(l.due,t)):null],["Taux annuel",workspaceInspectorUnit(Number.isFinite(l.rate)?l.rate*100:null,"%",2)]],l.schedule?.length?go(view,part,"Voir l’échéancier","term-schedule"):go(view,part,"Ouvrir Financements"));
 }
 if(kind==="hq"){
  const b=u.propertyBill;
  if(!b)return base;
  return pack("Solde différé du siège",b.overdue?"Solde impayé":"Solde à payer",
   "Le jeu prélève le solde à l’échéance si la caisse suffit. Aucun découvert imposé.",
   [["Montant total",workspaceInspectorMoney(b.total)],["Frais inclus",workspaceInspectorMoney(b.fee)],
    ["Date du paiement",Number.isFinite(b.due)?(typeof caseMoment==="function"?caseMoment(b.due):workspaceInspectorTime(b.due,t)):null]],
   go("market","property","Voir le règlement immobilier"));
 }
 if(kind==="depot"){
  const sites=u.gasInfra?.sites??u.workshop?.gasInfra?.sites??[];
  for(const site of sites)for(const [key,mark] of [["depot","MWh PCI"],["oilDepot","barils"],["h2Depot","kg"]]){
   const d=site?.[key];if(workspaceInspectorID(d?.id)!==id)continue;
   const incoming=Array.isArray(d.incoming)?d.incoming.reduce((sum,x)=>sum+(Number.isFinite(x.amount)?x.amount:0),0):null;
   const free=[d.capacity,d.stock,incoming].every(Number.isFinite)?Math.max(0,d.capacity-d.stock-incoming):null;
   const expired=d.expired||(Number.isFinite(d.leaseEnd)&&d.leaseEnd<=t);
   const label=expired?"Bail échu":d.at>t?"En chantier":d.on?d.stock===0?"En service · vide":"En service":"À activer";
   return pack(d.name,label,expired?"Le stock reste sur place ; les mouvements attendent le renouvellement.":"Seul le stock effectivement livré alimente le site.",
    [["Secteur",site.label],["Stock livré",workspaceInspectorUnit(d.stock,mark)],["Capacité",workspaceInspectorUnit(d.capacity,mark)],
     ["Volume en route",workspaceInspectorUnit(incoming,mark)],["Place libre après livraisons",workspaceInspectorUnit(free,mark)],
     ["Débit total",workspaceInspectorUnit(d.telemetry?.outPerHour,mark+"/h",3)],["Fin du bail",workspaceInspectorTime(d.leaseEnd,t)]]);
  }
 }
 return base;
}
function workspaceInspectorPaint(focus=false){
 const host=workspaceInspectorHost();
 if(!host)return;
 host.hidden=!workspaceInspectorSelection;
 host.dataset.inspectorOpen=workspaceInspectorSelection?"true":"false";
 if(!workspaceInspectorSelection){host.innerHTML="";return;}
 const m=workspaceInspectorDetails(workspaceInspectorSnapshot,workspaceInspectorSelection),a=m.go;
 const meta=m.status?`<p class=vd-inspector-status>${e(m.status)}</p>`:"";
 const facts=m.facts.length?`<dl class=vd-inspector-facts>${m.facts.map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join("")}</dl>`:"<p class=meta>Pas de détail chiffré dans ce poste.</p>";
 const content=`<div class=vd-inspector-head><div><p class=label>INSPECTEUR · ${e(m.type)}</p><h2 id=vd-inspector-title tabindex="-1">${e(m.title)}</h2></div><button class="btn ghost vd-inspector-close" type=button data-a="workspace-inspector-close" aria-label="Replier l’inspecteur" title="Replier l’inspecteur">×</button></div>
 <div class=vd-inspector-body><h3>Diagnostic</h3>${meta}${m.detail?`<p>${e(m.detail)}</p>`:""}<h3>Impact chiffré</h3>${facts}<div class=vd-inspector-action-label>Action conseillée</div><button class="btn primary vd-inspector-action" type=button data-a="${e(a.action)}" data-v="${e(a.view)}" data-k="${e(a.part)}" data-kind="${e(a.kind)}" data-id="${e(a.id)}">${e(a.label)}</button></div>`;
 if(host.inspectorMarkup!==content){
  const actionFocused=host.contains?.(document.activeElement)?document.activeElement?.dataset?.a:null;
  host.innerHTML=content;host.inspectorMarkup=content;
  if(!focus&&["workspace-inspector-close",a.action].includes(actionFocused))host.querySelector?.(`[data-a="${actionFocused}"]`)?.focus({preventScroll:true});
 }
 if(focus)host.querySelector?.("#vd-inspector-title")?.focus({preventScroll:true});
}
function workspaceInspect(kind,id,focus=true){
 const k=workspaceInspectorKind(kind), key=workspaceInspectorID(id);
 if(!Object.hasOwn(workspaceInspectorKinds,k)||key==null)return false;
 workspaceInspectorSelection={kind:k,id:key};
 workspaceLastInspection=workspaceInspectorSelection;
 workspaceInspectorPaint(focus);
 return true;
}
function workspaceInspectorUpdate(snapshot){
 workspaceInspectorSnapshot=snapshot;
 workspaceInspectorPaint();
}
function workspaceCloseInspector(){
 if(!workspaceInspectorSelection)return false;
 workspaceInspectorSelection=null;
 const host=workspaceInspectorHost();if(host)host.inspectorMarkup=null;
 workspaceInspectorPaint();
 return true;
}

function workspaceReopenInspector(){
 return workspaceLastInspection?workspaceInspect(workspaceLastInspection.kind,workspaceLastInspection.id):false;
}
