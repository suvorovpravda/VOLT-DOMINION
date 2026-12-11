// The native Fullscreen API must be called directly from a player's click.
const fullDisplay=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement);
const fullDisplayLabel=()=>fullDisplay()?"Quitter le plein écran":"Plein écran";
function fullDisplayNotify(){
 const enabled=fullDisplay();
 for(const button of document.querySelectorAll('[data-a="fullscreen"]')){
  button.textContent=fullDisplayLabel();button.setAttribute("aria-label",fullDisplayLabel());button.setAttribute("aria-pressed",String(enabled));
 }
}
async function toggleFullDisplay(){
 const root=document.documentElement;
 try{
  if(fullDisplay()){
   const exit=document.exitFullscreen??document.webkitExitFullscreen;
   if(!exit)throw Error("Fullscreen indisponible");
   await exit.call(document);
  }else{
   const request=root.requestFullscreen??root.webkitRequestFullscreen;
   if(!request)throw Error("Fullscreen indisponible");
   await request.call(root);
  }
  fullDisplayNotify();
 }catch{toast("Le navigateur a refusé le plein écran. Sur PC, essaie la touche F11.");}
}
document.addEventListener("fullscreenchange",fullDisplayNotify);
document.addEventListener("webkitfullscreenchange",fullDisplayNotify);

const voltReadingKey="volt-reading-size";
const voltReadingModes=new Set(["standard","comfort","large"]);
const voltReadingLabels={standard:["Standard","100 %"],comfort:["Confort","112,5 %"],large:["Grand texte","125 %"]};
function voltReadingControls(){
 const selected=document.documentElement?.dataset?.reading??"standard";
 return `<fieldset class="os-reading-settings"><legend>Taille du texte</legend><div class="os-size-options">${Object.entries(voltReadingLabels).map(([val,[name,size]])=>`<label><input type="radio" name="volt-reading-mode" value="${val}" ${selected===val?"checked":""}><span><strong>${name}</strong><small>${size}</small></span></label>`).join("")}</div><p class="meta">S’applique tout de suite à l’interface. Le choix reste enregistré dans ce navigateur.</p></fieldset>`;
}
function openVoltTextSettings(){
 if(typeof snapshot!=="undefined"&&snapshot?.game?.hq&&typeof hubScreen!=="undefined"&&hubScreen==="game"&&typeof workspaceGoto==="function"){if($("modal")?.open)$("modal").close();workspaceGoto("settings");return;}
 modal('<div class=label>PARAMÈTRES / LISIBILITÉ</div><h2>Taille du texte</h2>'+voltReadingControls()+'<div class=group>'+button("close","Terminer",'type="button"',"primary")+'</div>');
}
function applyVoltReading(mode,persist=false){
 if(!voltReadingModes.has(mode)||!document.documentElement?.dataset)return;
 document.documentElement.dataset.reading=mode;
 for(const radio of document.querySelectorAll('input[name="volt-reading-mode"]'))radio.checked=radio.value===mode;
 if(persist)try{localStorage.setItem(voltReadingKey,mode);}catch{}
}
{
 let saved;try{saved=localStorage.getItem(voltReadingKey);}catch{}
 applyVoltReading(voltReadingModes.has(saved)?saved:"standard");
}
const voltThemeKey="volt-appearance";
const voltThemes={mac:["Bureau macOS","Barre de menus et Dock accessibles même en jeu ; fenêtre à boutons colorés, panneaux vitrés."],ubuntu:["Bureau Ubuntu","Ambiance aubergine et accents orangés dans les postes ; panneaux plus denses et contrôles de fenêtre à droite sur le bureau."]};
function applyVoltAppearance(mode,persist=false){
 if(!Object.hasOwn(voltThemes,mode)||!document.documentElement?.dataset)return;
 document.documentElement.dataset.theme=mode;
 for(const radio of document.querySelectorAll('input[name="volt-appearance"]'))radio.checked=radio.value===mode;
 if(persist)try{localStorage.setItem(voltThemeKey,mode);}catch{}
}
{
 let saved;try{saved=localStorage.getItem(voltThemeKey);}catch{}
 applyVoltAppearance(Object.hasOwn(voltThemes,saved)?saved:"mac");
}
const voltMenuKey="volt-menu-placement";
const voltMenuPositions={top:["En haut","Barre compacte ; le menu s’ouvre sous le bouton."],left:["À gauche","Panneau permanent sur écran large."],right:["À droite","Panneau séparé du lanceur Ubuntu."]};
function applyVoltMenuPlacement(mode,persist=false){
 if(!Object.hasOwn(voltMenuPositions,mode)||!document.documentElement?.dataset)return;
 document.documentElement.dataset.menuPlacement=mode;
 for(const radio of document.querySelectorAll('input[name="volt-menu-placement"]'))radio.checked=radio.value===mode;
 if(persist)try{localStorage.setItem(voltMenuKey,mode);}catch{}
}
{
 let saved;try{saved=localStorage.getItem(voltMenuKey);}catch{}
 applyVoltMenuPlacement(Object.hasOwn(voltMenuPositions,saved)?saved:"top");
}
function voltMenuControls(){
 const active=document.documentElement.dataset.menuPlacement??"top";
 return `<fieldset class=os-reading-settings><legend>Position du menu du jeu</legend><div class=os-size-options>${Object.entries(voltMenuPositions).map(([key,[name,detail]])=>`<label><input type="radio" name="volt-menu-placement" value="${key}" ${key===active?"checked":""}><span><strong>${e(name)}</strong><small>${e(detail)}</small></span></label>`).join("")}</div></fieldset>`;
}
function openVoltAppearance(){
 if(typeof snapshot!=="undefined"&&snapshot?.game?.hq&&typeof hubScreen!=="undefined"&&hubScreen==="game"&&typeof workspaceGoto==="function"){
  if($("modal")?.open)$("modal").close();workspaceGoto("settings");return;
 }
 const active=document.documentElement.dataset.theme??"mac";
 modal('<div class=label>PARAMÈTRES / AFFICHAGE</div><h2>Apparence</h2><p>Le choix change le bureau, la navigation et les commandes de fenêtre, sans modifier la partie. Il reste enregistré dans ce navigateur.</p>'+
  '<fieldset class=appearance-options><legend>Choisir l’environnement</legend>'+Object.entries(voltThemes).map(([key,[label,detail]])=>
   `<label class="appearance-card appearance-${key}"><input name="volt-appearance" type="radio" value="${key}" ${key===active?"checked":""}><span class=appearance-swatch aria-hidden=true></span><span><strong>${e(label)}</strong><small>${e(detail)}</small></span></label>`).join("")+'</fieldset>'+voltReadingControls()+'<div class=group>'+button("close","Terminer",'type="button"',"primary")+'</div>');
}
document.addEventListener("change",ev=>{
 if(ev.target?.name==="volt-reading-mode")applyVoltReading(ev.target.value,true);
 if(ev.target?.name==="volt-appearance")applyVoltAppearance(ev.target.value,true);
 if(ev.target?.name==="volt-menu-placement")applyVoltMenuPlacement(ev.target.value,true);
});
document.addEventListener("keydown",ev=>{
 const panel=ev.target?.closest?.("#volt-system-menu[open]");
 if(panel&&ev.key==="Escape"){ev.preventDefault();ev.stopImmediatePropagation();panel.open=false;panel.querySelector("summary")?.focus();}
},true);
document.addEventListener("click",ev=>{
 const panel=document.getElementById?.("volt-system-menu");
 if(panel?.open&&(!panel.contains(ev.target)||ev.target.closest?.("[data-a]")))panel.open=false;
 if(ev.target?.closest?.("#volt-adviser-jump")){
  const aid=document.querySelector("#agency-panel .station"),fold=aid?.querySelector('[data-a="station-fold"]');
  if(fold?.getAttribute("aria-expanded")==="false")fold.click();
  aid?.scrollIntoView({block:"center"});
  (fold??aid?.querySelector("button"))?.focus({preventScroll:true});
 }
},true);

