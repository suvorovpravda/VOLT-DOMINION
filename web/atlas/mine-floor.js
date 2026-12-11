/* The diagram uses only the groups and placement cells returned by the game server. */
const mineFloorState=new Map();
const mineFloorEscape=x=>String(x??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const mineFloorReceives=kind=>kind==="rack";
const mineFloorKinds={aisle:"Circulation",service:"Maintenance",blocked:"Indisponible",door:"Accès",power:"Alimentation",cooling:"Refroidissement"};
const mineFloorId=n=>Number.isSafeInteger(n)&&n>=0;
const mineFloorCount=n=>n+" "+(n===1?"machine":"machines");
function mineFloor(g,lot){
 if(!lot||!mineFloorId(lot.id))return "";
 const p=lot.floor;
 if(!p)return `<section class="mine-floor mine-floor--hosted" aria-label="Implantation"><div><p class=mine-floor-kicker>IMPLANTATION / HÉBERGEMENT</p><h3>Matériel chez l’hébergeur</h3><p>Le prestataire gère les emplacements. Ce lot ne peut pas être déplacé depuis ton hangar.</p></div></section>`;
 const all=p.units??[],cells=p.cells??[],ready=p.ready===true,esc=mineFloorEscape;
 const groups=all.filter(q=>mineFloorId(q.id)&&mineFloorId(q.cell)&&Number.isSafeInteger(q.count)&&q.count>0);
 const places=cells.filter(c=>mineFloorId(c.id));
 const count=groups.reduce((sum,x)=>sum+x.count,0);
 const byCell=new Map(groups.map(q=>[q.cell,q]));
 const vacant=places.filter(c=>!byCell.has(c.id)&&mineFloorReceives(c.kind)).length;
 const defaultNote=ready?"Clique sur une place libre pour choisir quoi y mettre, ou glisse un groupe sur la case.":"Implantation indisponible pour ce lot.";
 const plan=places.map(c=>{
  const q=byCell.get(c.id),fixed=!q&&!mineFloorReceives(c.kind),name=esc(c.label??("Emplacement "+c.id));
  if(q)return `<button type=button class="mine-floor-cell is-installed" data-floor-pick="${q.id}" data-floor-group-count="${q.count}" data-floor-group-name="${esc("Groupe "+q.id+" · "+mineFloorCount(q.count))}" aria-pressed="false" aria-label="${name}, groupe ${q.id}, ${mineFloorCount(q.count)}" draggable="${ready}"${ready?"":" disabled"}><span class=mine-floor-cell-name>${name}</span><span class=mine-floor-machine aria-hidden=true></span><b>Groupe ${q.id}</b><small>${mineFloorCount(q.count)}</small></button>`;
  if(fixed)return `<div class="mine-floor-cell is-fixed"><span class=mine-floor-cell-name>${name}</span><span class=mine-floor-fixed-symbol aria-hidden=true>◇</span><small>${esc(Object.hasOwn(mineFloorKinds,c.kind)?mineFloorKinds[c.kind]:"Zone réservée")}</small></div>`;
  return `<button type=button class="mine-floor-cell is-empty" data-floor-drop="${c.id}" data-floor-cell-name="${name}" aria-label="${name}, choisir un groupe ou ouvrir les options"${ready?"":" disabled"}><span class=mine-floor-cell-name>${name}</span><span class=mine-floor-plus aria-hidden=true>+</span><small>Ouvrir les options</small></button>`;
 }).join("");
 return `<section class="mine-floor${ready?"":" is-read-only"}" data-mine-floor="${lot.id}" data-floor-ready="${ready}" data-floor-help="${esc(defaultNote)}" aria-label="Implantation du lot ${lot.id}"><header class=mine-floor-head><div><p class=mine-floor-kicker>PLAN DU HANGAR / LOT ${lot.id}</p><h3>Implantation du matériel</h3><p>Chaque case occupée contient un groupe de machines de ce lot.</p></div><div class=mine-floor-indicators><span><b>${count}</b> ${count===1?"machine":"machines"}</span><span><b>${vacant}</b> ${vacant===1?"place libre":"places libres"}</span></div></header>
 <div class=mine-floor-instruction>${typeof voltModelAction==="function"?voltModelAction("mining","Voir le centre en 3D"):""}<p data-floor-message role=status aria-live=polite>${esc(ready?defaultNote:p.reason||defaultNote)}</p><button type=button class="btn ghost" data-floor-clear hidden>Annuler la sélection</button></div>
 <div class=mine-floor-blueprint><div class=mine-floor-plan-label><span>PLAN 2D · EMPLACEMENTS</span><span aria-hidden=true>← ZONE TECHNIQUE →</span></div><div class=mine-floor-cells>${plan||"<p>Aucun emplacement n’est disponible pour ce lot.</p>"}</div></div>
 <div data-floor-inspect hidden></div>
 <footer class=mine-floor-legend><span><i class=mine-floor-dot-on></i>Groupe installé</span><span><i class=mine-floor-dot-free></i>Emplacement libre</span><span><i class=mine-floor-dot-fixed></i>Zone réservée</span></footer></section>`;
}
const mineFloorRoot=el=>el?.closest?.("[data-mine-floor]");
function mineFloorPaint(root,announce=true){
 const moving=root.dataset.floorReady==="true";
 const raw=mineFloorState.get(root.dataset.mineFloor);
 const picked=moving&&raw!=null?root.querySelector(`[data-floor-pick="${raw}"]`):null;
 if(!picked&&raw!=null)mineFloorState.delete(root.dataset.mineFloor);
 root.classList.toggle("is-selecting",!!picked);
 for(const box of root.querySelectorAll("[data-floor-pick]"))box.setAttribute("aria-pressed",box===picked?"true":"false");
 for(const box of root.querySelectorAll("[data-floor-drop]")){
  box.classList.toggle("is-ready-target",!!picked);
  const label=box.querySelector("small");if(label)label.textContent=picked?"Déplacer ici":"Ouvrir les options";
 }
 const clear=root.querySelector("[data-floor-clear]");
 if(clear)clear.hidden=!picked;
 if(typeof mineFloorInspect==="function")mineFloorInspect(root,picked?Number(picked.dataset.floorPick):null);
 const message=root.querySelector("[data-floor-message]");
 if(moving&&message&&announce){
  const label=picked?picked.dataset.floorGroupName+" sélectionné. Choisis sa nouvelle place.":root.dataset.floorHelp;
  if(message.textContent!==label)message.textContent=label;
 }
}
let mineFloorDrag=null;
function mineFloorDestination(root,target){
 const lot=Number(root.dataset.mineFloor),group=mineFloorState.get(root.dataset.mineFloor),cell=Number(target.dataset.floorDrop);
 if(root.dataset.floorReady!=="true"||target.disabled||!mineFloorId(lot)||!mineFloorId(cell))return;
 if(group==null){if(typeof mineFloorChoose==="function")mineFloorChoose(lot,cell);return;}
 if(!mineFloorId(group))return;
 if(!root.querySelector(`[data-floor-pick="${group}"]`)||typeof mineFloorReview!=="function")return;
 mineFloorState.delete(root.dataset.mineFloor);mineFloorDrag=null;mineFloorPaint(root);
 mineFloorReview(lot,group,cell);
}
if(typeof document!=="undefined"){
 document.addEventListener("click",ev=>{
  const target=ev.target.closest?.("[data-floor-pick],[data-floor-drop],[data-floor-clear]"),root=mineFloorRoot(target);
  if(!root||target.disabled||root.dataset.floorReady!=="true")return;
  if(target.hasAttribute("data-floor-pick")){
   const group=Number(target.dataset.floorPick);
   if(!mineFloorId(group))return;
   if(mineFloorState.get(root.dataset.mineFloor)===group)mineFloorState.delete(root.dataset.mineFloor);
   else mineFloorState.set(root.dataset.mineFloor,group);
   mineFloorPaint(root);return;
  }
  if(target.hasAttribute("data-floor-clear")){
   const selected=root.querySelector('[data-floor-pick][aria-pressed="true"]');
   mineFloorState.delete(root.dataset.mineFloor);mineFloorPaint(root);selected?.focus();return;
  }
  mineFloorDestination(root,target);
 });
 document.addEventListener("dragstart",ev=>{
  const target=ev.target.closest?.("[data-floor-pick]"),root=mineFloorRoot(target);
  if(!root||target.disabled||root.dataset.floorReady!=="true"||!ev.dataTransfer)return;
  const group=Number(target.dataset.floorPick);
  if(!mineFloorId(group))return;
  mineFloorDrag={lot:root.dataset.mineFloor,group};
  mineFloorState.set(root.dataset.mineFloor,group);mineFloorPaint(root);
  ev.dataTransfer.effectAllowed="move";ev.dataTransfer.setData("text/plain","volt-lot-"+mineFloorDrag.lot);
 });
 document.addEventListener("dragover",ev=>{
  const target=ev.target.closest?.("[data-floor-drop]"),root=mineFloorRoot(target);
  if(!root||!mineFloorDrag||root.dataset.mineFloor!==mineFloorDrag.lot||root.dataset.floorReady!=="true"||target.disabled)return;
  ev.preventDefault();if(ev.dataTransfer)ev.dataTransfer.dropEffect="move";target.classList.add("is-drop-target");
 });
 document.addEventListener("dragleave",ev=>ev.target.closest?.("[data-floor-drop]")?.classList.remove("is-drop-target"));
 document.addEventListener("drop",ev=>{
  const target=ev.target.closest?.("[data-floor-drop]"),root=mineFloorRoot(target);
  if(!root||!mineFloorDrag||root.dataset.mineFloor!==mineFloorDrag.lot)return;
  ev.preventDefault();target.classList.remove("is-drop-target");mineFloorDestination(root,target);
 });
 document.addEventListener("dragend",()=>{
  mineFloorDrag=null;for(const el of document.querySelectorAll(".mine-floor .is-drop-target"))el.classList.remove("is-drop-target");
 });
 if(typeof MutationObserver!=="undefined"){
  const keepSelection=changes=>{
   if(!mineFloorState.size)return;
   const roots=new Set();
   for(const change of changes)for(const node of change.addedNodes){
    if(node.nodeType!==1)continue;
    if(node.matches("[data-mine-floor]"))roots.add(node);
    for(const root of node.querySelectorAll("[data-mine-floor]"))roots.add(root);
   }
   for(const root of roots)if(root.isConnected&&mineFloorState.has(root.dataset.mineFloor))mineFloorPaint(root);
  };
  new MutationObserver(keepSelection).observe(document.documentElement,{childList:true,subtree:true});
 }
}
