// Search exposes no additional data: it indexes the current authenticated snapshot and route names.
const workspaceSpotlightRoutes=[
 ["Vue d’ensemble","Tableau de bord, trésorerie, alertes","overview",null,"accueil entreprise comptes"],
 ["Réglages du jeu","Thème, Dock, rappels et lisibilité","settings",null,"paramètres macos ubuntu texte apparence animations contraste"],
 ["Console opérateur","Contrôler la connexion, la sécurité et la sauvegarde","operator",null,"administrateur mode admin poste operateur connexion export"],
 ["Agenda et calendrier","Rappels, travaux, dossiers et échéances","agenda",null,"rappel retard urgence calendrier échéance chantier"],
 ["Atlas et secteurs","Carte, concessions, sites et implantation","map",null,"europe carte france siège"],
 ["Conduite du réseau","Production, demande et incidents","ops",null,"alerte puissance coupure réseau"],
 ["Bourse de l’énergie","Prix de zone et approvisionnement","fuels",null,"cotation électricité gaz pétrole carburant"],
 ["Atelier de minage","Lots, salles et consommation","mining","fleet","minage salle matériel ferme"],
 ["Minage · Nouveau lot","Configuration et devis des machines","mining","configure","cpu asic randomx surcadence chiffrage"],
 ["Minage · Implantations","Hangars, projets et permis municipaux","mining","sites","entrepôt site terrain dépôt madrid"],
 ["Minage · Portefeuille","Production, soldes et règlements","mining","wallet","jetons minés actifs crypto"],
 ["Dossiers de construction","Financement, permis et travaux","projects",null,"chantier dossier mairie projet"],
 ["Bourse des sociétés","Cours, participations, fusions et OPA","rivals",null,"actions bourse titres rachat"],
 ["Carnet d’engagements","Prévision de trésorerie, échéances et point bas à J+30","market","statement","cash caisse tension runway releve prévision"],
 ["Banque et crédits","Financements, garanties, compte entreprise","market","credit","banque dette prêt nantissement"],
 ["Banque · Garanties crypto","Évaluer la garantie du portefeuille","market","collateral","nantissement actif numérique jetons"],
 ["Dépôts et livraisons","Approvisionnement physique en combustibles","fuels","depot","dépôt gaz diesel fioul livraison"],
 ["Lignes et raccordements","Liaisons électriques du groupe","connections",null,"connexion câble poste électrique"],
 ["Parc et installations","Équipements, exploitation et maintenance","plant",null,"centrale éolienne solaire nucléaire turbine"],
 ["Appels d’offres","Missions et marchés publics","tenders",null,"missions contrat état collectivités"],
 ["Arène · Veille concurrentielle","Entreprises et annonces dans l’Arène","arena","intelligence","concurrents société comparatif"],
 ["Plateformes crypto","Cours et opérateurs du marché","cryptomarket",null,"crypto prix bitcon monéra"],
 ["Quotas CO₂","Registre des émissions","carbon",null,"carbone co2 émissions pollution"],
 ["Journaux de campagne","Historique des actions et incidents","log",null,"logs événements sécurité"],
 ["Guide et tutoriel","Revoir les étapes clés de la campagne","guide",null,"aide tutoriel apprentissage"],
 ["Wiki interne","Notions et règles du jeu","wiki",null,"documentation aide"],
].map(([label,detail,view,part,tags])=>({label,detail,view,part,tags,kind:"route",id:null}));
const workspaceSpotlightEscape=s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
function workspaceSpotlightFold(text){
 return String(text??"").normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("fr").replace(/œ/g,"oe").replace(/æ/g,"ae")
  .replace(/(\d)[.,]0+(?=\D|$)/g,"$1").replace(/(\d)(\p{L})/gu,"$1 $2").replace(/(\p{L})(\d)/gu,"$1 $2")
  .replace(/[^\p{L}\p{N}]+/gu," ").trim();
}
const workspaceSpotlightStop=new Set(["a","de","des","du","le","la","les","un","une","et","au","aux","en"]);
function workspaceSpotlightFind(raw,index,known,limit=12){
 const phrase=workspaceSpotlightFold(String(raw??"").slice(0,128));
 const terms=phrase.split(" ").filter(x=>x&&!workspaceSpotlightStop.has(x));
 const measurements=Array.from(phrase.matchAll(/(?:^| )(\d+) (mw|kw|w|mwh|kwh)(?= |$)/g),x=>x[1]+" "+x[2]);
 const lot=phrase.match(/(?:^| )lot (\d+)(?= |$)/)?.[1];
 const list=[],seen=new Set();
 const items=Array.isArray(index)?index.slice(0,500):[];
 for(const item of [...workspaceSpotlightRoutes,...items]){
  if(!item||typeof item.view!=="string"||!Object.hasOwn(known,item.view)||typeof item.label!=="string"||!item.label.trim())continue;
  if(item.kind!=="route"&&(typeof item.kind!=="string"||!item.kind||!(typeof item.id==="string"&&item.id.length<=100||Number.isSafeInteger(item.id))))continue;
  const r={kind:item.kind,id:item.id,view:item.view,part:typeof item.part==="string"?item.part:null,label:item.label.slice(0,120),detail:typeof item.detail==="string"?item.detail.slice(0,220):"",tags:typeof item.tags==="string"?item.tags.slice(0,160):""};
  const key=JSON.stringify([r.view,r.part,r.kind,r.id]);
  if(seen.has(key))continue;seen.add(key);
  const name=workspaceSpotlightFold(r.label), summary=workspaceSpotlightFold(r.detail), where=workspaceSpotlightFold(r.detail+" "+r.tags+" "+r.kind+" "+(r.id??"")), all=(name+" "+where).split(" ");
  const plain=" "+name+" "+summary+" ";
  if(measurements.some(x=>!plain.includes(" "+x+" ")))continue;
  if(lot&&!plain.includes(" lot "+lot+" ")&&!(r.kind==="lot"&&String(r.id)===lot))continue;
  const matches=(word,hay)=>/^\d+$/.test(word)?hay.includes(word):hay.some(x=>x.includes(word)||word.length>4&&word.endsWith("s")&&x.includes(word.slice(0,-1)));
  if(!terms.every(term=>matches(term,all)))continue;
  const score=!terms.length?0:(name===phrase?70:name.startsWith(phrase)?44:name.includes(phrase)?25:0)
   +terms.reduce((n,t)=>n+(matches(t,name.split(" "))?8:2),0)+(r.kind==="route"?0:4);
  list.push({r,score});
 }
 return list.sort((a,b)=>b.score-a.score).slice(0,limit).map(x=>x.r);
}
function workspaceSpotlightOpen(){
 if(typeof active==="undefined"||!active||!snapshot?.game?.hq||typeof workspaceGoto!=="function")return false;
 const dialog=$("modal");
 if(!dialog||dialog.open)return false;
 const before=document.activeElement, escape=workspaceSpotlightEscape;
 modal('<section class=workspace-spotlight aria-labelledby=workspace-spotlight-title><header class=workspace-spotlight-head><div><p class=label>ACCÈS DIRECT / VOLT DOMINION</p><h2 id=workspace-spotlight-title>Rechercher dans la campagne</h2></div><button type=button class="btn ghost" data-workspace-spotlight-close aria-label="Fermer la recherche">Fermer <kbd>Échap</kbd></button></header>'+
 '<label for=workspace-spotlight-query>Un écran, un site, un équipement ou un dossier</label><input id=workspace-spotlight-query type=search role=combobox autocomplete=off spellcheck=false aria-autocomplete=list aria-controls=workspace-spotlight-list aria-expanded=true placeholder="Ex. : 0 MW, Sélène, Aix, siège, lot 5">'+
 '<p id=workspace-spotlight-status class=meta role=status aria-live=polite></p><div id=workspace-spotlight-list class=workspace-spotlight-results role=listbox aria-label="Résultats de la recherche"></div><p class="meta workspace-spotlight-hint"><kbd>↑</kbd> <kbd>↓</kbd> parcourir · <kbd>Entrée</kbd> ouvrir · <kbd>Échap</kbd> fermer</p></section>');
 const input=dialog.querySelector("#workspace-spotlight-query"), output=dialog.querySelector("#workspace-spotlight-list"), status=dialog.querySelector("#workspace-spotlight-status"), close=dialog.querySelector("[data-workspace-spotlight-close]");
 // This label only names the modal during Spotlight, not other dialogs.
 const pastLabel=dialog.getAttribute("aria-labelledby");
 dialog.setAttribute("aria-labelledby","workspace-spotlight-title");
 let rows=[], cursor=0, jump=null;
 function select(next,scroll=false){
  if(!rows.length){input.removeAttribute("aria-activedescendant");return;}
  cursor=(next+rows.length)%rows.length;
  const results=output.querySelectorAll("[role=option]");
  results.forEach((item,i)=>item.setAttribute("aria-selected",String(i===cursor)));
  input.setAttribute("aria-activedescendant",results[cursor].id);
  if(scroll)results[cursor].scrollIntoView?.({block:"nearest"});
 }
 function render(){
  rows=workspaceSpotlightFind(input.value,snapshot?.game?.commandBar?.index,views);cursor=0;
  output.innerHTML=rows.map((r,i)=>`<div id=workspace-spotlight-opt-${i} class=workspace-spotlight-option data-spotlight-index="${i}" role=option aria-selected="false"><strong>${escape(r.label)}</strong>${r.detail?`<small>${escape(r.detail)}</small>`:""}</div>`).join("");
  status.textContent=rows.length?(input.value.trim()?rows.length+" résultat"+(rows.length>1?"s affichés.":" affiché."):"Accès rapides. Saisis un mot pour rechercher dans ta partie."):"Aucun résultat. Essaie un autre terme.";
  select(0);
 }
 function enter(index){if(!rows[index])return;jump=rows[index];dialog.close();}
 dialog.addEventListener("close",()=>{
  if(pastLabel==null)dialog.removeAttribute("aria-labelledby");else dialog.setAttribute("aria-labelledby",pastLabel);
  if(jump)workspaceGoto(jump.view,jump.part,jump.kind,jump.id);
  else if(before?.isConnected)before.focus({preventScroll:true});
 },{once:true});
 input.addEventListener("input",render);
 input.addEventListener("keydown",ev=>{
  if(ev.isComposing)return;
  if(ev.key==="ArrowDown"||ev.key==="ArrowUp"){ev.preventDefault();select(cursor+(ev.key==="ArrowDown"?1:-1),true);}
  else if(ev.key==="Enter"){ev.preventDefault();enter(cursor);}
  else if(ev.key==="Escape"){ev.preventDefault();dialog.close();}
 });
 output.addEventListener("click",ev=>{
  const hit=ev.target.closest?.("[data-spotlight-index]");
  if(hit)enter(Number(hit.dataset.spotlightIndex));
 });
 close.addEventListener("click",()=>dialog.close());
 render();input.focus({preventScroll:true});return true;
}
if(typeof document!=="undefined")document.addEventListener("keydown",ev=>{
 if(typeof uiVisibleShell==="function"&&uiVisibleShell())return;
 if(ev.defaultPrevented||ev.isComposing||ev.repeat||ev.shiftKey||ev.altKey||!(ev.metaKey||ev.ctrlKey)||ev.key.toLocaleLowerCase()!=="k")return;
 const dialog=$("modal");
 if(dialog?.open&&dialog.querySelector(".workspace-spotlight")){
  ev.preventDefault();dialog.querySelector("#workspace-spotlight-query")?.focus();return;
 }
 if(workspaceSpotlightOpen())ev.preventDefault();
},true);
