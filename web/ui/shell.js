const uiShellKey="volt-ui-shell-v1";
let uiPreferredRoute=null,uiConnection="En attente du premier relevé";
const uiShellEnabled=()=>typeof document!=="undefined"&&document.documentElement?.dataset?.uiShell==="os";
const uiVisibleShell=()=>uiShellEnabled()&&$("main")?.dataset?.workspace==="on";
function uiShellSet(mode,{persist=false}={}){
 const root=document.documentElement;
 if(mode==="legacy"){delete root.dataset.uiShell;delete root.dataset.uiTheme;const pane=$("viewpanel");if(pane){delete pane.dataset.uiTheme;delete pane.dataset.uiApp;}}
 else root.dataset.uiShell="os";
 for(const b of document.querySelectorAll?.('[data-ui-only="os"],[data-ui-shell-choice="legacy"]')??[])b.hidden=mode==="legacy";
 if(persist)try{localStorage.setItem(uiShellKey,mode);}catch{}
}
function uiConnectionSet(state){
 uiConnection=state;
 const marker=$("ui-connection");if(marker&&marker.textContent!==state)marker.textContent=state;
}
function uiShellAppMarkup(a){
 return '<button type="button" class="os-app" data-ui-module="'+e(a.defaultRoute)+'" data-ui-app="'+e(a.id)+'" title="'+e(a.label)+'" aria-label="'+e(a.label)+'"><span class=os-app-icon aria-hidden=true style="--app-color:'+a.color+'">'+voltAppIcon(a.icon)+'</span><span class=os-app-label>'+e(a.label)+'</span></button>';
}
const uiShellDockMarkup=()=>uiRegistry.apps.filter(a=>a.dock==="pinned-default").map(uiShellAppMarkup).join("");
const uiShellCatalogMarkup=()=>uiRegistry.apps.map(uiShellAppMarkup).join("");
const uiShellFold=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[’']/g," ");
function uiShellSearch(query){
 const keys=uiShellFold(query).trim().split(/\s+/).filter(Boolean);
 if(!keys.length)return [];
 return uiRegistry.modules.filter(m=>m.nav.placement==="tab").flatMap(m=>{
  const app=uiRegistry.app(m.appId),hay=uiShellFold([m.label,app.label,...app.keywords,...m.nav.keywords].join(" "));
  return keys.every(k=>hay.includes(k))?[{id:m.id,label:m.label,app:app.label,theme:app.theme}]:[];
 });
}
function uiShellTabsMarkup(appId,current){
 const app=uiRegistry.app(appId);
 if(!app)return "";
 return '<nav class=vd-lot2-tabs aria-label="'+e(app.label)+' · sections">'+uiRegistry.tabs(appId).map(m=>
  '<button type=button data-ui-module="'+e(m.id)+'"'+(m.id===current?' aria-current="page"':"")+'>'+e(m.label)+'</button>').join("")+'</nav>';
}
function uiShellCurrent(view,part,dir){
 const preferred=uiPreferredRoute&&uiRegistry.module(uiPreferredRoute);
 if(preferred&&preferred.legacy.view===view&&(preferred.legacy.part??null)===(part??null)&&!dir)return preferred;
 return uiRegistry.forLegacy(view,part,dir);
}
function uiModuleOpen(id){
 const m=uiRegistry.module(id);
 if(!m||m.nav.placement!=="tab"||!snapshot?.game?.hq)return;
 if(typeof osHideLauncher==="function")osHideLauncher();
 if(osWindow==="desktop"||osWindow==="minimized")osShowWindow("normal");
 const {view,part}=m.legacy;
 uiPreferredRoute=m.route.aliases.some(a=>a.startsWith("#poste-"))?null:id;
 if(part)pcGoPart(view,part);else pcGo(view);
 if(uiPreferredRoute){pcRouteSync(view);uiShellRefresh(snapshot.game,view);}
}
function uiRegistryDeepLink(hash){
 if(!hash.startsWith("#/app/"))return undefined;
 const result=uiRegistry.match(hash);
 if(!result)return null;
 const {module,params}=result;
 return {...module.legacy,...(params.id?{lot:Number(params.id)}:{}),uiModule:module.id};
}
function uiShellSpeed(g){
 const speed=g.speed??0;
 return '<div class=vd-lot2-toolbar aria-label="État de la campagne"><span>Horloge simulée <strong>'+e(time(g.clock))+
  '</strong></span><span>Vitesse <strong>'+e(g.shift?"Veille":speed?"×"+speed:"En pause")+
  '</strong></span><span role=status id=ui-connection>'+e(uiConnection)+
  '</span><div class=vd-lot2-speed role=group aria-label="Vitesse de simulation">'+
  [[0,"Pause"],[1,"×1"],[4,"×4"],[16,"×16"]].map(([k,label])=>button("speed",label,
    'data-k="'+k+'" aria-pressed="'+String(!g.shift&&k===speed)+'"',"ghost")).join("")+
  '</div><button type=button data-os=launcher aria-controls=os-launch aria-expanded=false>Spotlight <kbd>⌘K / Ctrl+K</kbd></button>'+
  '<button type=button id=vd-desk-alerts data-desk-toggle=show aria-controls=vd-desk-drawer aria-expanded="'+String($("vd-desk-drawer")?.hidden===false)+'"'+($("vd-desktop-layout")?"":" hidden")+'>Alertes <span aria-hidden=true>●</span></button></div>';
}
function uiShellRefresh(g,view){
 if(!uiVisibleShell()||!g?.hq)return;
 const module=uiShellCurrent(view,pcPart(view),pcDirectory),app=uiRegistry.app(module?.appId??"home");
 document.documentElement.dataset.uiTheme=app.theme;
 const pane=$("viewpanel");if(pane){pane.dataset.uiTheme=app.theme;pane.dataset.uiApp=app.id;}
 const bar=$("vd-work-toolbar"),tabs=$("vd-work-sections");
 if(bar)uiPatchMarkup(bar,uiShellSpeed(g));
 if(tabs)uiPatchMarkup(tabs,!pcDirectory&&uiDeskApps.has(app.id)?uiDeskNavigation(app,module?.id):uiShellTabsMarkup(app.id,module?.id));
 for(const b of document.querySelectorAll("[data-ui-app]"))b.toggleAttribute("aria-current",b.dataset.uiApp===app.id);
 for(const id of ["os-active","os-window-name"]){const info=$(id);if(info&&info.textContent!==app.label)info.textContent=app.label;}
}
// Keep elements, ephemeral DOM state and user-entered values while refreshing data.
function uiPatchMarkup(root,markup){
 const doc=root.ownerDocument,t=doc.createElement("template");t.innerHTML=markup;
 uiPatchChildren(root,t.content,doc.activeElement);
}
function uiNodeKey(n){
 if(n?.nodeType!==1)return null;
 return n.id?["id",n.id].join(":"):n.dataset?.uiModule?"module:"+n.dataset.uiModule:
  n.name?"name:"+n.nodeName+":"+n.name+(n.type==="radio"?":"+n.value:""):
  n.dataset?.a?JSON.stringify([n.dataset.a,n.dataset.k,n.dataset.id,n.dataset.ref,n.dataset.gasId]):null;
}
function uiPatchChildren(old,fresh,focus){
 let cursor=old.firstChild;
 const nodes=[...old.childNodes],used=new Set();
 for(const next of fresh.childNodes){
  const key=uiNodeKey(next),same=n=>n.nodeType===next.nodeType&&n.nodeName===next.nodeName;
  let before=key?nodes.find(n=>!used.has(n)&&uiNodeKey(n)===key&&same(n)):
     cursor&&same(cursor)&&!uiNodeKey(cursor)&&!used.has(cursor)?cursor:null;
  if(!before)before=next.cloneNode(true);
  // Moving a focused subtree can blur it in Chromium. Move the other siblings instead
  // whenever the focused subtree is already in the live list.
  if(before!==cursor&&(before.parentNode!==old||!before.contains?.(focus)))old.insertBefore(before,cursor);
  used.add(before);
  if(before.nodeType===3){if(before.data!==next.data)before.data=next.data;}
  if(before.nodeType===1){
   const field=before.matches("input,textarea,select"), dirty=field&&(
      before===focus||before.dataset?.uiDirty==="true"||
      (before.matches("input:not([type=checkbox]):not([type=radio]),textarea")&&before.value!==before.defaultValue)||
      (before.matches("input[type=checkbox],input[type=radio]")&&before.checked!==before.defaultChecked));
   const preserve=new Set(dirty?["value","checked","selected","data-ui-dirty"]:[]);
   if(before.matches("details"))preserve.add("open");
   for(const a of [...before.attributes])if(!next.hasAttribute(a.name)&&!preserve.has(a.name))before.removeAttribute(a.name);
   for(const a of next.attributes)if(!preserve.has(a.name)&&before.getAttribute(a.name)!==a.value)before.setAttribute(a.name,a.value);
   if(!dirty||before.matches("input"))uiPatchChildren(before,next,focus);
  }
  cursor=before.nextSibling;
 }
 for(const n of nodes)if(!used.has(n)&&n.parentNode===old)n.remove();
}
function uiShellInit(){
 let stored;try{stored=localStorage.getItem(uiShellKey);}catch{}
 uiShellSet(stored==="legacy"?"legacy":"os");
 document.addEventListener("input",ev=>{
  if(uiVisibleShell()&&ev.target?.closest?.("#viewpanel input,#viewpanel textarea,#viewpanel select"))ev.target.dataset.uiDirty="true";
 });
 document.addEventListener("click",ev=>{
  const trigger=ev.target.closest?.("[data-ui-module],[data-ui-shell-choice]");
  if(!trigger)return;
  if(trigger.dataset.uiShellChoice){
   uiShellSet(trigger.dataset.uiShellChoice,{persist:true});uiPreferredRoute=null;
   osMountCatalog();if(snapshot)show(snapshot,true);
   (document.querySelector?.(".vd-shell-preference")??$("vd-work-toolbar")?.querySelector?.("[data-os=launcher]"))?.focus?.({preventScroll:true});return;
  }
  if(uiVisibleShell())uiModuleOpen(trigger.dataset.uiModule);
 });
}
function uiShellKeyboard(ev){
 if(!uiVisibleShell()||ev.repeat||ev.isComposing)return false;
 const panel=$("modal");
 if(ev.key==="Escape"&&!panel?.open){
  const drawer=$("vd-desk-drawer");
  if(drawer&&!drawer.hidden){uiDeskDrawerState(drawer,true);uiDeskFocusDrawerOrigin();ev.preventDefault();return true;}
  const menu=document.querySelector?.("#os-top details[open]");
  if(menu){menu.open=false;menu.querySelector("summary")?.focus();ev.preventDefault();return true;}
 }
 if(panel?.open)return false;
 const shortcut=(ev.metaKey||ev.ctrlKey)&&!ev.altKey&&ev.key.toLowerCase()==="k";
 if(shortcut){
  ev.preventDefault();osLaunch(document.activeElement);return true;
 }
 if(!ev.metaKey&&!ev.ctrlKey&&!ev.target?.closest?.("input,textarea,select,[contenteditable=true]")){
  const chord=ev.altKey&&ev.shiftKey?"ALT+SHIFT+"+(ev.code?.startsWith("Key")?ev.code.slice(3):ev.key.toUpperCase()):!ev.altKey&&!ev.shiftKey?ev.key:"";
  const m=uiRegistry.modules.find(x=>x.nav.shortcut?.toUpperCase()===chord);
  if(m){ev.preventDefault();uiModuleOpen(m.id);return true;}
 }
 return false;
}

// Keep all existing live alert targets and actions. In the OS they share one
// disclosure; the legacy shell gets its original flat nodes back.
function uiCampaignStatus(g){
 const ids=["alarms","briefpanel","advisory-rail","agenda-rail"],nodes=ids.map(id=>document.getElementById(id));
 if(nodes.some(n=>!n))return;
 let host=document.getElementById("vd-campaign-status");
 const index=document.getElementById("post-section-index"),pane=document.getElementById("viewpanel");
 const tabs=document.getElementById("vd-work-sections"),area=document.getElementById("game");
 if(!uiVisibleShell()){
  if(host){(index??host).before(...nodes);host.remove();if(index&&pane&&index.nextElementSibling!==pane)index.after(pane);}
  return;
 }
 if(!host){
  host=document.createElement("section");host.id="vd-campaign-status";host.setAttribute("aria-label","Situation de la campagne");
  host.innerHTML='<details id="vd-campaign-alerts"><summary><span data-vd-alert-label>Alertes et suivi</span></summary><div class="vd-alert-body"></div></details>';
  nodes[0].before(host);host.prepend(nodes[0]);host.querySelector(".vd-alert-body").append(...nodes.slice(1));
 }
 // The business pane precedes secondary summaries in visual and keyboard order.
 const paneFirst=["map","market","projects","mining","ops","connections","rivals","cryptomarket","carbon","fuels","powerdesk"].includes(area?.dataset.view);
 if(pane?.parentElement?.id==="vd-desk-work"){/* already mounted in the work surface */}
 else if(paneFirst&&tabs&&pane){
  if(tabs.nextElementSibling!==host)tabs.after(host);
  if(host.nextElementSibling!==pane)host.after(pane);
 }else if(index&&pane){
  if(index.previousElementSibling!==host)index.before(host);
  if(index.nextElementSibling!==pane)index.after(pane);
 }
 const label=host.querySelector("[data-vd-alert-label]"),count=g.agenda?.unread??0;
 const text=g.safety?"Pause de sécurité · "+(g.safety.heading??"Une décision t’attend"):
  count?"Alertes et suivi · "+count+(count===1?" rappel":" rappels"):"Alertes et suivi";
 if(label.textContent!==text)label.textContent=text;
 host.classList.toggle("vd-campaign-critical",Boolean(g.safety));
}

// The desktop pilot mounts one fixed window with an independently scrollable
// work surface. Move the live nodes, rather than cloning data or controls.
const uiDeskApps=new Set(["home","bank","admin","scada","atlas","mining","markets","agenda"]);
const uiDeskSubtitle={
 home:["DIRECTION DU GROUPE","Tableau de bord","Décisions et situation de la campagne"],
 bank:["SERVICES FINANCIERS","Espace entreprise","Comptes, écritures et financements"],
 admin:["SERVICES PUBLICS","Registre des projets","Dossiers, aides et autorisations"],
 scada:["TÉLÉCONDUITE","Conduite du réseau","Mesures et flux du dernier relevé serveur"],
 atlas:["CARTOGRAPHIE","Atlas","Secteurs et implantations"],
 mining:["INFRASTRUCTURE NUMÉRIQUE","Minage","Lots, calcul et farming"],
 markets:["NÉGOCIATION","Marchés","Places et actifs de campagne"],
 agenda:["SUIVI","Agenda","Échéances et rappels"]
};
const uiDeskLabels={
 "home.overview":"Vue d’ensemble","bank.market-overview":"Synthèse","bank.market-statement":"Relevé & écritures",
 "bank.market-credit":"Prêts & lignes","bank.market-collateral":"Garanties","admin.projects-files":"Dossiers actifs",
 "scada.ops":"Synoptique réseau","scada.connections":"Secteurs & liaisons","scada.plant":"Production & stockage",
 "scada.fuels-depot":"Carburants"
};
function uiDeskNavigation(app,current){
 const draw=(m,i,label)=>'<button type=button data-ui-module="'+e(m.id)+'"'+(m.id===current?' aria-current="page"':"")+
  '><span aria-hidden=true class=vd-desk-nav-mark>'+["▦","≡","◇","◈"][i%4]+'</span>'+e(label??uiDeskLabels[m.id]??m.label)+'</button>';
 const tabs=uiRegistry.tabs(app.id),b=(label,key,mark)=>'<button type=button data-desk-local="'+key+'"><span aria-hidden=true class=vd-desk-nav-mark>'+mark+'</span>'+label+'</button>';
 const homeLinks=app.id==="home"?uiRegistry.apps.filter(a=>["scada","admin","bank","atlas"].includes(a.id)).map((a,i)=>draw(uiRegistry.module(a.defaultRoute),i+1,a.label)).join(""):"";
 const locals=app.id==="admin"?b("Aides & subventions","aids","◇")+b("Archives","archives","≡"):"";
 const related=app.id==="markets"?[["scada.arena-market","Interconnexions"],["scada.powerdesk","Contrats de puissance"]].map(([id,label],i)=>draw(uiRegistry.module(id),i,label)).join(""):"";
 const agenda=app.id==="agenda"?'<p class=vd-desk-nav-caption>SUIVI RAPIDE</p>'+[["agenda-week","Aujourd’hui",'data-k="today"'],["agenda-read-filter","Rappels lus / non lus",""]].map(([action,label,attr])=>button(action,label,attr,"ghost")).join(""):"";
 return '<div class=vd-desk-sidebar-intro><span class=vd-desk-sidebar-icon aria-hidden=true>'+voltAppIcon(app.icon)+'</span><div><small>APPLICATION</small><strong>'+e(app.label)+'</strong></div></div>'+
 '<nav class=vd-lot2-tabs aria-label="'+e(app.label)+' · sections"><p class=vd-desk-nav-caption>ESPACE DE TRAVAIL</p>'+tabs.map((m,i)=>draw(m,i)).join("")+locals+
 (homeLinks||related?'<p class=vd-desk-nav-caption>POSTES LIÉS</p>'+homeLinks+related:"")+agenda+'</nav>';
}
function uiDeskKpis(app,g,u){
 const val=(n,format)=>Number.isFinite(n)?format(n):"—", mw=n=>unit(n,"MW"), euro=n=>money(n);
 if(app==="scada")return [
  ["Production",val(g.output,mw),"Puissance injectée"],["Demande",val(g.demand,mw),"Réseau et clients"],
  ["Déficit",val(g.shortage,n=>unit(n,"MW",3)),"Demande non servie",g.shortage>0?"warning":"success"],
  ["Prix appliqué",val(g.price,n=>unit(n,"€/MWh",2)),"Dernier relevé"]
 ];
 if(app==="admin"&&Array.isArray(u.projects)){
  const count=pred=>String(u.projects.filter(pred).length), closed=p=>["cancelled","done","refused"].includes(p.stage);
  return [["Dossiers actifs",count(p=>!closed(p)),"En cours d’instruction ou de travaux"],
   ["Archives",count(p=>p.stage==="done"||p.stage==="refused"),"Livrés ou refusés"],
   ["Annulés",count(p=>p.stage==="cancelled"),"Dossiers clos"],
   ["Collectivités",val(u.offers?.length,String),"Situations territoriales"]];
 }
 if(app==="bank"&&pcPart(tab)!=="overview"&&pcPart(tab)!=null){
  return [["Caisse",val(g.cash,euro),"Solde disponible"],["Crédit",val(u.credit?.available,euro),"Mobilisable"],
   ["Espèces réservées",val(u.cashRunway?.reserved,euro),"Déjà affectées"]];
 }
 return [];
}

// The ribbon formats the same server projection on every desktop route. It
// never reconstructs cash flow, power balance, urgency or market pressure.
const uiVitalMoney=(n,suffix="",signed=false)=>{
 if(!Number.isFinite(n))return "—";
 const a=Math.abs(n), sign=n<0?"−":signed&&n>0?"+":"";
 return sign+(a>=1000000?f(a/1000000,2)+" M€":a>=1000?f(a/1000,2)+" k€":f(a,2)+" €")+suffix;
};
const uiVitalExact=(n,suffix="")=>Number.isFinite(n)?f(n,2)+" €"+suffix:"Non communiqué";
function uiVitalsMarkup(g){
 const v=g.vitals??{}, event=v.nextEvent;
 const validEvent=Number.isSafeInteger(event?.tick)&&typeof event?.label==="string"&&event.label.trim();
 const count=Number.isSafeInteger(v.criticalCount)&&v.criticalCount>=0?v.criticalCount:null;
 const power=n=>Number.isFinite(n)?f(n,3):"—";
 const spot=Number.isFinite(v.spotEURPerMWh)?f(v.spotEURPerMWh,2)+" €/MWh":"—";
 const critical=Number.isFinite(v.unservedPriorityPowerMW)&&v.unservedPriorityPowerMW>0;
 const eventTitle=validEvent?event.label:"Aucune échéance critique";
 const date=validEvent?caseMoment(event.tick):"";
 const pressure=[v.energyCrisis?"Choc":"",v.competition?"Pression":""].filter(Boolean).join(" + ");
 const pressureBadge=v.energyCrisis&&v.competition?"Choc + IA":pressure;
 const impact=v.energyCrisis?"warning":v.competition?"attention":"";
 const flow=Number.isFinite(v.operatingEURPerHour)&&v.operatingEURPerHour!==0?(v.operatingEURPerHour<0?"warning":"success"):"";
 const tag=(s,tone)=>'<span class=vd-vital-tag'+(tone?' data-tone="'+tone+'"':'')+'>'+e(s)+'</span>';
 const key=(id,module,name,label,html)=>'<button type=button class=vd-vital-link id="vd-vital-'+id+'" data-ui-module="'+module+'" aria-label="'+e(name)+'" title="'+e(name)+'"><span class=vd-vital-label>'+label+'</span>'+html+'</button>';
 const value=(text,cls="")=>'<strong class="vd-vital-value '+cls+'">'+e(text)+'</strong>';
 const cash=uiVitalMoney(v.cashEUR), flux=uiVitalMoney(v.operatingEURPerHour,"/h",true);
 const grid=power(v.injectedPowerMW)+" / "+power(v.demandPowerMW)+" MW";
 const gap=critical?"−"+power(v.unservedPriorityPowerMW)+" MW":"";
 const alertLabel=count===null?"Alertes critiques : nombre inconnu":count+" "+(count===1?"alerte critique":"alertes critiques");
 return key("bank","bank.market-overview","Banque · Caisse disponible : "+uiVitalExact(v.cashEUR)+" · Solde d’exploitation : "+uiVitalExact(v.operatingEURPerHour,"/h"),"Caisse",value(cash)+
    '<span class=vd-vital-flow'+(flow?' data-tone="'+flow+'"':'')+'>'+e(flux)+'</span>')+
  key("network","scada.ops","Conduite · Production injectée / demande : "+grid+(critical?" · Déficit prioritaire : "+power(v.unservedPriorityPowerMW)+" MW non servis":""),"Réseau",value(grid)+(gap?tag(gap,"warning"):""))+
  key("market","markets.fuels-spot","Marchés · Prix spot au siège : "+spot+(pressure?" · "+pressure:""),"Spot",value(spot)+(pressure?tag(pressureBadge,impact):""))+
  '<div class=vd-vital-next>'+
    key("agenda","agenda.agenda","Agenda · "+eventTitle+(date?" · "+date:""),"Échéance",value(eventTitle,"vd-vital-event")+
      (date?'<span class=vd-vital-date>'+e(date)+'</span>':""))+
    '<button type=button class=vd-vital-alerts id=vd-vitals-alerts data-desk-toggle=show aria-controls=vd-desk-drawer aria-expanded="'+String($("vd-desk-drawer")?.hidden===false)+'" aria-label="'+e(alertLabel+" · Ouvrir le tiroir Alertes")+'" title="'+e(alertLabel)+'"'+(count>0?' data-tone="warning"':'')+'>⚑ <strong>'+e(count??"—")+'</strong></button></div>';
}
function uiDeskVitals(main,g,enabled){
 let host=$("vd-desk-vitals");
 if(!enabled||!g?.vitals){
  if(host)host.remove();
  delete main.dataset.deskVitals;
  return;
 }
 if(!host){
  host=document.createElement("section");
  host.id="vd-desk-vitals";host.setAttribute("aria-label","Informations vitales de la campagne");
  $("os-window-bar")?.after(host);
 }
 main.dataset.deskVitals="on";
 uiPatchMarkup(host,uiVitalsMarkup(g));
}
let uiDeskDrawerOrigin=null;
function uiDeskDrawerState(drawer,hidden){
 drawer.hidden=hidden;
 for(const id of ["vd-desk-alerts","vd-vitals-alerts"])$(id)?.setAttribute("aria-expanded",String(!hidden));
}
function uiDeskFocusDrawerOrigin(){
 const target=uiDeskDrawerOrigin?.isConnected?uiDeskDrawerOrigin:$("vd-desk-alerts");
 target?.focus();uiDeskDrawerOrigin=null;
}

function uiDeskPilot(g,u){
 const main=$("main"),game=$("game"),pane=$("viewpanel"),sections=$("vd-work-sections");
 if(!main||!game||!pane||!sections)return;
 const module=uiShellCurrent(tab,pcPart(tab),pcDirectory), app=uiRegistry.app(module?.appId??"home");
 const enabled=uiVisibleShell()&&!pcDirectory&&uiDeskApps.has(app.id);
 uiDeskVitals(main,g,enabled);
 let layout=$("vd-desktop-layout");
 if(!enabled){
  delete main.dataset.deskPilot;
  if($("vd-desk-alerts"))$("vd-desk-alerts").hidden=true;
  if(layout){
   const index=$("post-section-index");
   game.prepend(sections);
   if(index)index.after(pane);else game.append(pane);
   const guide=$("vd-desk-context");
   for(const node of [...(guide?.children??[])]){if(node.id==="post-room")sections.after(node);else game.append(node);}
   layout.remove();
  }
  return;
 }
 main.dataset.deskPilot=app.id;
 if(!layout){
  layout=document.createElement("section");layout.id="vd-desktop-layout";layout.setAttribute("aria-label","Fenêtre métier");
  layout.innerHTML='<div id=vd-desk-work><h1 id=vd-desk-h1 class=os-visually-hidden></h1><div id=vd-desk-kpis></div></div><aside id=vd-desk-drawer aria-label="Alertes et conseillère Fury" hidden><header><div><small>CENTRE DE SUIVI</small><h2>Alertes et suivi</h2></div><button type=button data-desk-toggle="close" aria-label="Fermer le tiroir">×</button></header><div id=vd-desk-context></div></aside>';
  game.prepend(layout);layout.prepend(sections);
  $("vd-desk-work").append(pane);
  const context=$("vd-desk-context");
  for(const id of ["post-room","agency-panel"]){const n=$(id);if(n)context.append(n);}
 }
 uiPatchMarkup(sections,uiDeskNavigation(app,module?.id));
 const context=$("vd-desk-context"),target=$("vd-campaign-status");
 if(target&&target.parentNode!==context)context.prepend(target);
 const top=$("vd-desk-kpis"),[eyebrow,title,note]=uiDeskSubtitle[app.id],kpis=uiDeskKpis(app.id,g,u);
 const showHeading=app.id==="scada";
  const deskH1=$("vd-desk-h1");
  if(deskH1){deskH1.hidden=showHeading;deskH1.textContent=showHeading?"":title;}
 uiPatchMarkup(top,(showHeading?'<header class=vd-desk-summary><div><p>'+eyebrow+'</p><h1>'+title+'</h1></div><span>'+note+'</span></header>':"")+
  (kpis.length?'<dl class=vd-desk-kpi-grid>'+kpis.map(([label,value,sub,tone])=>'<div'+(tone?' data-tone="'+tone+'"':"")+'><dt>'+e(label)+'</dt><dd>'+e(value)+'<small>'+e(sub)+'</small></dd></div>').join("")+'</dl>':""));
 top.hidden=!showHeading&&!kpis.length;
 const route=module?.id??app.id,work=$("vd-desk-work"),drawer=$("vd-desk-drawer");
 const activator=$("vd-desk-alerts");
 if(work.dataset.route!==route){work.dataset.route=route;work.scrollTop=0;uiDeskDrawerState(drawer,true);uiDeskDrawerOrigin=null;}
 if(activator){activator.hidden=false;activator.setAttribute("aria-expanded",String(!drawer.hidden));
  const active=g.shortage>.05||!!g.safety||!!g.energyCrisis?.active||Boolean(g.agenda?.unread);
  activator.classList.toggle("vd-desk-alert-active",active);}
}
function uiDeskClick(ev){
 const key=ev.target.closest?.("[data-desk-toggle],[data-desk-local]");if(!key)return;
 const toggle=key.dataset.deskToggle,drawer=$("vd-desk-drawer");
 if(toggle&&drawer){
  const hidden=toggle==="close"||!drawer.hidden;
  if(!hidden)uiDeskDrawerOrigin=key;
  uiDeskDrawerState(drawer,hidden);
  if(hidden)uiDeskFocusDrawerOrigin();else drawer.querySelector("button")?.focus();
 }
 const local=key.dataset.deskLocal;
 if(local==="chia"&&/^\d+$/.test(key.dataset.id??"")){const dest=$("chia-farm-"+key.dataset.id);dest?.scrollIntoView({block:"start"});const h=dest?.querySelector("h3");if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}
 if(local==="archives"||local==="aids"){
  if(tab!=="projects"||pcPart(tab)!==(local==="aids"?"municipal":"files"))pcGoPart("projects",local==="aids"?"municipal":"files");
  requestAnimationFrame(()=>{
   const dest=document.querySelector(local==="aids"?"#vd-admin-collectivities .card":".energy-project-archive");
   if(dest?.matches("details"))dest.open=true;
   if(dest){dest.scrollIntoView({block:"nearest"});const next=dest.querySelector("summary,h2,h3");if(next){if(!next.matches("summary"))next.tabIndex=-1;next.focus({preventScroll:true});}}
  });
 }
}
if(typeof document!=="undefined")document.addEventListener("click",uiDeskClick);
