let acquisitionGridName=null,acquisitionGridJump=false,acquisitionConcessionJump=false;
function acquisitionGridOptions(g,sectors,name){
 const count=sectors.filter(s=>s.linked).length;
 if(!sectors.length||count>=2&&!name)return "";
 const options=count>=2?'<p>Seuil atteint : deux secteurs du groupe sont raccordés. Les autres conditions du dossier restent applicables.</p>':
  '<p>Pour ajouter un secteur, obtiens sa concession si nécessaire puis commande sa ligne. Câbler une installation dans le même secteur ou agrandir le siège ne compte pas.</p><div class=tiles>'+
  sectors.filter(s=>s.z>0&&!s.linked).sort((a,b)=>Number(!a.owned)-Number(!b.owned)||Number(!a.at)-Number(!b.at)||(a.directPrice??Infinity)-(b.directPrice??Infinity)||a.z-b.z).map(s=>{
   const working=s.at>g.t, attr=`data-z="${s.z}"`;
   let body=working?'<p><strong>Chantier en cours</strong> · '+e(remain(s.at,g.t))+' restantes avant la mise en service.</p>':
    s.owned?'<p><strong>Concession acquise.</strong> '+(Number.isFinite(s.directPrice)?"Ligne standard directe : "+money(s.directPrice)+".":"Prépare un tracé avec haute tension ou postes intermédiaires si nécessaire.")+'</p>'+
      (s.directPrice>g.cash?'<p>Trésorerie insuffisante pour le tracé direct.</p>':"")+
      (Array.isArray(s.geo)?button("line-open","Planifier la ligne · "+s.name,attr+(Number.isFinite(s.directPrice)?' data-voltage="standard"':""),"primary"):'<p>Coordonnées indisponibles pour ce secteur.</p>'):
    '<p><strong>Concession à obtenir.</strong> '+(s.bidAt>g.t?'Offre en cours · '+e(remain(s.bidAt,g.t))+' restantes.':
      s.holdAt>g.t?'Secteur occupé · '+e(remain(s.holdAt,g.t))+' avant réouverture.':
      s.otherBid?'Une autre offre de concession est déjà en cours.':
      Number.isFinite(s.fee)?'Mise minimale : '+money(s.fee)+'.':"Consulte les conditions sur l’Atlas.")+'</p>'+
     button("acquisition-concession","Voir la concession · "+s.name,attr,"ghost");
   return '<article class=tile><h3>'+e(s.name)+'</h3>'+body+'</article>';
  }).join("")+'</div>';
 return '<section id=acquisition-grid-options class=card tabindex="-1"><div class=label>OBJECTIF · GROUPE ÉTABLI</div><h2>Raccorder un deuxième secteur</h2><p><strong>'+count+' / 2 secteurs raccordés</strong>'+(name?' · Dossier : '+e(name):"")+'</p>'+options+'</section>';
}
function connectionsDesk(g,u){
 const sectors=u.sectors??[], assets=u.assets??[], now=g.t, funds=g.cash;
 const byZone=new Map(sectors.map(s=>[s.z,s]));
 const chip=(label,style="")=>`<span class="connection-state ${style}">${e(label)}</span>`;
 const visit=(label,key)=>button("view",label,`data-v="${key}"`,"ghost");

 const meters=(label,value)=>`<div class=connection-meter><span class=label>${label}</span><strong>${value}</strong></div>`;
 const sectorLines=sectors.map(s=>{
  const state=s.linked?chip("Raccordé","good"):s.at>now?chip("Chantier en cours","live"):s.owned?chip("Liaison à construire","warn"):chip("Hors concession");
  const action=s.linked?"Liaison disponible":s.at>now?e(remain(s.at,now))+" restantes":s.owned&&s.z>0?button("line-open","Planifier la ligne",`data-z="${s.z}" ${Array.isArray(s.geo)&&s.geo.every(Number.isFinite)?"":"disabled"}`,"ghost"):visit("Voir le secteur","map");
  return `<tr><th scope=row>${e(s.name)}</th><td>${state}</td><td>${Number.isFinite(s.mw)?unit(s.mw,"MW",1):"—"}</td><td>${action}</td></tr>`;
 }).join("");
 const assetLines=assets.map(a=>{
  const s=byZone.get(a.z), repaired=a.wireAt!=null&&a.wireAt>now;
  const state=a.readyAt>now?chip("Installation en chantier","live"):a.needsHighVoltage?chip("Haute tension requise","warn"):a.wired?(a.on?chip("En service","good"):chip("Raccordée · à démarrer","good")):repaired?chip("Câble en chantier","live"):!s?.linked?chip("Secteur non raccordé","warn"):chip("Câble à construire","warn");
  const action=a.readyAt>now?e(remain(a.readyAt,now))+" restantes":a.needsHighVoltage?(s?.upgradeAt>now?"Renforcement : "+e(remain(s.upgradeAt,now)):button("line-open","Planifier la haute tension",`data-z="${a.z}"`,"ghost")):repaired?e(remain(a.wireAt,now))+" restantes":a.wired?(!a.on?visit("Ouvrir les installations","plant"):"Liaison disponible"):!s?.linked?"Raccorder le secteur d’abord":a.needsWire&&Number.isFinite(a.wireCost)?button("line-wire-review","Voir le coût du câble",`data-id="${a.id}" data-cost="${a.wireCost}"`,"ghost"):"Aucune commande disponible";
  const cable=(u.lineOrders??[]).find(q=>["cable","turnkey"].includes(q.family)&&q.status==="completed"&&q.assetId===a.id);
 const receipt=cable?button("line-receipt-status",cable.family==="turnkey"?"Voir le reçu du forfait":"Voir le reçu du câble",`data-id="${e(cable.id)}"`,"ghost"):"";
 const q=a.turnkey;
  const turnkey=q?`<div class=connection-turnkey>${button("connection-auto-review","Examiner le devis clé en main",`data-id="${a.id}" ${funds<q.total?"disabled":""}`,"ghost")}
   <small>Option : déléguer le raccordement au prestataire. ${money(q.total)} au total · surcoût ${money(q.total-q.manual)}${q.at>now?" · "+e(remain(q.at,now)):""}.</small></div>`:"";
  return `<tr><th scope=row>${e(a.name)}</th><td>${e(a.place??s?.name??"—")}</td><td>${state}</td><td>${action}${receipt}${turnkey}${button("workspace-inspect","Inspecter l’installation",`type="button" data-k="asset" data-id="${a.id}" aria-label="Inspecter ${e(a.name)}"`,"ghost")}</td></tr>`;
 }).join("");
 const scada=typeof scadaSectorPanel==="function"&&uiVisibleShell();
 const reserved=u.storageLines??[];
 const storage=reserved.length?reserved.map(l=>row(e(l.place??byZone.get(l.z)?.name??"Secteur"),lineNetLabel(l))).join(""):"<p>Aucune réservation de stockage enregistrée sur une liaison.</p>";
 const balances=(u.sectorTransport??[]).filter(q=>q.z===0||q.capacityPowerMW>0);
 const detail=balances.length?'<ul>'+balances.map(q=>'<li>'+e(q.place)+': '+unit(q.deficitPowerMW,"MW",6)+' non servis · '+unit(q.curtailedPowerMW,"MW",6)+' écrêtés</li>').join("")+'</ul>':"";
 const table=(heads,body,caption)=>`<div class=connection-scroll tabindex="0" role="region" aria-label="${caption}"><table class=connection-table><thead><tr>${heads.map(h=>`<th scope=col>${h}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>`;
 return `<section class="connection-hero">
  <div><div class=label>INFRASTRUCTURES · CADASTRE DU RÉSEAU</div><h2>Raccordements</h2><p>Commande les liaisons entre secteurs, puis raccorde chaque installation au réseau de son secteur. Les travaux commencent après validation de ta part. Le clé en main est une option sur devis : rien n’est lancé automatiquement.</p></div>
  <div class=group>${visit("Ouvrir l’Atlas","map")}${visit("Gérer les installations","plant")}</div>
 </section>
 <div class=connection-kpis>${meters("Secteurs raccordés",sectors.filter(s=>s.linked).length+"/"+sectors.filter(s=>s.owned||s.linked).length)}${meters("Installations raccordées",assets.filter(a=>a.wired).length+"/"+assets.length)}${meters("Trésorerie disponible",money(funds))}</div>
 ${acquisitionGridOptions(g,sectors,acquisitionGridName)}
 ${scada?scadaSectorPanel(g,u):""}
 ${(u.heatNetworks??[]).length?'<section class=card><h2>Réseaux de chaleur du groupe</h2><p>Interconnexions thermiques locales, distinctes du réseau électrique du siège.</p><div class=tiles>'+u.heatNetworks.map(q=>{
  const w=q.infrastructure;
  return '<article class=tile><h3>'+e(q.name)+'</h3><p>Suède · '+unit(q.distance,"km",1)+' · '+(w.phase==="online"?"En service":w.due?"Travaux en cours · "+e(remain(w.due,g.t)):"Prochaine étape : "+e(w.next?.title))+'</p>'+
  button("atlas-heat-open","Ouvrir le dossier chaleur",`data-k="${e(q.key)}"`,"primary")+'</article>';
 }).join("")+'</div></section>':""}
 ${lineDossierPanel(g,u)}
 ${lineReceiptPanel(g)}
 ${linePlanner(g,u)}
 <div class="layout connection-layout"><div class=stack>
 ${card("Liaisons entre secteurs",sectors.length?table(["Secteur","État","Puissance affichée","Action ou échéance"],sectorLines,"Liaisons entre secteurs"):"<p>Aucun secteur à afficher.</p>")}
 ${card("Câbles des installations",assets.length?table(["Installation","Secteur","État","Action ou échéance"],assetLines,"Câbles des installations"):"<p>Aucune installation enregistrée. Les chantiers apparaissent ici dès leur lancement.</p>")}
 </div><section class=stack>
 ${scada?card("Réservations de stockage",storage):card("Flux nets et bilan sectoriel",row("Charge",unit(u.charging??0,"MW",2))+row("Décharge",unit(u.discharging??0,"MW",2))+storage+detail)}
 ${card("Ordre des opérations",`<ol class=connection-steps><li>Obtenir une concession et construire sa liaison au réseau.</li><li>Attendre la fin du chantier de l’installation, puis poser son câble.</li><li>Une fois le raccordement achevé, mettre l’installation en service depuis Installations.</li></ol><p class=meta>Les câbles relient une installation à son secteur. Les liaisons directes entre deux installations ne sont pas disponibles.</p>`)}
 </section></div>`;
}

const plantExplanations={
 build:["Chantier en cours","L’installation ne peut pas produire avant la livraison."],
 inspection:["Contrôle en cours","La production est suspendue jusqu’à la fin du contrôle."],
 "inspection-restart":["À redémarrer après contrôle","Le contrôle est clos. Consulte les reprises prêtes dans le planning."],
 repair:["Entretien en cours","L’ouvrage est temporairement indisponible."],
 "no-sector":["Secteur non raccordé","Construis d’abord la liaison du secteur."],
 "high-line":["Haute tension requise","Planifie ou renforce d’abord la liaison du secteur en haute tension."],
 "line-limit":["Puissance limitée par la ligne","La liaison n’a plus assez de capacité pour injecter toute la puissance disponible."],
 "no-wire":["Câble à construire","Une installation livrée ne produit pas tant que son câble n’a pas été posé."],
 wire:["Liaison et essais","La mise en route viendra après le raccordement et les essais."],
 "fuel-link":["Arrivée de combustible non reliée","Mets un dépôt de la bonne filière en service dans ce secteur, puis relie-le à la centrale."],
 "fuel-works":["Travaux sur l’arrivée de combustible","La centrale ne peut pas brûler de combustible avant la fin des essais."],
 "fuel-depot":["Dépôt de combustible indisponible","Vérifie la mise en service et le bail du dépôt. Si tu l’as remplacé, commande un nouveau raccordement."],
 "fuel-empty":["Dépôt de combustible vide","Passe une commande de combustible dans Énergie et attends la livraison."],
 worn:["Arrêt technique","L’usure a atteint 100 %. Fais réviser l’ouvrage."],
 off:["Arrêté","Le raccordement ne déclenche pas le démarrage."],
 incident:["Incident d’exploitation","L’installation est indisponible jusqu’à l’intervention de l’astreinte."],
 storage:["Stockage","Une batterie ne produit pas d’électricité : elle restitue de l’énergie déjà stockée."],
 "wind-cutout":["Coupure de sécurité","Le vent atteint le seuil de coupure de ce modèle."],
 "wind-restart":["Redémarrage météo en attente","Après une coupure de vent fort, la reprise attend que le vent repasse sous le seuil de redémarrage."],
 "no-wind":["Vent insuffisant","Le vent est sous le seuil de démarrage du modèle."],
 "low-wind":["Production limitée par le vent","La puissance dépend de la vitesse du vent : le nominal n’est pas la production du moment."],
 "no-light":["Pas de lumière exploitable","L’irradiance du relevé ne permet pas de produire."],
 "light-limited":["Production limitée par l’ensoleillement","L’irradiance et la température des panneaux font varier la puissance."],
 "no-water":["Pas de débit exploitable","Aucun débit utile le temps du relevé."],
 "flow-limited":["Production limitée par le débit","La centrale au fil de l’eau suit le débit simulé, pas sa puissance nominale."],
 dispatched:["En production","La centrale couvre une partie du besoin restant."],
 "cheaper-import":["Disponible, non appelée","L’import moins cher a couvert le besoin avant l’appel de cette centrale."],
 reserve:["Disponible en réserve","Le réseau n’a pas besoin de cette centrale à cet instant."],
 generating:["En production","Le réseau mesure la puissance affichée à cet instant."]
};
function thermalFeedPanel(x,g){
 const a=x.feed;if(!a||x.readyAt>g.t)return "";
 const stock=a.stock!=null?row("Stock du dépôt #"+a.depotID,unit(a.stock,a.unit,2)+" / "+unit(a.capacity,a.unit,2)):"";
 const funds=g.cash>=a.fee;
 const connect=a.canConnect&&!x.on?button("gasPlantFeed",funds?"Relier au dépôt · "+money(a.fee):"Solde insuffisant · "+money(a.fee),`data-id="${x.id}" ${funds?"":"disabled"}`,"ghost"):"";
 const visit=a.required&&["fuel-link","fuel-works","fuel-depot","fuel-empty"].includes(x.diagnosis?.key)?"":button("pc-part",a.required?"Voir les dépôts et livraisons":"Passer à la chaîne locale",'data-v="fuels" data-k="depot"',"ghost");
 const detail=!a.required
   ?"<p class=meta>Cette installation historique conserve son approvisionnement d’origine. Arrête-la si tu veux la relier à un dépôt local.</p>"
   :a.at>g.t?"<p class=meta>Fin des essais : "+e(remain(a.at,g.t))+".</p>"
   :!a.depotAvailable?"<p class=meta>Aucun dépôt opérationnel de cette filière dans le secteur.</p>":a.canConnect&&x.on?"<p class=meta>Arrête la centrale pour commander le raccordement au dépôt.</p>":"";
 return '<section class=plant-fuel-panel><div class=label>ARRIVÉE DE COMBUSTIBLE</div>'+stock+detail+'<div class=group>'+connect+visit+'</div></section>';
}
function plantDiagnosticNext(x,g,d){
 const key=d.key;
 const link=(view,label,part)=>part?button("pc-part",label,`data-v="${view}" data-k="${part}"`,"ghost"):button("view",label,`data-v="${view}"`,"ghost");
 if(["fuel-link","fuel-depot","fuel-empty","fuel-works"].includes(key))return link("fuels","Ouvrir les dépôts et livraisons","depot");
 if(["no-sector","no-wire","line-limit","high-line","wire"].includes(key))return link("connections","Ouvrir les raccordements");
 if(key==="build")return link("projects","Ouvrir les dossiers énergétiques","files");
 if(key==="cheaper-import"||key==="reserve")return '<p class=meta>Aucune réparation nécessaire. La conduite appelle cette centrale lorsqu’elle en a besoin selon les coûts du relevé.</p>';
 if(["no-light","no-wind","no-water","wind-cutout","wind-restart"].includes(key))return '<p class=meta>Pas d’intervention requise sur l’installation : la production suivra les conditions du site.</p>';
 return "";
}
function plantReadout(x,g){
 const inspect=button("workspace-inspect","Inspecter l’installation",`type="button" data-k="asset" data-id="${x.id}" aria-label="Inspecter ${e(x.name)}"`,"ghost");
 const d=x.diagnosis;if(!d)return inspect;
 const [name,explanation]=plantExplanations[d.key]??plantExplanations.reserve;
 const tone=["incident","inspection","repair","worn","wind-cutout"].includes(d.key)?"alert":x.output>0?"good":"wait";
 const facts=(d.readings??[]).map(([k,v,u])=>'<small>'+e(k)+' <strong>'+unit(v,u,1)+'</strong></small>').join("");
 return '<section class="plant-readout '+tone+'"><div class=label>ÉTAT DE PRODUCTION</div><b>'+e(d.key==="incident"?d.eventTitle??name:name)+'</b>'+
 '<p>'+e(explanation)+'</p>'+(d.until>g.t?'<p class=meta>Temps restant : '+e(remain(d.until,g.t))+(g.speed===0&&!g.shift?' · Horloge en pause':'')+'.</p>':'')+
 (x.k==="battery"?'':'<div class=plant-output><strong>'+unit(x.output,"MW",2)+'</strong><span>sur '+unit(x.cap,"MW",1)+' nominaux</span></div>')+
 (facts?'<div class=plant-readings>'+facts+'</div>':'')+plantDiagnosticNext(x,g,d)+inspect+'</section>';
}
function inspectionDesk(g,ins,mode="plant"){
 if(!ins)return "";
 const {upcoming,active,restart,autoRestart=false}=ins;
 const ordinaryReady=restart.filter(x=>x.routine).length;
 const soon=upcoming.filter(x=>x.warning);
 const counts=[["Préavis sous 24 h",soon.length],["Arrêts en cours",active.length],["À redémarrer",restart.length]];
 if(mode==="ops"){
  if(!soon.length&&!active.length&&!restart.length)return "";
  return '<section class="card inspection-deck"><div class=label>EXPLOITATION / VEILLE RÉGLEMENTAIRE</div><h3>Contrôles du parc</h3>'+
   '<div class=inspection-counts>'+counts.map(([label,n])=>'<div><strong>'+n+'</strong> '+label+'</div>').join("")+'</div>'+
   '<p class=meta>Consulte les contrôles et les ouvrages qui attendent une reprise.</p>'+
   button("view","Ouvrir le planning et les reprises",'data-v="plant"',"primary")+'</section>';
 }
 const title=x=>e(x.name)+" #"+x.id+" · "+e(x.place), stamp=t=>e(caseMoment(t));
 const row=(item,state,details,actions="")=>'<article class="inspection-line '+state+'" id="inspection-asset-'+item.id+'"><div><h4>'+title(item)+'</h4>'+details+'</div>'+actions+'</article>';
 const statusRows=restart.map(x=>row(x,"inspection-ready",
   '<p>'+e(x.kind==="sanction"?"Suspension levée":x.kind==="lifted"?"Contrôle levé":"Contrôle clos")+' à '+stamp(x.at)+'. '+e(x.blocker??(x.routine?"Prêt à reprendre.":"Validation individuelle requise."))+'</p>',
   x.canStart?button("inspectionRestart","Redémarrer manuellement",'data-id="'+x.id+'"',"primary"):'<span class=chip>Reprise bloquée</span>')).join("")+
  active.map(x=>row(x,"inspection-held",'<p>'+e(x.authority)+' · '+e(x.reason)+'. Fin prévue '+stamp(x.until)+' ('+e(remain(x.until,g.t))+').'+(x.fee!=null?' '+money(x.fee)+' déjà facturés.':'')+'</p>')).join("");
 const agenda=(rows)=>rows.map(x=>row(x,x.warning?"inspection-soon":"inspection-future",
  '<p>'+e(x.authority)+' · '+stamp(x.at)+' ('+e(remain(x.at,g.t))+') · arrêt '+unit(x.hours,"h",0)+' · '+money(x.fee)+' à l’ouverture.</p>',
  x.warning?'<span class=chip>Préavis</span>':"")).join("");
 const later=upcoming.filter(x=>!x.warning);
 const laterKey="inspection-later";
 const open=typeof liveDisclosures!=="undefined"&&liveDisclosures.has(laterKey);
 return '<section class=inspection-deck id=inspection-desk><div class=label>EXPLOITATION / VEILLE RÉGLEMENTAIRE</div><h3>Contrôles et remises en service</h3>'+
  '<div class=inspection-counts>'+counts.map(([label,n])=>'<div><strong>'+n+'</strong> '+label+'</div>').join("")+'</div>'+
  '<p class=meta>Contrôles ordinaires étalés pour éviter les arrêts simultanés. Les dates peuvent évoluer si un ouvrage devient indisponible ou subit une suspension.</p>'+
  '<div class="group inspection-actions">'+
  (ordinaryReady?button("inspectionRestartReady",ordinaryReady===1?"Redémarrer l’installation prête":"Redémarrer les "+ordinaryReady+" installations prêtes","","primary"):"")+
  button("inspectionAuto",autoRestart?"Désactiver la reprise automatique":"Activer la reprise automatique",'data-k="'+(autoRestart?"off":"on")+'"',"ghost")+'</div>'+
  '<p class=meta>Reprise automatique '+(autoRestart?"activée":"désactivée")+' pour les prochains contrôles ordinaires, si l’installation était en service et peut repartir. Le nucléaire, les suspensions et les blocages restent à traiter individuellement.</p>'+
  statusRows+agenda(soon)+(later.length?'<details data-live-details="'+laterKey+'"'+(open?' open':'')+'><summary>Autres visites prévues · '+later.length+'</summary>'+agenda(later)+'</details>':"")+
  (!upcoming.length&&!active.length&&!restart.length?'<p class=meta>Aucun contrôle ni redémarrage en attente.</p>':"")+'</section>';
}
function plantEventCard(g,p){
 if(!p)return "";
 return card("Astreinte du parc",'<section class=plant-event><strong>'+e(p.title)+'</strong><p>'+e(p.name)+' · '+e(p.place)+'</p>'+row("Remise à disposition estimée",remain(p.until,g.t))+
 button("view","Ouvrir les installations",'data-v="plant"',"ghost")+'</section>',"INCIDENT D’EXPLOITATION");
}
const storageLabels={inherit:"Suivre le parc",stop:"Arrêt",charge:"Charger",discharge:"Décharger",auto:"Auto",emergency:"Secours réseau"};
function storageSafetyMarkup(g,u,all){
 const flow=u.storageFlow, finance=g.commandBar, alerts=[];
 if(Number.isFinite(g.cash)&&g.cash<0)alerts.push("Caisse négative.");
 if(finance?.due7>0&&finance.due7>Math.max(0,finance.cash)+Math.max(0,finance.credit))alerts.push("Échéances J+7 supérieures à la caisse et au crédit mobilisable.");
 if(u.capacity>0&&u.charge/u.capacity<.2)alerts.push("Réserve totale sous 20 %.");
 if(all.some(b=>b.wear>=75))alerts.push("Batterie à surveiller : au moins 75 % d’usure.");
 if(flow?.curtailedMW>.001)alerts.push("Production écrêtée : "+liveValue(flow.curtailedMW,"MW")+".");
 const routing=flow?'<div class=storage-common><div><h4>Où va la décharge ?</h4>'+
  row("Pour couvrir la demande",liveValue(flow.networkMW,"MW"))+row("Vers le surplus disponible",liveValue(flow.surplusMW,"MW"))+
  row("Export spot de tout le groupe",liveValue(flow.groupSaleMW,"MW")+" · "+liveValue(flow.spotPrice,"€/MWh"))+
  '<p class=meta>Le surplus peut aussi alimenter d’autres usages. L’export du groupe n’est pas un revenu attribué à la batterie seule.</p></div></div>':"";
 return routing+(alerts.length?'<ul aria-label="Alertes stockage et trésorerie">'+alerts.map(label=>'<li class=warn>'+e(label)+'</li>').join("")+'</ul>':"");
}
function lineNetLabel(l){
 const direction=!Number.isFinite(l.netMW)?"":Math.abs(l.netMW)<1e-9?" · aucun échange":l.netMW>0?" · vers le siège":" · depuis le siège";
 return unit(l.mw,"MW",3)+" / "+unit(l.capacity,"MW",3)+direction;
}
const dispatchProfileNames={automatic:"Automatique · coûts variables",local:"Préséance locale · stockage et CCGT",reserves:"Préserver les stocks et la réserve"};
const dispatchStageNames={h2:"Reconversion H₂",fixed:"Couverture fixe",storage:"Stockage",ccgt:"Cycle combiné · 58 %",gas:"Turbine simple · 41 %",oil:"Fioul de secours",spot:"Import spot"};
function dispatchPolicyDesk(d){
 if(!d)return "";
 const stages=d.stages.map(x=>e(dispatchStageNames[x.key]??x.key)+" ("+liveValue(x.mobilizedMW,"MW")+")").join(" → ");
 return `<section class=storage-desk id=vd-dispatch-policy aria-labelledby=vd-dispatch-title>
 <header><div class=label>PILOTAGE / PRODUCTION &amp; STOCKAGE</div><h3 id=vd-dispatch-title>Préséance et effacement</h3>
 <p>La production de base alimente d’abord le réseau. Au-delà du plafond, le minage local, la recharge et les PPA effaçables passent en veille. Les importations nécessaires à la desserte publique restent autorisées.</p></header>
 ${row("Profil actif",e(dispatchProfileNames[d.profile]))}${row("Plafond d’import spot",d.spotCeil===null?"Désactivé":liveValue(d.spotCeil,"€/MWh"))}
 ${row("Coût de l’import spot (prix + 12 €/MWh)",liveValue(d.importPrice,"€/MWh"))}
 ${row("Protection des charges",d.paused?"Effacement actif":"Pas d’effacement au titre du prix")}
 ${row("Import spot mobilisé pour la desserte publique",liveValue(d.publicSpotMW,"MW"))}
 <p class=meta>Ordre de mobilisation après la production de base : ${stages}. En mode automatique, le stockage peut aussi intervenir en appui local avant la mobilisation thermique.</p>
 <div class="group">${button("dispatch-edit","Régler la préséance et le plafond","","primary")}${button("spot-calibration","Simuler et calibrer le plafond","","ghost")}</div></section>`;
}
function dispatchPolicyDialog(d){
 if(!d)return;
 const choices=Object.entries(dispatchProfileNames).map(([k,name])=>`<option value="${k}"${k===d.profile?" selected":""}>${e(name)}</option>`).join("");
 modal(`<div class=label>CONDUITE / CONSIGNES</div><h2>Préséance et effacement</h2>
 <form id=dispatch-policy-form>
 <label>Profil <select name=profile required>${choices}</select></label>
 <label>Plafond d’import spot (€/MWh)<input type=number min=0 max=3000 step=1 name=spotCeil inputmode=numeric value="${d.spotCeil??""}" placeholder="Vide : désactivé"></label>
 <p class=meta>Préséance locale : couverture fixe, stockage, cycle combiné, turbine simple, spot puis fioul de secours. Préserver les stocks : couverture fixe, spot, thermique puis stockage en secours. Automatique : coûts variables comparés pour les moyens de production et les imports.</p>
 <p class=meta>Le plafond se compare au coût d’import, prix spot + 12 €/MWh. Il efface les usages non prioritaires, mais ne coupe jamais un import nécessaire au public. Vide : aucune limite. Sans frais.</p>
 <div class=group><button class="btn primary" type=submit>Enregistrer la consigne</button>${button("close","Annuler",'type="button"',"ghost")}</div>
 </form>`);
}
function storageDesk(g,u){
 const all=u.batteries??[], live=all.filter(x=>x.available), own=all.filter(x=>x.mode!=="inherit").length;
 const running=u.charging>.001||u.discharging>.001, current=u.storageLines??[];
 const pct=u.capacity>0?Math.round(100*u.charge/u.capacity):null;
 const why=!all.length?"Aucune batterie dans le parc. Tu peux en commander une depuis le catalogue.":
  !live.length?"Aucune batterie prête à transférer de l’énergie. Regarde l’état de chacune ci-dessous.":
  running?"Les mesures ci-dessous montrent les entrées et les sorties séparément.":
  live.every(x=>x.effective==="stop")?"Toutes les batteries disponibles sont à l’arrêt.":
  "Une consigne est active, mais aucun transfert n’est possible à cet instant. Les fiches ci-dessous expliquent pourquoi.";
 const lines=current.length?current.map(l=>row(e(l.place??"Secteur"),lineNetLabel(l))).join(""):'<p class=meta>Aucun relevé de liaison intersectorielle à cet instant.</p>';
 return `<section class=storage-desk><header><div class=label>RÉSEAU / STOCKAGE</div><h3>Stockage du réseau</h3><p>${e(why)}</p></header>
 <div class=storage-desk-readout><div><small>Énergie stockée</small><strong>${pct===null?"Aucune batterie livrée":liveValue(u.charge,"MWh")+" / "+liveValue(u.capacity,"MWh")}</strong>${pct===null?"":`<meter min="0" max="${u.capacity}" value="${Math.min(u.capacity,u.charge)}" aria-label="Réserve du parc"></meter><small>${pct} % de la capacité livrée</small>`}</div>
 <div><small>Charge · vers les batteries</small><strong>${liveValue(u.charging,"MW")}</strong><small>Puissance reçue</small></div>
 <div><small>Décharge · vers le réseau</small><strong>${liveValue(u.discharging,"MW")}</strong><small>Puissance restituée</small></div></div>
 ${storageSafetyMarkup(g,u,all)}
 ${all.length?`<div class=storage-common><div><h4>Consigne commune</h4><p class=meta>${all.length-own} sur ${all.length} la suivent. Elle ne remplace pas les consignes individuelles.</p></div>
 <div class=group aria-label="Consigne commune">${[["auto","Activer Auto"],["stop","Arrêter le groupe"],["charge","Charger le groupe"],["discharge","Décharger le groupe"],["emergency","Armer le secours réseau"]].map(([k,n])=>button("storageMode",n,'data-k="'+k+'" aria-pressed="'+(u.storageMode===k)+'"',u.storageMode===k?"primary":"ghost")).join("")}</div></div>`:""}
 <details class=storage-lines data-live-details="storage-lines"${liveDisclosures.has("storage-lines")?" open":""}><summary>Flux nets des liaisons · ${current.length}</summary>${lines}
 ${button("view","Voir les raccordements",'data-v="connections"',"ghost")}</details>
 ${all.length?`<div class=live-battery-grid>${liveBatteryCards(g,u)}</div>`:""}
 <p class=meta>Les MW mesurent le débit à cet instant, les MWh la réserve. Le rendement dépend du modèle. ${u.storageArbitrage?"Réserve de 20 % protégée ; seul le secours réseau explicite peut la franchir, sans vendre. Charge plafonnée à 90 %. En Auto, achat au plus à 20 €/MWh ; vente si le prix couvre la recharge de référence (20 €/MWh), les pertes et 10 €/MWh d’usure estimée.":"Les consignes enregistrées restent inchangées jusqu’à l’activation d’Auto ou du secours réseau. Auto protège 20 % de réserve et limite la charge à 90 %."}</p></section>`;
}
async function connectionWireReview(id,expectedCost){
 if(!Number.isSafeInteger(id)||id<1||!Number.isSafeInteger(expectedCost)||expectedCost<=0||lineDesign.busy)return;
 if(linePending()){workspaceGoto("connections");toast("Vérifie d’abord le reçu réseau en attente.");return;}
 const from=tab;lineDesign.busy=true;
 try{
  const x=await api("/api/play",{op:"cableIssue",view:"connections",id,expectedCost}),q=x.order;
  if(tab!==from)return;
  if(q?.status!=="issued"||q.family!=="cable"||q.assetId!==id){toast(q?.message??x.error??"Le devis du câble est indisponible.");return;}
  const insufficient=snapshot?.game?.cash<q.cost;
  modal('<div class=label>RACCORDEMENT · CÂBLE D’INSTALLATION</div><h2>'+e(q.model)+' · nº '+q.assetId+'</h2>'+row("Secteur",e(q.supply))+
   row("Coût du câble",money(q.cost))+row("Essais avant mise en service",unit(q.hours,"h simulées",0))+row("Référence du devis",e(q.id))+
   '<p>Aucun débit avant confirmation. Le démarrage reste manuel après les essais.</p>'+
   (insufficient?'<p class=line-oob>Trésorerie insuffisante.</p>':'')+'<div class=group>'+
   button("line-wire-confirm","Confirmer et payer · "+money(q.cost),'data-quote="'+e(q.id)+'" '+(insufficient?"disabled":""),"primary")+button("close","Annuler","","ghost")+'</div>');
 }catch{toast("Le devis n’a pas été reçu. Aucun débit.");}
 finally{lineDesign.busy=false;}
}
async function connectionAutoReview(id,g,u){
 const a=u?.assets?.find(a=>a.id===id),q=a?.turnkey;
 if(!q||lineDesign.busy||!Number.isSafeInteger(id)||!Number.isSafeInteger(q.total))return;
 if(linePending()){workspaceGoto("connections");toast("Vérifie d’abord le reçu réseau en attente.");return;}
 const from=tab;lineDesign.busy=true;
 try{
  const x=await api("/api/play",{op:"turnkeyIssue",view:"connections",id,expectedCost:q.total}),r=x.order;
  if(tab!==from)return;
  if(r?.status!=="issued"||r.family!=="turnkey"||r.assetId!==id){toast(r?.message??"Le devis clé en main est indisponible.");return;}
  const insufficient=(snapshot?.game?.cash??g.cash)<r.cost;
  modal('<div class=label>RACCORDEMENT · DEVIS CLÉ EN MAIN</div><h2>'+e(r.model)+' · nº '+r.assetId+'</h2>'+row("Secteur",e(r.supply))+
   row("Si tu commandes les travaux toi-même",money(r.manual))+row("Forfait clé en main",money(r.cost))+row("Surcoût pour déléguer",money(r.cost-r.manual))+
   row("Fin prévisionnelle des essais",e(caseMoment(r.at)))+row("Référence du devis",e(r.id))+
   '<p>Aucun débit avant confirmation. La date peut avancer avec l’horloge du jeu avant ta commande. Tu démarres l’installation toi-même après les essais.</p>'+
   (insufficient?'<p class=line-oob>Trésorerie insuffisante.</p>':'')+'<div class=group>'+
   button("line-wire-confirm","Confirmer et payer · "+money(r.cost),'data-quote="'+e(r.id)+'" '+(insufficient?"disabled":""),"primary")+button("close","Annuler","","ghost")+'</div>');
 }catch{toast("Le devis clé en main n’a pas été reçu. Aucun débit.");}
 finally{lineDesign.busy=false;}
}

// Live operations: chart values and the closing point come from the campaign server.
let opsAssetId=null,opsAssetJump=false;
const batteryDraft=new Map(), liveDisclosures=new Set();
function liveValue(value,units){return Number.isFinite(value)?unit(value,units,2):"—";}
function liveTime(t){t+=96;return "J"+(Math.floor(t/288)+1)+" · "+String(Math.floor(t%288/12)).padStart(2,"0")+":"+String((t%12)*5).padStart(2,"0");}
function liveChart(label,units,history,instant,t,tone="cyan"){
 const points=history.filter(([h])=>h<t).slice(-23).concat([[t,instant]]).filter(([,v])=>Number.isFinite(v));
 const vals=points.map(([,v])=>v),low=Math.min(0,...vals),high=Math.max(0,...vals),range=high-low||1;
 const first=points[0]?.[0]??t, d=Math.max(12,t-first), px=x=>12+276*(x-first)/d, py=v=>76-63*(v-low)/range;
 const ds=points.map(([x,y],i)=>[i&&x-points[i-1][0]<=12?"L":"M",px(x).toFixed(2),py(y).toFixed(2)].join(" ")).join(" ");
 const zero=py(0).toFixed(2);
 return `<div class="live-chart ${tone}"><span>${e(label)}</span><strong>${liveValue(instant,units)}</strong>
 ${points.length?`<svg viewBox="0 0 300 88" role="img" aria-label="${e(label)} · ${e(liveValue(instant,units))}">
 <path class=live-axis d="M12 13H288 M12 44H288 M12 76H288 M12 ${zero}H288"/><path class=live-trace d="${ds}"/>
 ${points.map(([x,y])=>`<circle cx="${px(x).toFixed(2)}" cy="${py(y).toFixed(2)}" r="${x===t?4:2}"><title>${e(liveTime(x)+" : "+liveValue(y,units))}</title></circle>`).join("")}</svg>
 <small>${points.length>1?e(liveTime(first))+" → ":""}${e(liveTime(t))}${points.length===1?" · Premier point":""}</small>`:"<small>Non attribué à cette installation.</small>"}</div>`;
}
function plantLiveDesk(g,u){
 if(!u.liveAssets)return "";
 const selected=u.plants.find(a=>a.id===opsAssetId);
 const grid=u.liveGrid??{}, prev=u.liveHistory??[], h=(index)=>prev.map(x=>[x.t,selected?x.assets?.[selected.id]?.[index]:x.grid?.[index]]);
 const present=selected?u.liveAssets[selected.id]??{}:null;
 const battery=selected?.k==="battery";
 const title=selected?"Installation #"+selected.id+" · "+selected.z:"Interconnexion du groupe";
 let graphs="";
 if(!selected){
  graphs=liveChart("Imports au comptant","MW",h(0),grid.spotMW,g.t)+liveChart("Prix d’achat au comptant","€/MWh",h(1),grid.spotPrice,g.t,"amber")+liveChart("Coût marginal du gaz","€/MWh",h(2),grid.gasMarginal,g.t,"mint");
 }else{
  graphs=liveChart(battery?"Puissance restituée":"Production injectée","MW",h(0),present.mw,g.t)+
  liveChart("Coût d’exploitation estimé","€/h",h(2),present.costHour,g.t,"amber")+
  (battery?liveChart("Import pour la recharge","MW",h(3),present.importMW,g.t,"mint"):
  liveChart("Coût marginal","€/MWh",h(1),present.marginal,g.t,"mint"));
 }
 return `<section class=live-desk id="live-asset-desk"><header><div><p class=label>TÉLÉMÉTRIE DU PARC</p><h3>${e(title)}</h3><span class=live-clock>${e(time(g.clock))} · ${g.speed||g.shift?"EN DIRECT":"HORLOGE EN PAUSE"}</span></div>
 <label for=live-asset>Afficher<select id=live-asset><option value=0>Réseau · vue d’ensemble</option>${u.plants.map(x=>`<option value="${x.id}"${x===selected?" selected":""}>${e(x.name+" #"+x.id+" · "+x.z)}</option>`).join("")}</select></label></header>
 <div class=live-charts>${graphs}</div><p class=meta>${selected?
 "Le coût affiché couvre l’entretien et, selon l’installation, le combustible, le CO₂ ou l’achat d’électricité. Les imports pour les clients restent au compte du réseau.":
 (grid.spotOn?"Marché ouvert":"Échanges désactivés")+" · "+liveValue(grid.coveredMW,"MW")+" sous couverture. Le prix d’achat affiché est celui du modèle au comptant."}
 Historique des 24 derniers relevés horaires de la partie, plus la mesure courante.</p></section>`;
}
function batteryFlowLabel(b,x,g,lines){
 if(x.readyAt>g.t)return "En construction";
 if(!x.linked)return "Secteur non raccordé";
 if(!x.wired)return x.wireAt>g.t?"Essais de raccordement":"Raccordement à commander";
 if(x.inspection?.until>g.t)return "Sous contrôle";
 if(x.repairUntil>g.t)return "En maintenance";
 if(x.wear>=100)return "À réparer";
 if(!x.on)return "Démarrage requis";
 if(b.charging>.001)return "En charge";
 if(b.discharging>.001)return "En décharge";
 if(b.effective==="stop")return "Transfert arrêté";
 if(b.reason)return b.reason;
 if(b.intent==="charge"&&b.stored>=b.capacity-.001)return "Réserve pleine";
 if(b.intent==="discharge"&&b.stored<=.001)return "Réserve vide";
 const line=lines?.find(l=>l.z===b.z);
 if(line&&line.mw>=line.capacity-.001)return "Liaison saturée";
 if(b.intent==="charge")return "Attente de courant disponible";
 if(b.intent==="discharge")return "Attente de demande ou d’export possible";
 return "Aucun flux";
}
function liveBatteryCards(g,u){
 return (u.batteries??[]).map(b=>{
  const x=u.plants.find(a=>a.id===b.id);if(!x)return "";
  const draft=batteryDraft.get(b.id)??{source:b.source,policy:b.policy};
  const sources=(u.chargeSources??[]).filter(a=>a.z===b.z||a.z==null);
  const distant=b.source&&!sources.some(a=>a.id===b.source);
  const held= b.capacity>0?liveValue(b.stored,"MWh")+" / "+liveValue(b.capacity,"MWh"):"En construction";
  const fill=b.capacity>0?100*b.stored/b.capacity:0, reserve=(u.liveHistory??[]).map(x=>[x.t,x.storage?.[b.id]]);
  const source=b.sources.length?b.sources.map(r=>row(e(r.label),liveValue(r.mw,"MW"))).join(""):"<p class=meta>Aucune source n’alimente cette batterie à cet instant.</p>";
  const differ=draft.source!==b.source||draft.policy!==b.policy, state=batteryFlowLabel(b,x,g,u.storageLines);
  const indicator=b.charging>.001||b.discharging>.001?" is-flowing":"";
  const modeInfo=b.mode==="inherit"?"Commune : "+(storageLabels[b.effective]??"Arrêt"):"Individuelle : "+storageLabels[b.mode];
  return `<article class=live-battery data-battery-id="${b.id}"><header><div><div class=label>${b.isLongDuration?"STOCKAGE LONGUE DURÉE":"BATTERIE"} #${b.id}</div><h4>${e(b.name?b.name+" · "+x.z:x.z)}</h4></div><span class="chip storage-state${indicator}">${e(state)}</span></header>
  <div class=live-battery-stock><strong>${held}</strong>${b.capacity>0?`<b>${f(fill,0)} %</b><meter min=0 max="${b.capacity}" value="${b.stored}" aria-label="Énergie en réserve"></meter>`:""}</div>
  <div class=live-battery-flow>${row("Charge reçue",liveValue(b.charging,"MW"))}${row("Décharge restituée",liveValue(b.discharging,"MW"))}${row("Puissance nominale",liveValue(b.nominalMW??b.maxMW,"MW"))}</div>
  <div class=storage-mode><h5>Consigne ${e(modeInfo.toLowerCase())}</h5><div class=group aria-label="Batterie ${b.id} : consigne individuelle">${["inherit","auto","stop","charge","discharge","emergency"].map(k=>button("batteryMode",storageLabels[k],`data-id="${b.id}" data-k="${k}" aria-pressed="${b.mode===k}"`,b.mode===k?"primary":"ghost")).join("")}</div>
  ${b.isLongDuration?`<h5>Plafond charge et décharge · ${liveValue(b.maxMW,"MW")}</h5><div class=group aria-label="Plafond charge et décharge">${["25","50","75","100"].map(k=>button("batteryPower",k+" %",`data-id="${b.id}" data-k="${k}" aria-pressed="${b.powerPct===k}"`,b.powerPct===k?"primary":"ghost")).join("")}</div><p class=meta>Rendement aller-retour : ${liveValue(100*b.rte,"%",0)}. Les pertes et la réserve réduisent l’énergie livrable.</p>`:""}
  ${b.minimumSale>0?'<p class=meta>Seuil de vente : '+liveValue(b.minimumSale,"€/MWh")+' · rendement aller-retour : '+liveValue(100*b.rte,"%",0)+'</p>':""}
  ${!b.available?"<p class=meta>Une consigne mémorisée ne raccorde ni ne démarre la batterie.</p>":""}</div>
  ${x.retire&&x.readyAt<=g.t&&!(x.repairUntil>g.t)&&!(x.wireAt>g.t)&&!x.inspection?
    button("plant-disposal","Céder cette batterie",`data-id="${b.id}"`,"primary"):""}
  ${button("workspace-inspect","Inspecter la batterie",`type="button" data-k="asset" data-id="${b.id}" aria-label="Inspecter la batterie nº ${b.id}"`,"ghost")}<h5>Qui recharge maintenant ?</h5>${source}
  <details data-live-details="battery-${b.id}"${liveDisclosures.has("battery-"+b.id)?" open":""}><summary>Priorité de recharge et historique</summary>
  <div class=live-battery-config><label>Installation prioritaire du secteur<select data-battery-draft="source"><option value=0>Pas de préférence</option>${distant?'<option '+(draft.source===b.source?'selected ':'')+'disabled value="'+b.source+'">Ancienne source hors secteur</option>':""}${sources.map(a=>`<option value="${a.id}"${draft.source===a.id?" selected":""}>${e(a.label)}</option>`).join("")}</select></label>
  ${distant?'<p class=meta>L’ancienne source est conservée mais ne peut plus être affectée directement à cette batterie. Le surplus du réseau reste utilisable dans la limite de la liaison.</p>':""}
  <label>Si le surplus local ne suffit pas<select data-battery-draft="policy"><option value=market${draft.policy==="market"?" selected":""}>Autoriser l’import au comptant</option><option value=surplus${draft.policy==="surplus"?" selected":""}>Ne pas acheter au réseau</option></select></label>
  ${button("battery-priority","Enregistrer la priorité",`data-id="${b.id}" ${differ?"":"disabled"}`,"primary")}</div>
  <p class=meta>La demande du réseau passe en premier. Les autres moyens de production de base peuvent compléter le surplus. La priorité ne démarre ni la charge ni une centrale thermique.</p>
  ${liveChart("Historique de la réserve","MWh",reserve,b.capacity>0?b.stored:null,g.t,"mint")}</details></article>`;
 }).join("");
}