function vdMaxAmount(field,rule){
 const g=snapshot?.game,u=snapshot?.ui;
 let cap=field.max===""?NaN:Number(field.max);
 if(rule==="draw")cap=u?.credit?.available??cap;
 else if(rule==="credit-request")cap=Math.min(15000,u?.credit?.room??cap);
 else if(rule==="credit-equity")cap=Math.min(15000,(g?.cash??0)-40-Number(field.form?.elements.namedItem("reserve")?.value??0));
 else if(rule==="project-credit")cap=u?.projects?.find(p=>p.seq===Number(field.dataset.project))?.capital?.creditAvailable??cap;
 else if(rule==="opa")cap=Math.min(500000,(g?.cash??0)-350);
 else if(rule==="bid")cap=Math.min(99999,g?.cash??0);
 const min=field.min===""?0:Number(field.min);
 return Number.isFinite(cap)&&Math.floor(cap)>=min?Math.floor(cap):null;
}
function voltMaxButton(id,rule){
 return button("field-maximum","Max",`type="button" data-max-target="${e(id)}" data-max-rule="${e(rule)}" title="Remplir avec le maximum autorisé"`,"ghost");
}
function onVoltAmountMax(ev){
 const click=ev.target?.closest?.('[data-a="field-maximum"]');
 if(!click)return;
 ev.preventDefault();ev.stopImmediatePropagation();
 const field=document.getElementById(click.dataset.maxTarget);
 if(!field||field.disabled)return;
 const max=vdMaxAmount(field,click.dataset.maxRule);
 if(max==null){toast("Aucun montant autorisé pour le moment. Vérifie le plafond ou la trésorerie.");return;}
 field.max=String(max);field.value=String(max);
 field.dispatchEvent(new Event("input",{bubbles:true}));
 field.dispatchEvent(new Event("change",{bubbles:true}));
 field.focus();
}
document.addEventListener("click",onVoltAmountMax,true);
