// The workspace classifies existing routes. It never changes economic state or URL formats.
const workspacePoles=[
 {id:"network",label:"Réseau & Carte",tabs:[
  ["atlas","Atlas",[["map","europe","Europe"],["map","france","France"],["map","local","Mes secteurs"],["offshore","","Concessions maritimes"]]],
  ["flows","Flux & Postes",[["ops","","Conduite"],["connections","","Raccordements"],["arena","market","Interconnexions"]]],
  ["stocks","Stocks",[["fuels","depot","Dépôts et livraisons"],["upstream","","Amont pétrole et gaz"],["fuels","h2","Hydrogène"],["fuels","trace","Flux vers la caisse"],["fuels","materials","Acier & cuivre"]]]]},
 {id:"assets",label:"Parc & Minage",tabs:[
  ["production","Production",[["plant","","Parc, contrôles et stockage"]]],
  ["mining","Minage",[["mining","fleet","Lots en exploitation"],["mining","configure","Nouveau lot"],["mining","sites","Implantations"],["mining","wallet","Portefeuille miné"],["mining","networks","Pools & calcul"],["mining","chia","Farming Chia"],["mining","compute","Calcul GPU"]]],
  ["catalogue","Catalogue",[["mining","market","Matériel et constructeurs"]]]]},
 {id:"projects",label:"Projets & Contrats",tabs:[
  ["sites","Chantiers",[["projects","files","Dossiers énergétiques"],["projects","opportunities","Opportunités"],["projects","mining","Dossiers minage"],["projects","municipal","Collectivités"],["agenda","","Agenda et calendrier"]]],
  ["contracts","Contrats",[["tenders","","Appels d’offres"],["powerdesk","","Contrats et garanties"]]],
  ["hq","Siège",[["market","property","Foncier et locaux",true]]]]},
 {id:"finance",label:"Finance & Marchés",tabs:[
  ["cash","Comptes & administration",[["market","statement","Relevé et prévision"],["overview","","Tableau de bord"],["market","overview","Synthèse bancaire"],["market","property","Foncier et locaux"],["market","people","RH & TVA"]]],
  ["loans","Dettes & Crédits",[["market","rescue","Redressement et continuité"],["market","credit","Financements"],["market","collateral","Garanties crypto"],["market","providers","Établissements"],["market","inbox","Courriers"],["market","compliance","Conformité"],["advisory","","Conseil et audit"]]],
  ["markets","Marchés",[["fuels","spot","Énergie"],["rivals","","Bourse des sociétés"],["carbon","","Quotas CO₂"],["cryptomarket","","Crypto"],["xchmarket","","Marché XCH"],["arena","intelligence","Veille concurrentielle"],["arena","ppa","PPA industriels"],["arena","forwards","Couverture / Marché à terme"],["marketref","","Repères du marché"]]]]},
 {id:"system",label:"Système & Aide",tabs:[
  ["saves","Sauvegardes",[["archive","saves","Sauvegardes"],["operator","","Console opérateur"],["settings","","Réglages du jeu"]]],
  ["journal","Journaux",[["log","","Journal de campagne"],["archive","records","Archives"],["mining","history","Journal du minage"]]],
  ["guide","Guide",[["guide","","Tutoriel"],["wiki","","Wiki"],["sources","","Sources"]]]]}
];
const workspaceDefaults={map:"europe",arena:"market",mining:"fleet",market:"overview",projects:"files",fuels:"spot",archive:"records"};
const workspaceLegacyGroup={enterprise:"finance",network:"network",energy:"finance",assets:"assets",records:"system"};
let workspaceSidebarOpen=false,workspaceTarget=null,workspaceExactTarget=null,workspaceExactFocused=null,workspaceExactRestore=null;
// These are presentation-only focuses, not inspector routes or operation IDs.
const workspaceExactRoutes={
 archives:{view:"projects",part:"files",selector:()=>".energy-project-archive",missing:"Aucune archive énergétique disponible."},
 aids:{view:"projects",part:"municipal",selector:()=>"#vd-admin-collectivities .card",missing:"Le calendrier des aides n’est pas disponible."},
 "lot7-project":{view:"projects",part:"files",selector:id=>'[data-h2-project-id="'+id+'"],[data-nuclear-project="'+id+'"]',missing:id=>"Le dossier Lot 7 nº "+id+" n’est plus disponible."},
 "lot7-nuclear":{view:"plant",part:null,selector:id=>'[data-nuclear-asset-card="'+id+'"]',missing:id=>"L’ouvrage nucléaire nº "+id+" n’est plus disponible."},
 chia:{view:"mining",part:"chia",selector:id=>"#chia-farm-"+id,missing:id=>"La ferme Chia nº "+id+" n’est plus disponible."}
};
function workspaceGotoExact(kind,id=null){
 const route=Object.hasOwn(workspaceExactRoutes,kind)?workspaceExactRoutes[kind]:null;
 if(!route||!active||!snapshot?.game?.hq)return;
 if(typeof route.missing==="function"&&!/^[1-9]\d{0,14}$/.test(String(id??"")))return;
 const intent=workspaceExactTarget={...route,id};
 workspaceMoveExactTarget(route.view);
 if(workspaceExactTarget!==intent)return;
 workspaceGoto(route.view,route.part,null,null,{exact:true});
 if(workspaceExactTarget===intent)intent.trail=pcTrail;
 // A same-view route without a subpanel may already be rendered.
 workspaceMoveExactTarget(route.view);
}
function workspaceExactRouteMatches(t,view){
 return !!t&&!pcDirectory&&hubScreen==="game"&&tab===view&&view===t.view&&
    (!t.part||pcPart(view)===t.part)&&snapshot?.view===view;
}
function workspaceExactFocus(t,target,scroll=true){
 if(scroll&&target.matches("details")){
  target.open=true;
  if(target.dataset.liveDetails)liveDisclosures.add(target.dataset.liveDetails);
 }
 if(scroll)target.scrollIntoView({block:"nearest"});
 const heading=target.querySelector("summary,h2,h3,h4")??target;
 if(!heading.matches("summary"))heading.tabIndex=-1;
 heading.focus({preventScroll:true});
 workspaceExactFocused={...t,heading,trail:pcTrail};
}
function workspaceMoveExactTarget(view){
 const t=workspaceExactTarget,restore=workspaceExactRestore;
 workspaceExactRestore=null;
 if(t?.trail!==undefined&&t.trail!==pcTrail){workspaceExactTarget=null;return;}
 const pane=$("viewpanel");
 if(!pane?.firstElementChild)return;
 if(!t){
  // A same-route repaint may replace the focused element. Restore only if that
  // exact element was focused before repaint, was detached and focus fell to body.
  if(restore&&restore.trail===pcTrail&&workspaceExactRouteMatches(restore,view)&&
     !restore.heading.isConnected&&document.activeElement===document.body){
   const replacement=pane.querySelector(restore.selector(restore.id));
   if(replacement)workspaceExactFocus(restore,replacement,false);
  }
  return;
 }
 if(!workspaceExactRouteMatches(t,view))return;
 workspaceExactTarget=null;
 const target=pane.querySelector(t.selector(t.id));
 if(!target){toast(typeof t.missing==="function"?t.missing(t.id):t.missing);return;}
 workspaceExactFocus(t,target);
}
function workspaceRouteFor(view,part,directory=null){
 if(directory){
  const pole=workspacePoles.find(p=>p.id===workspaceLegacyGroup[directory]);
  if(pole)return {pole,section:pole.tabs[0],entry:null};
 }
 const key=(view==="mining"&&part==="room"?"fleet":part)||workspaceDefaults[view]||"";
 for(const pole of workspacePoles)for(const section of pole.tabs){
  const entry=section[2].find(r=>r[0]===view&&r[1]===key&&!r[3]);
  if(entry)return {pole,section,entry};
 }
 return {pole:workspacePoles[4],section:workspacePoles[4].tabs[2],entry:null};
}
function workspaceCurrent(view){
 return workspaceRouteFor(view,typeof pcPart==="function"?pcPart(view):null,typeof pcDirectory==="undefined"?null:pcDirectory);
}
const workspaceAssetKey=/^(?:[1-9]\d{0,14}|active|public|supply|bill)$/;
function workspaceGoto(view,part=null,kind=null,id=null,options={}){
 if(typeof views==="undefined"||!Object.hasOwn(views,view))return;
 if(!options.exact)workspaceExactTarget=workspaceExactFocused=null;
 const canInspect=kind&&kind!=="route"&&workspaceAssetKey.test(String(id??""));
 workspaceTarget=canInspect?{kind,id:String(id),view,inspection:options.inspection===true}:null;
 if(view!==tab&&!canInspect&&typeof window!=="undefined")window.scrollTo?.({top:0,behavior:"instant"});
 if(!canInspect&&typeof workspaceCloseInspector==="function")workspaceCloseInspector();
 if(canInspect&&typeof workspaceInspect==="function")workspaceInspect(kind,id);
 if(kind==="asset"&&Number(id)>0&&view==="plant"&&typeof opsAssetId!=="undefined"){opsAssetId=Number(id);opsAssetJump=!options.inspection;}
 if(view==="mining"&&part==="room"&&Number(id)>0&&typeof mineTab!=="undefined"){
  mineRoomId=mineSelected=Number(id);mineTab="room";mineJump=true;
  if(tab===view&&snapshot?.view===view&&hubScreen==="game"&&!pcDirectory)show(snapshot,true);else pcGo(view);
 }else if(part&&typeof pcParts!=="undefined"&&pcParts[view]?.some(r=>r[0]===part))pcGoPart(view,part);
 else if(kind==="asset"&&view==="plant"&&snapshot?.view===view&&tab===view&&!pcDirectory)show(snapshot,true);
 else pcGo(view);
 if(workspaceTarget&&tab===view&&snapshot?.view===view)workspaceMoveTarget(view);
 workspaceSidebarOpen=false;
 workspaceApplyPanels();
}
if(typeof window!=="undefined")window.addEventListener("popstate",()=>{workspaceExactTarget=workspaceExactFocused=workspaceExactRestore=null;},true);
function workspaceChoose(poleId,sectionId=null){
 const pole=workspacePoles.find(p=>p.id===poleId);
 const section=sectionId?pole?.tabs.find(s=>s[0]===sectionId):pole?.tabs[0];
 if(!section)return;
 const [v,part]=section[2][0];workspaceGoto(v,part);
}
function workspaceMoveTarget(view){
 const t=workspaceTarget;
 if(!t||t.view!==view)return;
 const btns=$("viewpanel")?.querySelectorAll?.("[data-a=workspace-inspect]")??[];
 const item=Array.from(btns).find(b=>b.dataset.k===t.kind&&String(b.dataset.id)===t.id)??(t.kind==="project"?$("dossier-file-"+t.id):null);
 if(item&&t.kind!=="lot"){
  const archive=item.closest('details[data-live-details="energy-project-archive"],details[data-live-details="project-cancelled-archive"]');
  if(archive){archive.open=true;if(typeof liveDisclosures!=="undefined")liveDisclosures.add(archive.dataset.liveDetails);}
  item.closest("article,section,tr")?.scrollIntoView?.({block:"nearest"});
 }
 if(t.inspection){
  const row=$("inspection-asset-"+t.id);
  if(row){
   const folded=row.closest("details");
   if(folded){folded.open=true;if(folded.dataset.liveDetails&&typeof liveDisclosures!=="undefined")liveDisclosures.add(folded.dataset.liveDetails);}
   row.scrollIntoView({block:"nearest"});
   const title=row.querySelector("h4");if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
  }else $("vd-inspector-title")?.focus({preventScroll:true});
 }
 workspaceTarget=null;
}
function workspaceSidebarMarkup(view,g){
 const {pole}=workspaceCurrent(view);
 const alerts=g.commandBar?.alerts?.parc??0;
 return '<div class="vd-work-side-heading">VOLT DOMINION <small>ESPACE DE PILOTAGE</small></div><button class="vd-side-back btn ghost" type=button data-a=pc-back aria-label="Poste précédent">← Retour</button><ul class=vd-work-poles data-volt-nav="workspace-poles">'+
 workspacePoles.map((p,i)=>'<li><button type=button data-a=workspace-pole data-k="'+p.id+'" '+(p===pole?'aria-current="page"':'')+'><span>'+p.label+'</span>'+
 (p.id==="assets"&&alerts>0?'<span class=vd-work-badge aria-label="'+alerts+' installations à vérifier">'+alerts+'</span>':'')+'</button></li>').join("")+
 '</ul><p class=vd-work-side-note>Mac ⌘1–5 · Windows Alt+1–5</p>';
}
function workspaceSegmentsMarkup(view){
 const {pole,section,entry}=workspaceCurrent(view);
 const tabs=pole.tabs.map(s=>'<button type=button data-a=workspace-section data-pole="'+pole.id+'" data-k="'+s[0]+'" aria-pressed="'+String(s===section)+'">'+s[1]+'</button>').join("");
 const subs=section[2].length>1?'<nav class=vd-work-subnav data-volt-nav="workspace-views" aria-label="Vues dans '+e(section[1])+'">'+section[2].map(r=>'<button type=button data-a=workspace-target data-v="'+r[0]+'" data-k="'+r[1]+'" '+(r===entry?'aria-current="page"':'')+'>'+e(r[2])+'</button>').join("")+'</nav>':"";
 return '<nav aria-label="Fil d’Ariane" class=vd-work-breadcrumb><button type=button data-a=workspace-target data-v=overview>Accueil</button><span aria-hidden=true>›</span><button type=button data-a=workspace-pole data-k="'+pole.id+'">'+pole.label+'</button><span aria-hidden=true>›</span><strong aria-current=location>'+section[1]+(entry&&entry[2]!==section[1]?' · '+e(entry[2]):'')+'</strong></nav><div class=vd-work-segments data-volt-nav="workspace-sections" role=group aria-label="Onglets · '+pole.label+'">'+tabs+'</div>'+subs;
}
function workspaceToolbarMarkup(g){
 const f=g.commandBar??{}, value=n=>Number.isFinite(n)?money(n):"—";
 const next=f.nextDue?.at<=g.t+7*288?f.nextDue:null,mark=typeof voltLoadedBuild==="function"?voltLoadedBuild():null;
 const edition=typeof voltEdition==="function"?voltEdition():"Campagne";
 const theme=document.documentElement?.dataset?.theme==="ubuntu"?"Ubuntu":"macOS";
 const metric=(label,n,k,v=false)=>'<button type=button class=vd-work-metric data-a=workspace-metric data-k="'+k+'"><span>'+label+'</span><strong>'+value(n)+'</strong>'+(v&&next?.at!=null?'<small>'+e(caseMoment(next.at))+'</small>':'')+'</button>';
 const count=g.agenda?.unread??0;
 return '<div class=vd-work-controls><button type=button class=volt-open-menu data-a=command-menu aria-haspopup="dialog" aria-label="Menu de campagne : navigation">Navigation'+
 (count?'<span class=volt-menu-count aria-hidden=true>'+count+'</span>':'')+'</button><button type=button class=vd-work-mobile data-a=workspace-sidebar aria-expanded="'+workspaceSidebarOpen+'" aria-controls="nav">Pôles</button><button type=button class=vd-work-home data-a=workspace-target data-v=overview aria-label="Tableau de bord">ϟ</button><strong aria-label="Horloge simulée">'+e(time(g.clock))+'</strong><div class=vd-work-speed role=group aria-label="Vitesse de campagne">'+[[0,"Pause"],[1,"×1"],[4,"×4"],[16,"×16"]].map(([k,n])=>'<button type=button data-a=speed data-k="'+k+'" aria-label="'+(k?"Vitesse "+k:"Mettre en pause")+'" aria-pressed="'+String(g.speed===k)+'">'+n+'</button>').join("")+'</div></div>'+
 '<div class=vd-work-metrics aria-label="Indicateurs financiers">'+metric("Caisse libre",f.cash??g.cash,"cash")+metric("Cash réservé",f.reserved,"reserved")+metric("Crédit mobilisable",f.credit,"credit")+metric("Échéances J+7",f.due7,"due",true)+'</div>'+
 '<div class=vd-work-tools><button type=button class=volt-operator-link data-a=operator-open '+(tab==="operator"?'aria-current="page"':"")+'>Opérateur</button><button type=button data-a=workspace-spotlight aria-label="Recherche rapide Spotlight">⌕ <span>Spotlight</span> <kbd>⌘K / Ctrl+K</kbd></button><button type=button data-a=workspace-inspector-toggle class=vd-work-inspector-toggle aria-controls="vd-work-inspector" aria-label="Afficher ou replier l’inspecteur">Inspecteur</button><button type=button data-a=help class=vd-work-version title="Informations de version">'+e(edition)+' · '+e(mark?.slice(0,8)??"—")+' · '+theme+'</button></div>';
}
function workspaceApplyPanels(){
 const main=$("main");
 if(main?.dataset)main.dataset.workspaceSidebar=workspaceSidebarOpen?"open":"closed";
 const toggle=$("vd-work-toolbar")?.querySelector?.("[data-a=workspace-sidebar]");
 toggle?.setAttribute?.("aria-expanded",String(workspaceSidebarOpen));
}
function workspaceUpdate(g,view){
 const focused=workspaceExactFocused;
 workspaceExactRestore=focused&&focused.trail===pcTrail&&workspaceExactRouteMatches(focused,view)&&
  focused.heading===document.activeElement?focused:null;
 if(focused&&!workspaceExactRouteMatches(focused,view))workspaceExactFocused=null;
 if(workspaceExactTarget&&(pcDirectory||hubScreen!=="game"||view!==workspaceExactTarget.view||
    (workspaceExactTarget.part&&pcPart(view)!==workspaceExactTarget.part)))workspaceExactTarget=null;
 const main=$("main"), bar=$("vd-work-toolbar"), nav=$("nav"), section=$("vd-work-sections"), tools=$("vd-work-saves");
 if(!main?.dataset||!bar||!nav)return;
 const playing=hubScreen==="game"&&!!g?.hq;
 main.dataset.workspace=playing?"on":"off";
 bar.hidden=!playing;
 if(!playing){if(typeof workspaceCloseInspector==="function")workspaceCloseInspector();return;}
 const patch=(el,markup)=>{
  if(!el||el.vdWorkspaceMarkup===markup)return;
  const old=el.contains(document.activeElement)?document.activeElement?.dataset:null;
  if(el===bar&&el.vdWorkspaceMarkup&&typeof gpuPatchDom==="function"&&typeof document.createElement==="function"){
   const t=document.createElement("template");t.innerHTML=markup;
   const current=[...el.children],fresh=[...t.content.children];
   if(current.length===fresh.length&&current.every((o,i)=>o.nodeName===fresh[i].nodeName))current.forEach((o,i)=>gpuPatchDom(o,fresh[i]));
   else el.innerHTML=markup;
  }else el.innerHTML=markup;
  el.vdWorkspaceMarkup=markup;
  if(old?.a)Array.from(el.querySelectorAll("button[data-a]")).find(b=>["a","v","pole","k"].every(key=>b.dataset[key]===old[key]))?.focus({preventScroll:true});
 };
 if(typeof uiVisibleShell==="function"&&uiVisibleShell()){bar.vdWorkspaceMarkup=null;if(section)section.vdWorkspaceMarkup=null;uiShellRefresh(g,view);}
 else {patch(bar,workspaceToolbarMarkup(g));patch(nav,workspaceSidebarMarkup(view,g));patch(section,workspaceSegmentsMarkup(view));}
 if(tools){
  const isSaves=view==="archive"&&pcPart(view)==="saves";
  tools.hidden=!isSaves;
  if(isSaves)patch(tools,workspaceSavesMarkup());
 }
 workspaceApplyPanels();
}
function workspaceSavesMarkup(){
 return '<section class=card><h2>Sauvegardes et réglages</h2><p>La campagne est enregistrée automatiquement. Le point manuel marque une date ; il ne crée pas un fichier à restaurer. Le téléchargement privé copie le dernier état enregistré ; il ne fait pas avancer la simulation. La restauration utilisateur n’est pas disponible.</p><div class=group>'+
 button("owner-export","Télécharger ma sauvegarde",'type="button"',"primary")+
 button("hub-save","Enregistrer un point de reprise",'type="button"',"primary")+
 button("hub-load","Relire la dernière sauvegarde",'type="button"',"ghost")+
 button("display-settings","Paramètres d’affichage",'type="button"',"ghost")+
 button("help","Informations de version et raccourcis",'type="button"',"ghost")+
 '<button class="btn ghost" type=button data-spotify-open aria-controls=vd-spotify>Spotify</button>'+
 button("hub-menu","Menu de campagne",'type="button"',"ghost")+'</div></section>';
}
function workspaceMetric(key){
 const candidate=snapshot?.game?.commandBar?.nextDue;
 const next=candidate?.at<=snapshot?.game?.t+7*288?candidate:null;
 if(key==="reserved"){workspaceGoto("projects","files");return;}
 if(key==="due"){
  if(next?.kind==="loan"&&next.id){workspaceGoto("market","credit","loan",next.id);return;}
  if(next?.kind==="hq"){workspaceGoto("market","property","hq","bill");return;}
  if(["asset","check"].includes(next?.kind)&&next.id){workspaceGoto("plant",null,"asset",next.id);return;}
 }
 workspaceGoto("market",key==="credit"?"credit":"statement");
}
function workspaceKeyboard(ev){
 if(!active||!snapshot?.game?.hq||ev.repeat||ev.isComposing||ev.defaultPrevented||ev.target?.closest?.("input,textarea,select,[contenteditable=true]"))return false;
 if(ev.key==="Escape"&&!$("modal")?.open){
  if(typeof workspaceCloseInspector==="function"&&workspaceCloseInspector()){ev.preventDefault();return true;}
  if(workspaceSidebarOpen){workspaceSidebarOpen=false;workspaceApplyPanels();ev.preventDefault();return true;}
 }
 const key=/^(?:Digit|Numpad)([1-5])$/.exec(ev.code??"")?.[1];
 if(!key||!(ev.metaKey||ev.altKey)||ev.ctrlKey||ev.shiftKey||$("modal")?.open)return false;
 ev.preventDefault();workspaceChoose(workspacePoles[Number(key)-1].id);return true;
}
