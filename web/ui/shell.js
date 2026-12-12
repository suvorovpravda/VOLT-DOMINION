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
  '</div><button type=button data-os=launcher aria-controls=os-launch aria-expanded=false>Spotlight <kbd>⌘K / Ctrl+K</kbd></button></div>';
}
function uiShellRefresh(g,view){
 if(!uiVisibleShell()||!g?.hq)return;
 const module=uiShellCurrent(view,pcPart(view),pcDirectory),app=uiRegistry.app(module?.appId??"home");
 document.documentElement.dataset.uiTheme=app.theme;
 const pane=$("viewpanel");if(pane){pane.dataset.uiTheme=app.theme;pane.dataset.uiApp=app.id;}
 const bar=$("vd-work-toolbar"),tabs=$("vd-work-sections");
 if(bar)uiPatchMarkup(bar,uiShellSpeed(g));
 if(tabs)uiPatchMarkup(tabs,uiShellTabsMarkup(app.id,module?.id));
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
