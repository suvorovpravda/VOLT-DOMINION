// The desktop is browser-local. Window and launcher commands never touch the simulation.
const osApps=[
 ["overview","Entreprise","▦","#3579ee"],["map","Atlas","⌖","#219b77"],["ops","Conduite","ϟ","#ca7b24"],
 ["plant","Installations","⚙","#5375a5"],["connections","Raccordements","⑂","#517acc"],["projects","Dossiers","▤","#be8730"],
 ["market","Banque","€","#755ac5"],["fuels","Énergie","♨","#dd7a22"],["arena","Arène","◉","#27699f"],
 ["powerdesk","Contrats","✎","#64788e"],["rivals","Bourse des sociétés","↗","#21855c"],["cryptomarket","Crypto","₿","#ba6c39"],
 ["mining","Minage","▧","#6b56b5"],["carbon","Registre CO₂","♧","#458f58"],["advisory","Conseil","✧","#a15279"],
 ["tenders","Appels d’offres","◆","#1c898e"],["log","Journaux","≡","#616f91"],["archive","Archives","▣","#7f6675"],
 ["marketref","Repères réels","◔","#4085a7"],["wiki","Wiki","?","#655288"],["guide","Tutoriel","▷","#2e8f7f"],
 ["agenda","Agenda","◫","#c05e6a"],["operator","Opérateur","▣","#5a739e"],["sources","Sources","◔","#647c9d"]
];
const osPinned=["overview","map","ops","connections","projects","agenda","market","mining","operator"];
let osWindow="normal",osDesktopReturn=null,osMount=false;
const osApp=(view)=>osApps.find(x=>x[0]===view);
const voltAppGlyph={
 overview:"M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
 map:"M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15",
 ops:"M3 12h4l3-7 4 14 3-7h4",
 plant:"M3 21V9l6 4V7l6 4V3h5v18zM7 17h1m4 0h1m4 0h1",
 connections:"M4 4h5v5H4zm11 11h5v5h-5zM9 6h8v9m-2 2H7V9",
 projects:"M3 5h7l2 2h9v13H3zM7 13h9m-9 4h6",
 agenda:"M4 6h16v15H4zM8 3v5m8-5v5M4 11h16m-12 4h2m3 0h2m2 0h1",
 market:"M3 9l9-5 9 5v2H3zM5 20h14M7 12v6m5-6v6m5-6v6",
 fuels:"M12 3c0 0-6 7-6 11a6 6 0 0012 0c0-4-6-11-6-11z",
 mining:"M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3",
 operator:"M4 5h16v14H4zM7 9l3 3-3 3m5 0h4",
 search:"M17 17l4 4M10.5 17a6.5 6.5 0 110-13 6.5 6.5 0 010 13z",
 settings:"M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4",
 arena:"M3 18l5-5 3 3 8-9m-5 0h5v5",rivals:"M3 18l5-5 3 3 8-9m-5 0h5v5",
 powerdesk:"M7 3h7l4 4v14H7zM10 11h5m-5 4h5",
 cryptomarket:"M12 3l9 5v8l-9 5-9-5V8zM3 8l9 5 9-5m-9 5v8",
 carbon:"M5 19c9 0 15-6 14-14C9 4 4 9 5 19zm0 0l8-8",advisory:"M12 3v18m-9-9h18m-15-6l12 12M6 18L18 6",
 tenders:"M6 20h12m-6-2V8M5 4h14v2l-7 5-7-5z",log:"M5 4h14v16H5zM8 8h8m-8 4h8m-8 4h5",
 archive:"M4 4h16v5H4zM6 9v11h12V9m-8 4h4",marketref:"M4 5h16v14H4zM7 15l3-4 3 2 4-5",
 wiki:"M3 5c4-1 7 0 9 2v13c-2-2-5-3-9-2zm18 0c-4-1-7 0-9 2v13c2-2 5-3 9-2z",
 guide:"M3 9l9-5 9 5-9 5zM7 12v5l5 3 5-3v-5",
 sources:"M7 3h7l4 4v14H7zM10 11h5m-5 4h5"
};
function voltAppIcon(key){
 const d=Object.hasOwn(voltAppGlyph,key)?voltAppGlyph[key]:voltAppGlyph.overview;
 return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="'+d+'"/></svg>';
}
function osAppButton([v,label,mark,color]){
 return '<button type="button" data-os="open" data-app="'+v+'" class="os-app" title="'+e(label)+'" aria-label="'+e(label)+'"><span class="os-app-icon" aria-hidden="true" style="--app-color:'+color+'">'+voltAppIcon(v)+'</span><span class="os-app-label">'+e(label)+'</span></button>';
}
function osSync(game){
 const main=$("main"),bar=$("os-top"),title=$("os-window-name"),label=$("os-active");
 if(!main?.dataset||!bar?.querySelectorAll||!title||!label)return;
 const running=hubScreen==="game"&&!!game?.hq;
 main.dataset.osReady=running?"yes":"no";
 if(!running)osWindow="normal";
 main.dataset.osWindow=osWindow;
 const registered=running&&typeof uiVisibleShell==="function"&&uiVisibleShell()?uiRegistry.app(uiShellCurrent(tab,pcPart(tab),pcDirectory)?.appId)?.label:null;
 const name=running?registered??(pcDirectory?pcGroups.find(x=>x[0]===pcDirectory)?.[1]:osApp(tab)?.[1]??views[tab]):"VOLT DOMINION";
 const desktop=osWindow==="desktop"||osWindow==="minimized";
 const next=running&&desktop?"Bureau":name??"VOLT DOMINION";
 if(label.textContent!==next)label.textContent=next;
 if(title.textContent!==name)title.textContent=name;
 const clock=$("os-time");
 const timeLabel=running?time(game.clock):"Session";
 if(clock&&clock.textContent!==timeLabel)clock.textContent=timeLabel;
 if(osMount){
  for(const app of main.querySelectorAll("[data-app]"))app.toggleAttribute("aria-current",running&&!desktop&&!pcDirectory&&app.dataset.app===tab);
 }
}
function osShowWindow(mode){
 osWindow=mode;
 osSync(snapshot?.game);
 if(mode==="desktop"||mode==="minimized")window.scrollTo?.({top:0,behavior:"auto"});
}
function osHideLauncher(){
 const layer=$("os-launch");
 if(!layer||layer.hidden)return false;
 layer.hidden=true;for(const el of document.querySelectorAll('[data-os="launcher"]'))el.setAttribute("aria-expanded","false");
 (osDesktopReturn?.isConnected===false?document.querySelector?.(".pc-nav-search"):osDesktopReturn)?.focus({preventScroll:true});
 return true;
}
function osLaunch(trigger){
 if(osHideLauncher())return;
 const layer=$("os-launch"),q=$("os-search");
 osDesktopReturn=trigger;
 trigger?.setAttribute("aria-expanded","true");layer.hidden=false;
 q.value="";osFilter();q.focus();
}
const osSections=[
 ["mining","fleet","Exploitation et salles de minage","parc production consommation lot projet"],
 ["mining","configure","Configurer un lot de minage","achat louer mineurs machines asic"],
 ["mining","sites","Implantations des fermes","hangar achat location mairie"],
 ["mining","market","Marché du matériel et laboratoire","minage rd recherche developpement prototype constructeur fournisseur"],
 ["mining","wallet","Portefeuille de minage","crypto récompenses jetons"],
 ["fuels","depot","Dépôts, groupes et livraisons","depot gaz fioul carburant pétrole combustible stockage groupe autonome"],
 ["fuels","spot","Cotations de l’énergie","bourse marché électricité gaz prix spot"],
 ["fuels","h2","Hydrogène","électrolyseur h2 stockage énergie"],
 ["projects","files","Dossiers énergétiques","projet chantier financement permis construction"],
 ["projects","mining","Dossiers des projets de minage","salles hangars permis"],
 ["projects","municipal","Aides publiques et collectivités","subvention mairie région état"],
 ["market","credit","Crédits et financements","banque investissement emprunt tirage prêt"],
 ["market","collateral","Garanties crypto","nantissement garantie portefeuille bitcon monéra crédit"],
 ["market","inbox","Messagerie bancaire","banque courrier contrôle"],
 ["arena","intelligence","Veille concurrentielle","concurrents comparatif revenus annonces"],
 ["map","local","Mes secteurs et installations","carte implantation éolienne météo"],
 ["map","europe","Carte de l’Europe","atlas carte zoom"]
];
const osFold=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[’']/g," ");
const osAppAliases={
 overview:"direction budget trésorerie entreprise tableau bord",map:"carte france europe secteurs concessions localisation",ops:"réseau incidents alertes coupures pauser",plant:"centrales éoliennes nucléaire production batteries stockage",
 connections:"câbles lignes raccordements tension poste électrique",projects:"permis dossiers mairie construction financement",market:"crédit banque dette financement emprunt trésorerie",fuels:"énergie gaz fioul pétrole hydrogène diesel dépôt gazole groupe",
 arena:"arène concurrence prix européen veille",powerdesk:"contrats ventes énergie engagements obligations",rivals:"marché actions entreprises fusion acquisition opa bourse",cryptomarket:"plateformes crypto achat vente jetons",
 mining:"minage salles matériel cpu asic randomx terrain surcadence",carbon:"émissions quotas carbone co2",advisory:"audit conseil cabinet",tenders:"missions marchés publics appels offres collectivités",
 log:"événements registre journal",archive:"historiques données archive",marketref:"données chiffres repères marché réalité historique",wiki:"wiki aide documentation règles",guide:"tutoriel formation appris début",agenda:"échéances calendrier rappels travaux en retard",operator:"administration opérateur sauvegarde session",sources:"données provenance références"
};
const osSearchTerms=q=>osFold(q).trim().split(/\s+/).filter(x=>x&&!["de","du","des","le","la","les","d","et","l","un","une","mon","mes","ou"].includes(x));
const osHasTerm=(hay,t)=>hay.includes(t)||(t.length>4&&t.endsWith("s")&&hay.includes(t.slice(0,-1)));
function osSectionMatches(query){
 const terms=osSearchTerms(query);
 if(!terms.length)return [];
 const rows=[...osSections];
 if(typeof pcParts!=="undefined")for(const [view,parts] of Object.entries(pcParts))for(const [part,label] of parts)if(!rows.some(r=>r[0]===view&&r[1]===part))rows.push([view,part,label,""]);
 return rows.filter(([view,part,label,tags])=>{
  const hay=osFold(label+" "+tags+" "+(osApp(view)?.[1]??""));
  return terms.every(t=>osHasTerm(hay,t));
 }).map(([view,part,label])=>({view,part,label}));
}
function osAppMatches(view,query){
 const terms=osSearchTerms(query), title=(osApp(view)?.[1]??"")+" "+(typeof pcPostName==="function"?pcPostName(view):"");
 const hay=osFold(title+" "+(osAppAliases[view]??""));
 return !terms.length||terms.every(t=>osHasTerm(hay,t));
}
function osFilter(){
 const raw=$("os-search").value.trim();let hits=0;
 if(typeof uiVisibleShell==="function"&&uiVisibleShell()){
  const results=uiShellSearch(raw),grid=$("os-app-grid"),list=$("os-section-results");
  grid.hidden=!!raw;list.hidden=!raw||!results.length;
  list.innerHTML=results.map(x=>'<button type=button data-ui-module="'+e(x.id)+'">'+e(x.label)+'<span>'+e(x.app)+'</span></button>').join("");
  $("os-empty").hidden=!raw||!!results.length;return;
 }
 $("os-app-grid").hidden=false;
 for(const el of $("os-app-grid").querySelectorAll("[data-app]")){
  el.hidden=!osAppMatches(el.dataset.app,raw);
  if(!el.hidden)hits++;
 }
 const sections=osSectionMatches(raw),list=$("os-section-results");
 if(list){list.hidden=!sections.length;list.innerHTML=sections.map(x=>`<button type="button" data-os="section" data-view="${x.view}" data-part="${x.part}">${e(x.label)}<span>${e(osApp(x.view)?.[1])}</span></button>`).join("");}
 $("os-empty").hidden=!!(hits||sections.length);
}
function osMountCatalog(){
 const mount=$("os-app-grid"),dock=$("os-favorites");
 if(!mount||!dock)return;
 const on=typeof uiShellEnabled==="function"&&uiShellEnabled();
 mount.innerHTML=on?uiShellCatalogMarkup():osApps.map(osAppButton).join("");
 dock.innerHTML=on?uiShellDockMarkup():osPinned.map(v=>osAppButton(osApp(v))).join("");
}
function osInit(){
 const top=$("os-top");if(!top?.querySelectorAll||osMount)return;
 osMount=true;
 osMountCatalog();
 $("os-search").addEventListener("input",osFilter);
 $("os-search").addEventListener("keydown",ev=>{if(ev.key==="Enter"){
  const list=$("os-section-results"), grid=$("os-app-grid");
  const match=(!list?.hidden?list?.querySelector("button"):null)??(!grid.hidden?grid.querySelector("[data-app]:not([hidden]),[data-ui-app]"):null);
  if(match){ev.preventDefault();match.click();}
 }});
 document.addEventListener("click",ev=>{
  const trigger=ev.target.closest?.("[data-os]");
  if(!trigger){
   if(ev.target===$("os-launch"))osHideLauncher();
   if(!ev.target.closest?.("#os-top details"))for(const details of top.querySelectorAll("details[open]"))details.open=false;
   return;
  }
  const task=trigger.dataset.os;
  if(task==="launcher"){osLaunch(trigger);return;}
  if(task==="close-launcher"){osHideLauncher();return;}
  if(task==="settings"){osHideLauncher();openVoltAppearance();return;}
  if(task==="minimize"){osShowWindow("minimized");$("os-resume")?.focus({preventScroll:true});return;}
  if(task==="desktop"){osShowWindow("desktop");$("os-resume")?.focus({preventScroll:true});return;}
  if(task==="resume"){osShowWindow("normal");$("os-window-bar")?.focus({preventScroll:true});return;}
  if(task==="maximize"){osShowWindow(osWindow==="max"?"normal":"max");return;}
  if(task==="section"&&snapshot?.game?.hq){
   osHideLauncher();osShowWindow(osWindow==="max"?"max":"normal");
   window.scrollTo?.({top:0,behavior:"auto"});pcGoPart(trigger.dataset.view,trigger.dataset.part);return;
  }
  if(task==="open"&&osApp(trigger.dataset.app)&&snapshot?.game?.hq){
   osHideLauncher();osShowWindow(osWindow==="max"?"max":"normal");
   pcGo(trigger.dataset.app);window.scrollTo?.({top:0,behavior:"auto"});
  }
 });
 top.querySelectorAll("details").forEach(x=>x.addEventListener("toggle",()=>{
  if(x.open)for(const other of top.querySelectorAll("details[open]"))if(other!==x)other.open=false;
 }));
 document.addEventListener("keydown",ev=>{
  if(ev.key==="Escape"&&osHideLauncher()){ev.preventDefault();ev.stopImmediatePropagation();}
 },true);
}
