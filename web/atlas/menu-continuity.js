// Remember interaction state across server snapshots, not the rendering defaults.
const voltMenuAttrs=["data-menu-key","data-live-details","data-dossier-express","data-city-detail","name"];
const voltMenuRoots=["viewpanel","agency-panel","pc-mining-alert","briefpanel","vd-work-inspector","vd-work-toolbar","vd-work-sections"];
function voltMenuIdentity(d){
 const owner=voltMenuAttrs.slice(0,-1).map(k=>d.getAttribute(k)).find(v=>v);
 if(d.id||owner)return "id:"+(d.id||owner);
 const summary=d.querySelector(":scope > summary");
 const label=(summary?.textContent??"").replace(/^\s*\d+\s+(?=(?:autre|élément|ligne|dossier|lot))/i,"").replace(/\s+/g," ").trim();
 const parent=d.parentElement?.closest("details");
 return JSON.stringify([parent?voltMenuIdentity(parent):d.parentElement?.closest("[id]")?.id??"",d.getAttribute("name"),summary?.getAttribute?.("aria-label")??label]);
}
function voltMenuEntries(doc){
 const groups=doc.getElementById("viewpanel")?voltMenuRoots:["game",...voltMenuRoots];
 const found=new Map();
 for(const id of groups){
  const root=doc.getElementById(id);if(!root)continue;
  const seen=new Map();
  for(const d of root.querySelectorAll("details")){
   const stem=voltMenuIdentity(d), index=seen.get(stem)??0;
   seen.set(stem,index+1);found.set(JSON.stringify([id,stem,index]),d);
  }
 }
 return found;
}
function voltMenuCapture(doc){
 const found=voltMenuEntries(doc), focused=doc.activeElement;
 const selected=focused?.closest?.("summary"), target=selected?.closest("details");
 const states=new Map();let anchor=null,focusKey=null;
 for(const [key,d] of found){
  states.set(key,d.open);
  if(d===target)focusKey=key;
  if(!d.open&&d!==target)continue;
  const r=d.querySelector(":scope > summary")?.getBoundingClientRect();
  if(r&&r.bottom>0&&r.top<doc.defaultView?.innerHeight&&(d===target||!anchor))anchor={key,top:r.top};
 }
 return {states,focusKey,selected,anchor};
}
function voltMenuRestore(doc,saved){
 if(!saved.states.size)return;
 const found=voltMenuEntries(doc);
 for(const [key,d] of found)if(saved.states.has(key)&&d.open!==saved.states.get(key))d.open=saved.states.get(key);
 const summary=key=>found.get(key)?.querySelector(":scope > summary");
 if(saved.focusKey&&!saved.selected?.isConnected)summary(saved.focusKey)?.focus({preventScroll:true});
 if(saved.anchor){
  const r=summary(saved.anchor.key)?.getBoundingClientRect(), diff=(r?.top??saved.anchor.top)-saved.anchor.top;
  if(Math.abs(diff)>2&&Math.abs(diff)<(doc.defaultView?.innerHeight??0))doc.defaultView?.scrollBy(0,diff);
 }
}
let voltLivePointer=null,voltLiveKey=null,voltLastMenuScope=null;
const voltMenuInteraction=()=>voltLivePointer!==null||voltLiveKey!==null;
function voltMountMenuContinuity(doc,win){
 const selector="#game,#vd-work-toolbar,#vd-work-inspector,#pc-mining-alert";
 const control=el=>el?.closest?.("button,summary,a[href],select,input,textarea,[role=button]")?.closest(selector);
 const clear=()=>{voltLivePointer=null;voltLiveKey=null;};
 doc.addEventListener("pointerdown",ev=>{if(ev.button===0&&control(ev.target))voltLivePointer=ev.pointerId;},true);
 doc.addEventListener("pointerup",ev=>{if(voltLivePointer===ev.pointerId)setTimeout(()=>{if(voltLivePointer===ev.pointerId)voltLivePointer=null;},0);},true);
 doc.addEventListener("pointercancel",ev=>{if(voltLivePointer===ev.pointerId)voltLivePointer=null;},true);
 doc.addEventListener("keydown",ev=>{if((ev.code==="Space"||ev.code==="Enter"||ev.code==="NumpadEnter")&&control(ev.target))voltLiveKey=ev.code;},true);
 doc.addEventListener("keyup",ev=>{if(voltLiveKey===ev.code)setTimeout(()=>{if(voltLiveKey===ev.code)voltLiveKey=null;},0);},true);
 doc.addEventListener("visibilitychange",()=>{if(doc.hidden)clear();});
 win.addEventListener("blur",clear);
}
