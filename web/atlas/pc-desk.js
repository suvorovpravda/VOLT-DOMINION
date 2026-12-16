// Recognised in-game routes only. The address history contains no campaign data.
const pcShortcuts=[
 ["F1","KeyK","Aide","help"],["F2","KeyH","Accueil entreprise","overview"],["F3","KeyM","Atlas","map"],["F4","KeyO","Conduite","ops"],["F5","KeyI","Installations","plant"],["F6","KeyD","Dossiers de projet","projects"],["F7","KeyN","Minage","mining"],["F8","KeyE","Arène","arena"],["F9","KeyA","Actions","rivals"],["F10","KeyB","Banque","market"],["F11","KeyP","Plein écran","fullscreen"],["F12","KeyR","Repères réels","marketref"]
];
const pcGroups=[
 ["enterprise","Entreprise",["overview","market","advisory"]],
 ["network","Réseau",["map","offshore","ops","plant","connections","projects"]],
 ["energy","Marchés énergie",["fuels","arena","powerdesk","carbon","marketref"]],
 ["assets","Actifs",["mining","cryptomarket","xchmarket","rivals"]],
 ["records","Suivi & aide",["tenders","log","archive","wiki","guide","agenda","operator","settings"]]
];
const pcDepartments={
 enterprise:{signal:"01 / DIRECTION GÉNÉRALE",title:"Piloter l’entreprise",intro:"Pars du tableau de bord, puis ouvre la banque ou le cabinet de conseil selon la décision à prendre.",lead:"overview",cards:{
  overview:["Tableau de bord","Trésorerie, résultat, production et raccourcis vers les dossiers à suivre."],
  market:["Banque","Comptes, dette, lignes de crédit et courriers de ton établissement."],
  advisory:["Conseil","Compare le coût d’un audit à la décision qu’il doit éclairer."]}},
 network:{signal:"02 / EXPLOITATION DU RÉSEAU",title:"Construire et conduire",intro:"De la concession au dernier raccordement : repère le site, prépare le chantier et mets-le en service.",lead:"map",cards:{
  map:["Atlas européen","Repère les concessions, tes installations et les sociétés concurrentes."],
  ops:["Poste de conduite","Surveille la demande, l’interconnexion et les incidents actifs."],
  plant:["Installations","Suis ton parc, commande une maintenance ou dépose un nouveau projet."],
  connections:["Raccordements","Dessine un tracé, compare les tensions et vérifie la capacité des lignes."],
  projects:["Dossiers de projet","Suis le financement, le permis municipal et les travaux."]}},
 energy:{signal:"03 / MARCHÉS EUROPÉENS",title:"Négocier l’énergie",intro:"Distingue les prix de zone, les stocks physiques et les contrats avant d’engager une position.",lead:"fuels",cards:{
  fuels:["Bourse de l’énergie","Cotations de campagne, combustibles, dépôts et livraisons."],
  arena:["Arène européenne","Compare les zones de prix, les interconnexions et les opérateurs."],
  powerdesk:["Contrats et garanties","Évalue une couverture d’achat ou un engagement de fourniture."],
  carbon:["Quotas de CO₂","Consulte les émissions, tes quotas disponibles et les échéances."],
  marketref:["Repères économiques","Compare les archives et les références extérieures avec les cours de la partie."]}},
 assets:{signal:"04 / FERMES & CAPITAUX",title:"Développer les actifs",intro:"Sépare l’exploitation du matériel, la vente des cryptos et les prises de participation. Chacune a ses coûts et ses risques.",lead:"mining",cards:{
  mining:["Atelier de minage","Choisis un hangar, chiffre un lot et suis tes machines en exploitation."],
  cryptomarket:["Bourse crypto","Choisis un opérateur, compare les frais et prépare les ordres."],
  rivals:["Actions et entreprises","Suis les cours, achète des titres ou prépare une opération de rachat."]}},
 records:{signal:"05 / REGISTRES & FORMATION",title:"Suivre les dossiers",intro:"Retrouve une décision, consulte un marché public ou révise une mécanique à ton rythme.",lead:"log",cards:{
  tenders:["Appels d’offres","Examine les marchés publics disponibles et les obligations de livraison."],
  settings:["Réglages du jeu","Apparence, lisibilité, navigation et rappels."],
  operator:["Console opérateur","Vérifie la connexion, les rappels et les sauvegardes."],
  agenda:["Agenda","Suis les échéances de tes dossiers, les retards et les rappels."],
  log:["Journaux","Retrouve les commandes, incidents et événements financiers de ton exploitation."],
  archive:["Archives","Ouvre les relevés historiques et les archives de campagne."],
  wiki:["Wiki interne","Recherche les règles de réseau, de marché et de financement."],
  guide:["Tutoriel","Reprends le guide au module que tu veux travailler."]}}
};
const pcDirectoryShortcuts={
 enterprise:[["market","credit","Financements"]],
 network:[["map","local","Mes secteurs"],["projects","municipal","Collectivités"]],
 energy:[["fuels","depot","Dépôts et livraisons"],["arena","intelligence","Veille concurrentielle"]],
 assets:[["mining","configure","Nouveau lot"],["mining","sites","Implantations"]],
 records:[]
};
function pcDepartmentArt(key){
 const geometry={
 enterprise:'<path d="M29 197H292M79 197V88l42-22v131m22 0V46l57-26v177m19 0V104l49 24v69" /><path opacity=".55" d="M92 104v82m13-91v91m54-124v117m14-123v124m14-132v131m47-51v55m15-48v47" />',
 network:'<path d="m18 138 63-61 83 53 87-81 46 109M81 77v106m83-53v59m87-140v132M18 138l63 45 83 6 87-8 46-23" /><circle cx="81" cy="77" r="8" /><circle cx="164" cy="130" r="8" /><circle cx="251" cy="49" r="8" /><path opacity=".5" d="M15 191h288M12 151h292" />',
 energy:'<path opacity=".4" d="M21 37v155h285M21 150h285M21 111h285M21 72h285" /><path d="m25 155 38-42 34 21 37-59 39 18 36-50 36 28 52-48" /><path opacity=".66" d="M53 180v-26m38 26v-15m38 15v-40m38 40v-57m38 57v-43m38 43v-75m38 75V79" />',
 assets:'<path d="M106 44h110l45 72-45 72H106l-45-72zM129 75h65l25 41-25 41h-65l-26-41zM146 98h29l12 18-12 18h-29l-12-18z" /><path opacity=".6" d="M61 116H19m243 0h39M106 44 83 12m134 32 23-32M105 189l-16 30m127-30 14 30" />',
 records:'<path d="M81 56h155v144H81zM102 34h153v145m-132-165h152v147" /><path d="M105 86h100m-100 27h100m-100 27h100m-100 27h53" /><path opacity=".48" d="M61 49v168h193M43 65v149" />'
 };
 return `<svg class=pc-directory-drawing viewBox="0 0 320 228" aria-hidden=true fill=none stroke=currentColor stroke-width="2.4" stroke-linejoin=round stroke-linecap=round>${geometry[key]??""}</svg>`;
}
function pcDirectoryMarkup(g){
 const key=pcDirectory,data=pcDepartments[key];if(!data)return "";
 const label=pcGroups.find(([k])=>k===key)[1],clock=g.safety?"Arrêt de sécurité":g.shift?"Veille active":g.speed?"En marche ×"+g.speed:"En pause";
 const cards=Object.entries(data.cards).map(([view,[title,body]],i)=>`<button class=pc-directory-card type=button data-a=view data-v="${view}"><span class=pc-directory-card-top><span class=pc-directory-icon>${icon(view)}</span><span class=pc-directory-number>${String(i+1).padStart(2,"0")}</span></span><span class=pc-directory-card-title>${e(title)}</span><span class=pc-directory-card-body>${e(body)}</span><span class=pc-directory-card-action>Ouvrir <span aria-hidden=true>↗</span></span></button>`).join("");
 const quick=pcDirectoryShortcuts[key].map(([v,k,text])=>button("pc-part",e(text),`type="button" data-v="${v}" data-k="${k}"`,"ghost")).join("");
 return `<section class="pc-directory pc-directory--${key}" aria-labelledby=pc-directory-title><header class=pc-directory-hero><div><p class=pc-directory-eyebrow>${e(label)}<span></span>${e(data.signal)}</p><h1 id=pc-directory-title tabindex="-1">${e(data.title)}</h1><p class=pc-directory-intro>${e(data.intro)}</p><div class=pc-directory-hero-actions>${button("view","Ouvrir "+e(data.cards[data.lead][0]),`type="button" data-v="${data.lead}"`,"primary")}</div></div>${pcDepartmentArt(key)}</header>
 <div id=pc-directory-alert></div><div class=pc-directory-bearing><div><p class=pc-directory-eyebrow>Orienter ta session</p><h2>Choisis un poste</h2></div><div class=pc-directory-clock><span>HORLOGE</span><strong id=pc-directory-clock>${e(clock)}</strong></div></div>
 <div class=pc-directory-cards>${cards}</div>${quick?`<section class=pc-directory-quick><h2>Accès directs</h2><div class=group>${quick}</div></section>`:""}</section>`;
}
function pcShowDirectory(out,g){
 const key=pcDirectory;
 if(!out||!key)return;
 if(out.dataset.department!==key||!out.querySelector("#pc-directory-title")){
  out.innerHTML=pcDirectoryMarkup(g);out.dataset.department=key;
 }
 const clock=out.querySelector("#pc-directory-clock");
 if(clock)clock.textContent=g.safety?"Arrêt de sécurité":g.shift?"Veille active":g.speed?"En marche ×"+g.speed:"En pause";
 const risk=out.querySelector("#pc-directory-alert"), alert=g.safety??g.clockNotice;
 if(risk){
  const switchTo=Object.hasOwn(views,alert?.tab??"")?alert.tab:"ops";
  const entry=alert?`<div class=pc-directory-alert><p><b>${e(alert.heading)}</b> <span>${e(alert.detail)}</span></p>${button("open-safety","Voir l’alerte",`type="button" data-v="${switchTo}"`,"ghost")}</div>`:"";
  if(risk.voltMarkup!==entry){risk.innerHTML=entry;risk.voltMarkup=entry;}
 }
 if(pcDirectoryFocus){pcDirectoryFocus=false;out.querySelector("#pc-directory-title")?.focus({preventScroll:true});}
}
const pcParts={
 rivals:[["stocks","Cotations"],["group","Marché du groupe"]],
 archive:[["records","Archives"],["saves","Sauvegardes"]],
 map:[["europe","Europe"],["france","France"],["local","Mes secteurs"]],
 fuels:[["spot","Cotations"],["depot","Dépôts & livraisons"],["h2","Hydrogène"],["trace","Flux vers la caisse"],["materials","Acier & cuivre"]],
 arena:[["market","Interconnexions & prix"],["intelligence","Veille concurrentielle"],["ppa","PPA industriels"],["forwards","Couverture / Marché à terme"]],
 mining:[["fleet","Exploitation"],["configure","Nouveau lot"],["sites","Implantations"],["market","Marché du matériel"],["wallet","Portefeuille"],["networks","Pools & calcul"],["chia","Farming Chia"],["compute","Calcul GPU"],["history","Journal"]],
 market:[["overview","Synthèse"],["statement","Relevé du compte"],["credit","Financements"],["rescue","Redressement"],["collateral","Garanties crypto"],["property","Foncier et locaux"],["inbox","Messagerie"],["compliance","Conformité"],["providers","Autres banques"],["people","RH & TVA"]],
 projects:[["files","Dossiers énergétiques"],["opportunities","Opportunités"],["mining","Projets de minage"],["municipal","Collectivités"]]
};
const pcAnchors={rivals:{group:"#vd-group-market",stocks:".mkt-desk"},mining:{sites:".wm-market",chia:"#chia-farming-main"},market:{collateral:"#crypto-collateral",rescue:"#vd-rescue-panel"},fuels:{spot:".mkt-energy .layout > .stack > .card",depot:"#physical-fuels",h2:"#gas-electrolysers"},projects:{files:"#energy-project-files",opportunities:"#project-opportunities",mining:"#mining-project-files",municipal:"#vd-admin-collectivities"}};
const pcAuxParts={rivals:"stocks",fuels:"spot",projects:"files",archive:"records"};
let pcMiningGuide=null;
let pcRoute=null,pcTrail=0,pcAlertFocus=null,pcOpenGroup=null,pcSectionJump=null,pcRoutingView=null,pcDirectory=null,pcDirectoryFocus=false;
const pcRouteKey=(view,part="")=>"poste-"+view+(part?"/"+part:"");
const pcGroupFor=view=>pcGroups.find(a=>a[2].includes(view))??pcGroups[4];
function pcReadLocation(){
 const extended=typeof uiRegistryDeepLink==="function"?uiRegistryDeepLink(location.hash):undefined;
 if(extended!==undefined)return extended;
 const hash=location.hash.slice(1);
 if(hash.startsWith("service-")){
  const key=hash.slice(8),group=pcGroups.find(x=>x[0]===key);
  return group?{view:group[2][0],part:null,directory:key}:null;
 }
 const room=hash.match(/^poste-mining\/room\/([1-9]\d{0,14})$/);
 if(room)return {view:"mining",part:"room",lot:Number(room[1])};
 if(!hash.startsWith("poste-"))return null;
 const [view,part,...extra]=hash.slice(6).split("/");
 return Object.hasOwn(views,view)&&!extra.length?{view,part:pcParts[view]?.some(([k])=>k===part)?part:null}:null;
}
function pcViewAtLocation(){return pcReadLocation()?.view??null;}
function pcPart(view){
 const actual={map:typeof mapscope==="undefined"?null:mapscope,arena:typeof vdArenaMode==="undefined"?null:vdArenaMode,mining:typeof mineTab==="undefined"?null:mineTab,market:typeof vdBankTab==="undefined"?null:vdBankTab,...pcAuxParts}[view];
 if(view==="mining"&&actual==="room")return "room";
 return pcParts[view]?.find(([k])=>k===actual)?.[0]??pcParts[view]?.[0]?.[0]??null;
}
function pcApplyPart(view,part){
 if(!pcParts[view]?.some(([k])=>k===part))return false;
 if(view==="map")mapscope=part;
 else if(view==="arena")vdArenaMode=part;
 else if(view==="mining")mineTab=part;
 else if(view==="market")bankPortalSelect(part);
 else if(Object.hasOwn(pcAuxParts,view))pcAuxParts[view]=part;
 return true;
}
function pcRestoreSection(entry){
 if(typeof uiPreferredRoute!=="undefined")uiPreferredRoute=entry?.uiModule??null;
 pcDirectory=entry?.directory??null;
 if(pcDirectory||!entry?.view||!pcParts[entry.view])return;
 if(entry.view==="mining"&&entry.part==="room"){mineRoomId=entry.lot;mineSelected=entry.lot;mineTab="room";if(typeof workspaceInspect==="function")workspaceInspect("lot",entry.lot,false);return;}
 pcApplyPart(entry.view,entry.part??pcParts[entry.view][0][0]);
 if(entry.part&&pcAnchors[entry.view]?.[entry.part])pcSectionJump={view:entry.view,part:entry.part};
}
function pcEntry(game){
 const full=new URL(location.href);
 if(full.searchParams.has("volt-actualiser")){
  full.searchParams.delete("volt-actualiser");
  history.replaceState(history.state,"",full.pathname+full.search+full.hash);
 }
 const entry=game?.hq?pcReadLocation():null;
 pcRestoreSection(entry);
 return entry?.view??null;
}
function pcRouteSync(view){
 if(pcRoutingView!==view){pcRoutingView=view;pcOpenGroup=pcGroupFor(view)[0];}
 if(typeof history==="undefined"||typeof location==="undefined")return;
 const part=pcPart(view),suffix=part&&part!==pcParts[view][0][0]?part:"";
 const addon=typeof uiPreferredRoute!=="undefined"&&uiPreferredRoute?uiRegistry.module(uiPreferredRoute):null;
 const key=pcDirectory?"service-"+pcDirectory:addon?.legacy.view===view&&(addon.legacy.part??null)===(part??null)?addon.route.path:pcRouteKey(view,view==="mining"&&part==="room"&&typeof mineRoomId!=="undefined"&&mineRoomId?"room/"+mineRoomId:suffix);
 if(pcRoute===key)return;
 if(typeof voltInvalidateDialogRoute==="function")voltInvalidateDialogRoute();
 const hash="#"+key,state={volt:1,view,part,directory:pcDirectory,idx:pcTrail};
 if(location.hash===hash){const saved=history.state;if(saved?.volt)pcTrail=saved.idx??0;else history.replaceState(state,"",hash);}
 else if(pcRoute===null)history.replaceState(state,"",hash);
 else {pcTrail++;history.pushState({...state,idx:pcTrail},"",hash);}
 pcRoute=key;
}
const pcPostNames={
 overview:"Tableau de bord",map:"Atlas et secteurs",ops:"Conduite du réseau",plant:"Parc et installations",connections:"Lignes et raccordements",projects:"Dossiers de construction",
 market:"Banque et crédits",fuels:"Bourse de l’énergie",arena:"Arène européenne",powerdesk:"Contrats et garanties",rivals:"Bourse des sociétés",cryptomarket:"Plateformes crypto",carbon:"Quotas CO₂",marketref:"Repères du marché",
 advisory:"Conseil et audit",tenders:"Appels d’offres",log:"Journaux de campagne",archive:"Archives techniques",wiki:"Wiki interne",guide:"Tutoriel",mining:"Atelier de minage"
};
const pcPostName=v=>pcPostNames[v]??views[v]??"Accueil";
let pcNavCollapsed=true;
function pcNavCompact(){return (typeof document!=="undefined"&&document.documentElement?.dataset?.menuPlacement==="top")||(typeof window!=="undefined"&&window.matchMedia?.("(max-width:1169px)")?.matches===true);}
function pcNavigateMarkup(view){
 const owning=pcGroups.find(([key])=>key===pcDirectory)??pcGroupFor(view);
 const part=pcPart(view),current=pcDirectory?"Vue d’ensemble":pcPostName(view), local=pcDirectory?null:pcParts[view];
 const section=part==="room"?"Salle du lot "+(typeof mineRoomId==="undefined"?"":mineRoomId??""):local?.find(([k])=>k===part)?.[1];
 const bank=view==="market"&&typeof snapshot!=="undefined"&&snapshot?.view==="market"?snapshot.ui:null;
 const unread=k=>!bank?"":k==="inbox"&&bank.bankEvent?"Nouveau message":k==="compliance"&&(bank.bankAudit||bank.integrity?.player?.some(x=>["control","audit"].includes(x.status)))?"Dossier en attente":"";
 const sections=local?.length?`<ul class=pc-nav-tree-sections aria-label="Sections · ${e(current)}">${local.map(([k,l])=>`<li><button type=button data-a=pc-part data-v="${view}" data-k="${k}" ${k===part?'aria-current="location"':""}><span>${e(l)}</span>${unread(k)?`<i class=pc-nav-badge role=img aria-label="${e(unread(k))}" title="${e(unread(k))}"></i>`:""}</button></li>`).join("")}</ul>`:"";
 const groups=pcGroups.map(([key,label,posts])=>{
  const here=key===owning[0];
  const links=here?posts.map(v=>`<li><button type=button data-a=view data-v="${v}" ${!pcDirectory&&v===view?'aria-current="page"':""}>${icon(v)}<span>${e(pcPostName(v))}</span></button>${!pcDirectory&&v===view?sections:""}</li>`).join(""):"";
  return `<li class=pc-nav-tree-group><button class=pc-nav-group type=button data-a=pc-group data-k="${key}"${here?' data-active-group aria-current="'+(pcDirectory?"page":"true")+'"':""}><span>${e(label)}</span><span aria-hidden=true>${here?"⌄":"›"}</span></button>${links?`<ul id=pc-nav-pages class=pc-nav-tree-posts aria-label="Écrans · ${e(label)}">${links}</ul>`:""}</li>`;
 }).join("");
 const path=`<ol class=pc-route aria-label="Fil de navigation"><li>${pcDirectory?`<strong>${e(owning[1])}</strong>`:button("pc-group",e(owning[1]),`type="button" data-k="${owning[0]}"`,"ghost")}</li><li>${section?button("pc-part",e(current),`type="button" data-v="${view}" data-k="${local?.[0]?.[0]??""}"`,"ghost"):`<strong aria-current=location>${e(current)}</strong>`}</li>${section?`<li><strong aria-current=location>${e(section)}</strong></li>`:""}</ol>`;
 return `<div class=pc-nav-shell data-collapsed="${pcNavCollapsed}"><div class=pc-nav-actions>
  <button type=button class=pc-nav-back data-a=pc-back title="Revenir au poste précédent" aria-label="Poste précédent"><span aria-hidden=true>←</span> Retour</button>
  <button type=button class=pc-nav-search data-os=launcher aria-label="Rechercher" title="Rechercher un poste" aria-expanded=false aria-controls=os-launch><span aria-hidden=true>⌕</span> Chercher</button>
 </div>${path}<button type=button class=pc-nav-toggle data-pc-nav-toggle aria-controls=pc-nav-tree aria-expanded="${!pcNavCollapsed}" aria-label="Menu du jeu : rubriques et sections">Menu <span aria-hidden=true>⌄</span></button>
 <ul class=pc-nav-tree id=pc-nav-tree aria-label="Rubriques et écrans">${groups}</ul></div>`;
}
if(typeof document!=="undefined")document.addEventListener("click",ev=>{
 const b=ev.target.closest?.("[data-pc-nav-toggle]"), shell=b?.closest(".pc-nav-shell");
 if(!shell)return;
 pcNavCollapsed=!pcNavCollapsed;shell.dataset.collapsed=String(pcNavCollapsed);b.setAttribute("aria-expanded",String(!pcNavCollapsed));
});
function pcSelectGroup(key){
 if(!active||!snapshot?.game?.hq||!Object.hasOwn(pcDepartments,key))return;
 if($("modal").open)$("modal").close();
 pcOpenGroup=key;pcDirectory=key;pcDirectoryFocus=true;pcSectionJump=null;pcAlertFocus=null;
 hubScreen="game";
 show(snapshot,true);
 window.scrollTo?.({top:0,behavior:"auto"});
}
function pcGoPart(view,part){
 if(!active||!snapshot?.game?.hq||!pcApplyPart(view,part))return;
 const compact=pcNavCompact();if(compact)pcNavCollapsed=true;
 const anchored=Boolean(pcAnchors[view]?.[part]);
 if(anchored)pcSectionJump={view,part};
 if(!pcDirectory&&hubScreen==="game"&&tab===view&&snapshot.view===view){
  show(snapshot,true);
  if(view==="map"&&eoMode)void eoLoad();
  if(!anchored)$("nav").querySelector(compact?"[data-pc-nav-toggle]":'.pc-nav-tree-sections [data-a="pc-part"][data-k="'+part+'"]')?.focus({preventScroll:true});
 }else pcGo(view);
}
function pcJumpSection(view){
 if(pcSectionJump?.view!==view)return;
 const target=pcAnchors[view]?.[pcSectionJump.part];
 pcSectionJump=null;
 const section=(view==="fuels"&&pcMiningGuide?.group?$("mining-guided-group"):null)??$("viewpanel")?.querySelector(target);
 if(section){
  section.scrollIntoView({block:"start"});
  const heading=section.querySelector?.("h2,h3,h4")??section;
  heading.setAttribute?.("tabindex","-1");heading.focus?.({preventScroll:true});
 }
}
function pcGo(view){
 if(!active||!snapshot?.game?.hq||!Object.hasOwn(views,view))return;
 if($("modal").open)$("modal").close();
 if(pcAlertFocus&&pcAlertFocus!==view)pcAlertFocus=null;
 if(typeof osWindow!=="undefined"&&(osWindow==="desktop"||osWindow==="minimized"))osShowWindow("normal");
 const directory=pcDirectory;pcDirectory=null;if(directory)pcOpenGroup=pcGroupFor(view)[0];
 if(pcNavCompact())pcNavCollapsed=true;
 if(hubScreen==="game"&&tab===view&&snapshot.view===view){if(directory)show(snapshot,true);return;}
 hubScreen="game";hubView=view;tab=view;
 pcRouteSync(view);navigation();$("viewpanel")?.replaceChildren();void read(true);
}
function pcMiningAdviceText(item,g,full=false){
 const a=item.guide;if(!a)return "";
 if(a.kind==="reduce-loss")return "Priorité : passer le lot "+a.lot+" en « Marge d’abord ». Il consomme "+unit(a.mw*1000,"kW",1)+" à perte"+(full?" ("+unit(a.lossHour,"€/h",2)+"). Commence par libérer cette puissance. Ne commande pas d’extension maintenant.":". N’agrandis pas le groupe pour l’instant.");
 if(a.kind==="no-build")return "Priorité : ne rien construire. "+(a.margin==null?"La marge du lot n’est pas calculable.":"Ce lot perdrait "+unit(-a.margin,"€/MWh électrique",2)+" avec ce groupe.")+" Compare une alimentation moins chère avant de relancer.";
 if(a.kind==="pending")return "Priorité : attendre l’extension déjà commandée ("+unit(a.target,"MW",2)+", "+remain(a.until,g.t)+"). Inutile de payer une seconde fois.";
 if(a.kind==="extension")return "Si le manque de puissance persiste, chiffre d’abord l’extension du groupe à "+unit(a.target,"MW",2)+" : "+money(a.cost)+", "+unit(a.hours,"h simulées",0)+". Agrandir le dépôt n’ajoutera aucun kW."+(full?" La marge du lot est positive à ce relevé, mais ne garantit pas l’amortissement.":"");
 return "Aucun agrandissement n’est proposé pour ce groupe. Compare le raccordement réseau ou un autre site avant de commander.";
}
function pcMiningAdviceMarkup(item,g,full=false){
 const reason=pcMiningAdviceText(item,g,full);
 return reason?'<p class="pc-mining-advice">'+e(reason)+'</p>':"";
}
function pcMiningAlertUpdate(game){
 const out=$("pc-mining-alert");if(!out)return;
 const list=hubScreen==="configure"?[]:game.miningPowerAlerts??[], first=list[0];
 const kw=v=>v>0&&v<.01?"< 0,01 kW":unit(v*1000,"kW",2);
 const name=l=>"Lot "+l.id+" · "+l.sector;
 const links=(l)=>'<div class=group>'+button("mining-power-resolve","Résoudre · lot "+l.id,`type="button" data-id="${l.id}"`,"primary")+button("mine-open-room","Ouvrir le lot "+l.id,`type="button" data-id="${l.id}"`,"ghost")+button("mining-power-source","Voir le groupe nº "+l.group,`type="button" data-id="${l.id}"`,"ghost")+'</div>';
 const detail=l=>e(name(l))+" : "+e(kw(l.needMW))+" nécessaires, "+e(kw(l.availableMW))+" disponibles sur le groupe.";
 const markup=first?'<div class=pc-mining-notice-main><div role=status><strong>Minage à l’arrêt · groupe saturé</strong><p>'+detail(first)+'</p>'+pcMiningAdviceMarkup(first,game)+'</div>'+links(first)+'</div>'+
  (list.length>1?'<details><summary>'+String(list.length-1)+' autre(s) lot(s) à l’arrêt</summary>'+list.slice(1).map(l=>'<div class=pc-mining-notice-row><p>'+detail(l)+'</p>'+pcMiningAdviceMarkup(l,game)+links(l)+'</div>').join("")+'</details>':""):"";
 if(out.voltMarkup!==markup){out.innerHTML=markup;out.voltMarkup=markup;}
 out.hidden=!first;
}
function pcOpenAlert(view){
 const alert=snapshot?.game?.safety??snapshot?.game?.clockNotice;
 if(!alert)return;
 const dest=typeof view==="string"&&Object.hasOwn(views,view)?view:"ops";
 pcAlertFocus=dest;
 if(!pcDirectory&&hubScreen==="game"&&tab===dest&&snapshot?.view===dest){
  if(!pcFocusAlert(dest))void read(true);
 }else pcGo(dest);
}
function pcFocusAlert(view){
 if(pcAlertFocus!==view)return false;
 const stop=view==="ops"?$("ops-alert"):$("viewpanel");
 if(!stop)return false;
 pcAlertFocus=null;
 stop.scrollIntoView({block:"start"});
 (stop.querySelector("[data-alert-focus]")??stop).focus({preventScroll:true});
 return true;
}
function pcReplaceOperations(out,html,force){
 if(force){out.innerHTML=html;return;}
 const old=out.querySelector("#ops-alert"),t=document.createElement("template");
 t.innerHTML=html;
 const next=t.content.querySelector("#ops-alert");
 if(old&&next&&old.isEqualNode(next)&&document.activeElement&&old.contains(document.activeElement)){
  const rest=Array.from(t.content.childNodes).filter(n=>n!==next);
  while(out.firstChild&&out.firstChild!==old)out.firstChild.remove();
  while(old.nextSibling)old.nextSibling.remove();
  out.append(...rest);
 }else if(old&&next&&old.isEqualNode(next)){
  next.replaceWith(old);out.replaceChildren(t.content);
 }else out.replaceChildren(t.content);
}
function operationsAlert(g,u){
 const alert=g.safety??g.clockNotice,threat=u.threat?.at>g.t?u.threat:null,last=u.threatResult;
 if(!alert&&!threat&&!last)return "";
 const penalty=n=>n+(n===1?" point de réputation":" points de réputation");
 const resolved=last?`<p class=meta><strong>Dernier dossier · ${e(last.title)} · ${e(last.name)}</strong><br>${last.defended?"Protection confirmée. Frais : ":"Sans réponse. Pertes : "}${money(last.paid)}${last.rep?" · "+(last.rep>0?"+":"−")+penalty(Math.abs(last.rep)):""}</p>`:"";
 const controls=threat?
  row("Échéance",remain(threat.at,g.t))+
  (threat.defended?`<p class=good role=status><strong>${e(threat.closed??"Contre-offre déposée")}.</strong> ${money(threat.cost)} débités. Protection confirmée à l’échéance.</p>`:
   `<p><strong>Sans réponse :</strong> ${money(threat.risk)} de pertes et −${penalty(threat.rep??8)} à l’échéance.</p><p><strong>Si tu réponds :</strong> ${money(threat.cost)} débités maintenant, ces pertes sont évitées.</p><div class=group>${button("defend",(threat.response??"Défendre les contrats")+" · "+money(threat.cost),g.cash<threat.cost?"disabled":"","primary")}</div>${g.cash<threat.cost?"<p class=warn>Trésorerie insuffisante pour cette réponse.</p>":""}`):
  alert?`<p>Consulte l’état du réseau et l’interconnexion ci-dessous. Aucun dossier de défense commerciale n’est ouvert.</p>`:"";
 return `<section class="card pc-desk-alert" id=ops-alert aria-labelledby=ops-alert-title><p class=label>${g.safety?"INTERVENTION / PAUSE MAINTENUE":!alert&&!threat?"INCIDENTS / COMPTE RENDU":"INTERVENTION / CONDUITE"}</p><h2 id=ops-alert-title tabindex="-1" data-alert-focus>${e(threat?threat.title??("Offensive commerciale de "+threat.name):alert?.heading??"Dernière décision concurrentielle")}</h2>${threat?`<p><strong>${e(threat.name)}${threat.place?" · "+e(threat.place):""}</strong><br>${e(threat.move??"Le concurrent cherche à gagner tes clients.")}</p>`:alert?`<p>${e(alert.detail)}</p>`:""}${controls}${resolved}${g.safety?"<p class=meta>Consulter l’alerte ou agir ne relance pas l’horloge. Reprends quand tu es prêt.</p>":""}</section>`;
}
function pcBack(){
 if(pcTrail>0){history.back();return;}
 if(pcDirectory){pcGo("overview");return;}
 const first=pcParts[tab]?.[0]?.[0], part=pcPart(tab);
 if(first&&part!==first){pcGoPart(tab,first);return;}
 if(tab!=="overview")pcSelectGroup(pcGroupFor(tab)[0]);
 else pcSelectGroup("enterprise");
}
function pcShortcutsHelp(){
 const items=pcShortcuts.map(([key,code,name])=>`<li><span>${name}</span><div><kbd>${key}</kbd><kbd>${code.slice(3)}</kbd></div></li>`).join("");
 return `<section class=pc-help><p class=label>COMMANDES PC</p><h2>Raccourcis clavier</h2><p>Si ton navigateur réserve une touche F, utilise la lettre indiquée. Les touches du jeu restent inactives pendant la saisie.</p><ul>${items}<li><span>Mettre en pause / reprendre</span><kbd>Espace</kbd></li><li><span>Menu de campagne</span><kbd>Échap</kbd></li><li><span>Retour / avance</span><kbd>Alt + ← / →</kbd></li><li><span>Rechercher un actif ou une action</span><kbd>⌘K / Ctrl+K</kbd></li><li><span>Changer de pôle</span><kbd>⌘1–5 / Alt+1–5</kbd></li></ul>${typeof voltReleaseHelp==="function"?voltReleaseHelp():""}<div class=group>${button("hub-guide","Tutoriel","","ghost")}${button("hub-wiki","Wiki","","ghost")}${button("close","Fermer","","primary")}</div></section>`;
}
function pcHandleKey(ev){
 if(!active||ev.repeat||ev.defaultPrevented||ev.isComposing||ev.ctrlKey||ev.altKey||ev.metaKey||ev.shiftKey||$("modal").open||ev.target?.closest?.("input,textarea,select,[contenteditable=true]"))return false;
 const cmd=pcShortcuts.find(([key,code])=>ev.key===key||ev.code===code);if(!cmd)return false;
 const dest=cmd[3];if(dest!=="help"&&dest!=="fullscreen"&&!snapshot?.game?.hq)return false;
 ev.preventDefault();if(dest==="fullscreen")void toggleFullDisplay();else if(dest==="help")modal(pcShortcutsHelp());else pcGo(dest);
 return true;
}
window.addEventListener("popstate",ev=>{
 if(typeof voltInvalidateDialogRoute==="function")voltInvalidateDialogRoute();
 if(!active||!snapshot?.game?.hq)return;
 const entry=pcReadLocation();if(!entry)return;
 const departed=pcDirectory;
 pcRoute=location.hash.slice(1);pcTrail=ev.state?.volt?ev.state.idx??0:0;
 pcRestoreSection(entry);
 if(entry.directory){pcOpenGroup=entry.directory;pcDirectoryFocus=true;hubScreen="game";show(snapshot,true);return;}
 if(departed)pcOpenGroup=pcGroupFor(entry.view)[0];
 if(hubScreen==="game"&&tab===entry.view&&snapshot.view===entry.view){show(snapshot,true);if(tab==="map"&&eoMode)void eoLoad();}
 else pcGo(entry.view);
});
const pcMetric=(label,value,sub="")=>`<article class=pc-kpi><span>${label}</span><strong>${value}</strong>${sub?`<small>${sub}</small>`:""}</article>`;
let companyPriorityFocus=null;
function companyOpenPriority(key){
 const x=snapshot?.ui.overview?.priorities?.find(p=>p.key===key);
 if(!x){toast("Cette priorité n’est plus active.");return;}
 const id=Number.isSafeInteger(x.id)?x.id:null;
 if(x.kind==="mine"&&id!==null){
  mineSelected=id;mineRoomId=null;mineTab="fleet";mineJump=true;workspaceGoto("mining","fleet","lot",id);return;
 }
 if(x.kind==="tender"){companyPriorityFocus={view:"tenders",selector:"#tender-current"};workspaceGoto("tenders",null,"contract",id??"active");return;}
 const destinations={shortage:["ops",".pc-ops-readout"],threat:["ops","#ops-alert"],cash:["market",null],
  inspection:["plant",id===null?"#inspection-desk":"#inspection-asset-"+id], "inspection-soon":["plant","#inspection-desk"],
  project:["projects",id===null?null:"#dossier-file-"+id]};
 if(x.kind==="saturation"&&id!==null){mineSelected=id;mineRoomId=null;mineTab="fleet";mineJump=true;workspaceGoto("mining","fleet","lot",id);return;}
 const dest=destinations[x.kind];if(!dest)return;
 if(x.kind==="cash"){pcGoPart("market","statement");return;}
 if(x.kind==="project"){chooseProjectPhase(id,x.stage==="blocked"?"finance":"approved");}
 companyPriorityFocus={view:dest[0],selector:dest[1]};
 if(x.kind==="project"&&id!==null){workspaceGoto("projects","files","project",id);return;}
 if(["inspection","inspection-soon"].includes(x.kind)&&id!==null){workspaceGoto("plant",null,"asset",id);return;}
 pcGo(dest[0]);
}
function companyFocusPriority(view){
 if(companyPriorityFocus?.view!==view)return;
 const {selector}=companyPriorityFocus;companyPriorityFocus=null;
 const root=$("viewpanel"),target=(selector&&root?.querySelector(selector))||root;
 if(!target)return;
 target.scrollIntoView({block:"start"});
 const focus=target.querySelector("h2,h3,h4")??target;
 focus.setAttribute("tabindex","-1");focus.focus({preventScroll:true});
}
function companyPriorityCard(x,g){
 const deadline=Number.isFinite(x.until)?remain(x.until,g.t):"", names={
  shortage:"Ouvrir la conduite",cash:"Voir le relevé",threat:"Examiner l’offensive",tender:"Voir le contrat",
  inspection:"Voir la remise en service","inspection-soon":"Voir le planning",project:"Ouvrir le dossier",saturation:"Voir le lot bloqué",mine:"Comparer les réglages du lot"};
 const detail={
  shortage:()=>unit(x.amount,"MW",2)+" restent non servis après imports et stockage.",
  cash:()=>money(x.amount)+" de découvert. Vérifie les derniers débits avant un nouveau projet.",
  threat:()=>x.name+" : "+money(x.amount)+" de pertes estimées sans réponse.",
  tender:()=>"Vérifie le volume à livrer et les réservations avant la clôture.",
  inspection:()=>x.ready?"Contrôle terminé. Aucun redémarrage automatique.":x.note||"Reprise bloquée. Vérifie les prérequis.",
  "inspection-soon":()=>"Un contrôle va suspendre la production de cet ouvrage.",
  project:()=>x.stage==="blocked"?"Financement bloqué. Ouvre le dossier pour voir le montant manquant ou le crédit à confirmer.":"Permis accordé. Le chantier attend ton ordre.",
  saturation:()=>"Le lot ne tourne pas faute de puissance disponible.",
  mine:()=>"Perte estimée de "+unit(x.amount,"€/h",2)+". Le lot reste en production prioritaire."
 }[x.kind]?.()??"";
 return `<li class="company-priority-row ${e(x.urgency)}"><div><span class=label>${x.urgency==="urgent"?"URGENT":x.urgency==="action"?"À TRAITER":"À EXAMINER"}${deadline?" · "+e(deadline):""}</span><h4>${e(x.label)}</h4><p>${e(detail)}</p></div>${button("company-priority",names[x.kind]??"Ouvrir",`data-k="${e(x.key)}"`,x.urgency==="urgent"?"primary":"ghost")}</li>`;
}
function companyPriorityDesk(g,rows=[]){
 const list=rows.slice(0,5), extra=rows.slice(5), key="company-other-priorities";
 const isOpen=typeof liveDisclosures!=="undefined"&&liveDisclosures.has(key);
 return `<section class="card company-priorities" aria-labelledby="company-priority-title"><header><div><p class=label>EXPLOITATION / FILE D’ACTION</p><h3 id="company-priority-title">À traiter maintenant</h3></div><span class=chip>${rows.length} ${rows.length===1?"priorité":"priorités"}</span></header>
 ${list.length?`<ol>${list.map(x=>companyPriorityCard(x,g)).join("")}</ol>`:"<p>Aucune intervention prioritaire à cet instant.</p>"}
 ${extra.length?`<details data-live-details="${key}" ${isOpen?"open":""}><summary>${extra.length} autre(s) priorité(s)</summary><ol>${extra.map(x=>companyPriorityCard(x,g)).join("")}</ol></details>`:""}</section>`;
}
function companyDesk(g,u){
 const h=u.overview??{}, clock=g.safety?"Pause de sécurité":g.shift?"Veille active":g.speed?"Vitesse ×"+g.speed:"En pause";
 const alerts=g.safety??g.clockNotice??null,noAction=!g.speed&&!g.shift&&!g.safety,desktop=$("main")?.dataset.deskPilot==="home";
 const actions=[["ops","Pilotage du réseau",g.incident?"Incident actif":g.shortage>.05?"Déficit à surveiller":"Conduite en cours"],
  ["projects","Dossiers",unit(h.openProjects,"en cours",0)],["plant","Installations",unit(h.operating,"en service",0)],["market","Banque",unit(h.debt==null?null:h.debt/1000,"M€ de dette",2)],["map","Atlas",e(h.site??"Choisir une implantation")]];
 return `<section class=pc-desk><header class=pc-desk-brand><div><p class=label>TABLEAU DE BORD / ENTREPRISE</p><h2>${e(h.site??"Centre de décision")}</h2><p>${e(g.level)} · ${e(g.listing?.ticker??"SOCIÉTÉ")} · Situation à ${e(time(g.clock))}${desktop&&h.net!=null?" · Solde d’exploitation "+e(money(h.net))+"/h":""}</p></div><div class=pc-clock><span>${e(clock)}</span><strong>${e(time(g.clock))}</strong>${noAction?button("speed","Reprendre à ×1",'data-k="1"',"primary"):""}</div></header>
 <div class=pc-kpis>${pcMetric("Trésorerie",money(g.cash),"Solde disponible")}${pcMetric("Production",unit(g.output,"MW"),"Puissance électrique injectée")}${pcMetric("Demande",unit(g.demand,"MW"),"Au dernier calcul")}${pcMetric("Prix appliqué",unit(g.price,"€/MWh",2),"Marché de la campagne")}${pcMetric("Réseau",unit(g.coverage,"%"),"Demande desservie à cet instant")}${desktop?"":pcMetric("Solde d’exploitation",h.net==null?"—":money(h.net)+"/h","Projection instantanée")}</div>
 ${alerts?`<section class=pc-desk-alert><strong>${e(alerts.heading)}</strong><p>${e(alerts.detail)}</p>${button("open-safety","Voir l’alerte",`data-v="${e(alerts.tab??"ops")}"`,"ghost")}</section>`:""}
 ${companyPriorityDesk(g,h.priorities)}
 <div class=pc-desk-actions>${actions.map(([v,n,meta])=>`<article><b>${n}</b><p>${meta}</p>${button("view","Ouvrir "+n,`data-v="${v}"`,"ghost")}</article>`).join("")}</div>
 ${gridTraces(u)}</section>`;
}
function plantFlow(x,g,u){
 const progress=x.readyAt>g.t?0:!x.wired||!x.linked?1:x.on?3:2;
 const steps=["Construction","Liaison électrique","Mise en service"];
 const detail=progress===0?"Les travaux de liaison ne commencent pas à la livraison.":
 progress===1?(!x.linked?"Raccorde d’abord le secteur depuis l’Atlas.":x.wireAt>g.t?"Travaux de liaison en cours · "+projectDeadline(x.wireAt,g.t):"Commande la liaison de cet ouvrage. Elle ne se construit pas automatiquement."):
 progress===2?"Liaison prête. L’exploitation démarre uniquement sur ton ordre.":"Liaison opérationnelle et exploitation démarrée.";
 return `<ol class=pc-plant-steps>${steps.map((n,i)=>`<li class="${i<progress?"passed":i===progress?"current":""}">${n}</li>`).join("")}</ol><p class=meta>${e(detail)}</p>`;
}
function operationsReadout(g,u){
 const held=g.safety, notice=g.clockNotice;
 return `<section class=pc-ops-readout><p class=label>POSTE DE CONDUITE / ÉTAT À CET INSTANT</p><h2>Équilibre du réseau</h2><div class=pc-kpis>${pcMetric("Production injectée",unit(g.output,"MW",1),"Demande au relevé : "+unit(g.demand,"MW",1))}${pcMetric("Déficit après arbitrage",unit(g.shortage,"MW",1),"Demande effectivement non servie")}${pcMetric("Interconnexion marché",unit(u.available,"MW",1),"Nominal : "+unit(u.normal,"MW",1))}</div>
 ${notice&&!held?`<p class=warn><b>${e(notice.heading)}</b> · ${e(notice.detail)}</p>`:""}<div class=group><span class=meta>Réaction aux événements critiques :</span>${[["protect","Pause de sécurité"],["notify","Alertes sans pause"]].map(([k,n])=>button("clock-policy",n,`data-k="${k}" aria-pressed="${(g.clockPolicy??"protect")===k}"`,(g.clockPolicy??"protect")===k?"primary":"ghost")).join("")}</div>
 <p class=meta>Ce réglage ne change pas la veille. En alerte seule, l’horloge continue aussi si tu ne réponds pas à une offensive.</p></section>`;
}
