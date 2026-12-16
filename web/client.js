"use strict";
const $=id=>document.getElementById(id);
const e=x=>String(x??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const f=(n,d=1)=>new Intl.NumberFormat("fr-FR",{maximumFractionDigits:d}).format(n);
const unit=(n,u,d=1)=>n==null?"—":f(n,d)+" "+u;
const money=n=>Math.abs(n)>=1000?unit(n/1000,"M€",2):unit(n,"k€",1);
const time=c=>"J"+c.day+" · "+String(c.hourInt).padStart(2,"0")+":"+String(c.minute).padStart(2,"0");
const when=ms=>new Intl.DateTimeFormat("fr-FR",{dateStyle:"short",timeStyle:"short",timeZone:"Europe/Paris"}).format(ms);
const views={overview:"Accueil",map:"Atlas",offshore:"Atlas maritime",upstream:"Amont combustibles",ops:"Conduite",plant:"Installations",connections:"Raccordements",projects:"Projets",market:"Banque",fuels:"Énergie",arena:"Arène",mining:"Minage",xchmarket:"Marché XCH",cryptomarket:"Crypto",rivals:"Actions",carbon:"CO₂",marketref:"Repères réels",powerdesk:"Contrats",tenders:"Appels d’offres",advisory:"Conseil",archive:"Archives",log:"Journaux",guide:"Tutoriel",wiki:"Wiki",sources:"Sources",agenda:"Agenda",operator:"Opérateur",settings:"Réglages"};
let voltOperatorCheck="",voltOperatorCheckBusy=false;
let tab="overview",zone=0,snapshot=null,busy=false,active=false,polling=false,lastSpeed=1,setupSeed=null,rotateSeed=null;
const button=(a,t,d="",cl="")=>`<button class="btn ${cl}" data-a="${a}" ${!/(?:^|\s)type\s*=/.test(d)?'type="button" ':""}${d}>${t}</button>`;
const row=(l,v)=>`<div class="row"><span>${l}</span><b>${v}</b></div>`;
const card=(title,body,label="")=>`<section class="card">${label?`<div class="label">${label}</div>`:""}<h2>${title}</h2>${body}</section>`;
const remain=(a,t)=>{const min=Math.max(0,Math.round((a-t)*5)),h=Math.floor(min/60);return h>=24?Math.floor(h/24)+" j"+(h%24?" "+h%24+" h":""):h>0?h+" h"+(min%60?" "+String(min%60).padStart(2,"0"):""):min+" min";};
const seedDisplay=x=>x.match(/.{4}/g).join(" ");
function qrMarkup(value){
 const issuer="VOLT DOMINION", label=encodeURIComponent(issuer+":Exploitant");
 const uri="otpauth://totp/"+label+"?secret="+value+"&issuer="+encodeURIComponent(issuer)+"&algorithm=SHA1&digits=6&period=30";
 let markup="";try{if(typeof qrcode==="function"){const qr=qrcode(0,"M");qr.addData(uri);qr.make();markup=qr.createSvgTag({cellSize:5,margin:20,scalable:true,alt:"QR à scanner dans ton authentificateur"});}}catch{}
 return `<div class="qr-setup">${markup}<details ${markup?"":"open"}><summary>Afficher la clé manuelle</summary><code>${e(seedDisplay(value))}</code><button class="btn ghost" type="button" data-a="copy-seed">Copier la clé sans espaces</button></details></div>`;
}
function seed(){const a="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>a[x&31]).join("");}
const pinInput='<label>Mot de passe ou ancien PIN<input name="pin" type="password" minlength="8" maxlength="256" required autocomplete="current-password"></label>';
const newPass=(name,label)=>`<label>${label}<input name="${name}" type="password" minlength="12" maxlength="256" required autocomplete="new-password"></label>`;
const passHelp='<p class="meta">Au moins 12 caractères, dont une majuscule (A–Z), un chiffre (0–9) et un caractère spécial, par exemple !, &amp; ou *.</p>';
const codeInput='<label>Code de l’authentificateur (6 chiffres)<input name="code" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="one-time-code"></label>';
// A native modal makes the rest of the document inert, regardless of z-index.
// Move the same stack into its top layer, and back on close without losing notices.
function voltNotificationsPlace(dialog=null){
 const host=$("volt-notifications");
 const target=dialog??document.body;
 if(host&&host.parentNode!==target)target.append(host);
}
function toast(message){
 const stack=$("toast");
 if(!stack||message==null||message==="")return;
 const text=String(message);
 if([...stack.children].some(n=>n.querySelector("[role=status]").textContent===text))return;
 const item=document.createElement("section"),status=document.createElement("div"),dismiss=document.createElement("button");
 item.className="volt-toast-card";status.setAttribute("role","status");
 dismiss.type="button";dismiss.className="volt-toast-dismiss";
 dismiss.setAttribute("aria-label","Fermer la notification");dismiss.textContent="×";
 let timer=0;
 const expire=()=>{
  if(item.matches(":hover,:focus-within")){timer=setTimeout(expire,1500);return;}
  item.remove();
 };
 dismiss.addEventListener("click",()=>{
  const hadFocus=document.activeElement===dismiss;
  const next=item.nextElementSibling??item.previousElementSibling;
  clearTimeout(timer);item.remove();
  if(hadFocus)(next?.querySelector("button")??$("modal")?.querySelector("button:not(.volt-toast-dismiss)")??$("os-window-bar"))?.focus({preventScroll:true});
 });
 item.append(status,dismiss);stack.prepend(item);status.textContent=text;
 while(stack.children.length>4){
  const oldest=[...stack.children].reverse().find(n=>!n.contains(document.activeElement));
  if(!oldest)break;
  oldest.remove();
 }
 timer=setTimeout(expire,9000);
}
let voltUpdatePending=null, voltVersionProbe=null, voltLastProbe=-Infinity;
const voltVersionValid=v=>/^[a-f0-9]{16}$/.test(v??"");
let voltServerBuild=null;
const voltLoadedBuild=()=>typeof VOLT_CLIENT_VERSION==="string"&&voltVersionValid(VOLT_CLIENT_VERSION)?VOLT_CLIENT_VERSION:null;
const voltEdition=()=>document.documentElement?.dataset?.voltEdition==="audit"?"Banc d’essai":"Campagne";
function voltReleaseStamp(){
 const build=voltLoadedBuild();
 if(!build)return;
 for(const el of document.querySelectorAll?.("[data-volt-build]")??[])el.textContent=" · "+voltEdition()+" · Version "+build.slice(0,8);
}
function voltReleaseHelp(){
 const root=document.documentElement?.dataset??{},build=voltLoadedBuild(),edition=voltEdition();
 const desktop=voltThemes[root.theme]?.[0]??"Bureau standard";
 const textSize=voltReadingLabels[root.reading]?.[1]??"100 %";
 const rowVersion=build?row("Version chargée dans cet onglet",e(build)):"";
 const server=voltServerBuild?row("Version du serveur au dernier contrôle",e(voltServerBuild)):"";
 return '<section class=tile><h3>Informations de version</h3>'+row("Édition",edition)+rowVersion+server+
   row("Bureau et taille du texte",e(desktop+" · "+textSize))+row("Largeur visible",(document.documentElement?.clientWidth??0)+" px CSS")+
   (build&&voltServerBuild&&build!==voltServerBuild?
    '<p class=warn>Le serveur a une version plus récente que l’onglet. Recharge avant de comparer les écrans.</p>':"")+
   '<p class=meta>Le numéro identifie cette version du jeu ; il ne contient aucune information sur ta sauvegarde.</p></section>';
}
const voltIgnoreKey="volt-update-ignored";
let voltIgnored=null;
try{voltIgnored=sessionStorage.getItem(voltIgnoreKey);}catch{}
function showVoltUpdate(){
 const notice=$("volt-update");if(notice)notice.hidden=!voltUpdatePending;
}
function dismissVoltUpdate(){
 if(voltUpdatePending){
  voltIgnored=voltUpdatePending;
  try{sessionStorage.setItem(voltIgnoreKey,voltIgnored);}catch{}
 }
 voltUpdatePending=null;showVoltUpdate();
}
function reloadVoltUpdate(){
 if(!voltUpdatePending)return;
 const url=new URL(location.href);
 url.searchParams.set("volt-actualiser",voltUpdatePending+"."+Date.now().toString(36));
 dismissVoltUpdate();location.assign(url.href);
}
function checkVoltVersion(remote){
 // The script itself is the active build; the document may have passed through an older cache.
 const current=typeof VOLT_CLIENT_VERSION==="string"?VOLT_CLIENT_VERSION:document.querySelector('meta[name="volt-version"]')?.content;
 if(!voltVersionValid(remote))return;
 voltServerBuild=remote;
 if(!voltVersionValid(current)||remote===current||remote===voltIgnored||remote===voltUpdatePending)return;
 if(voltVersionProbe)return voltVersionProbe;
 if(Date.now()-voltLastProbe<15000)return;
 voltLastProbe=Date.now();
 voltVersionProbe=(async()=>{
  try{
   const res=await fetch("/api/version?check="+voltLastProbe.toString(36),{cache:"no-store",credentials:"same-origin"});
   if(!res.ok)return;
   const {version}=await res.json();
   if(!voltVersionValid(version)||res.headers.get("X-Volt-Version")!==version)return;
   voltServerBuild=version;
   voltUpdatePending=version===current||version===voltIgnored?null:version;
   showVoltUpdate();
  }catch{}finally{voltVersionProbe=null;}
 })();
 return voltVersionProbe;
}
async function api(path,body,more={}){
 const init=body===undefined?{cache:"no-store"}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",...more};
 const r=await fetch(path,init);if(r.ok)void checkVoltVersion(r.headers.get("X-Volt-Version"));const x=await r.json().catch(()=>({ok:false,error:"Le service n’a pas répondu."}));return {...x,status:r.status};
}
let benchmarkRival=null, pcEntryPending=false, concessionJump=false;
document.addEventListener("click",ev=>{
 if(ev.target.closest("#volt-reload")&&!busy)reloadVoltUpdate();
 if(ev.target.closest("#volt-update-dismiss"))dismissVoltUpdate();
});
function authentication(isSetup){
 if(typeof scadaChartStop==="function")scadaChartStop();
 if(typeof atlasVectorStop==="function")atlasVectorStop();
 active=false;hubScreen="home";pcDirectory=null;pcMiningGuide=null;$("main").hidden=true;$("auth").hidden=false;
 if(isSetup)setupSeed??=seed();else setupSeed=null;
 const setup=isSetup?`<p>Dans ton appli d’authentification, choisis <b>Ajouter un compte</b> puis <b>Scanner un QR code</b>. Ensuite, saisis le code à six chiffres qu’elle affiche.</p>${qrMarkup(setupSeed)}<p><small>Ne partage ni le QR ni la clé. Il n’y a pas de récupération par e-mail.</small></p>`:"<p>Saisis ton mot de passe (ou ton ancien PIN) et le code à usage unique de ton application d’authentification.</p>";
 $("auth").innerHTML=authHeader+setup+`<form id="credentials" data-setup="${isSetup}">${isSetup?newPass("pin","Mot de passe personnel")+newPass("again","Confirme ton mot de passe")+passHelp:pinInput}${codeInput}<button class="btn primary" type="submit">${isSetup?"Valider et entrer":"Entrer dans le centre"}</button><p class="act-error" id="auth-error" role="status"></p></form>`;
}
async function boot(){
 voltDialogNewSession();
 try{
  const x=await api("/api/status");if(!x.ok){$("auth").innerHTML=authHeader+'<p class="act-error">Poste sécurisé indisponible. Recharge la page dans un instant.</p>';return;}
  if(x.authenticated){
   setupSeed=null;active=true;pcEntryPending=true;tab=pcViewAtLocation()??"overview";
   $("auth").innerHTML="";$("auth").hidden=true;$("main").hidden=false;navigation();await read(true);return;
  }
  authentication(x.setup);
 }catch{$("auth").innerHTML=authHeader+'<p class="act-error">Impossible de joindre le serveur. Recharge la page.</p>';}
}
function navigation(){
 osSync(snapshot?.game);
 const nav=$("nav");
 if($("main")?.dataset?.workspace==="on")return;
 const markup=pcNavigateMarkup(tab);
 if(nav.voltNavigation!==markup){nav.innerHTML=markup;nav.voltNavigation=markup;}
}
function alarms(g,u){
 const a=[];if(g.incident)a.push('<span class="chip warn">Interconnexion dégradée</span>');if(g.criticalLoss>.05)a.push('<span class="chip bad">Clients prioritaires touchés</span>');if(g.flex>.05)a.push('<span class="chip warn">Effacement '+unit(g.flex,"MW")+'</span>');if(g.shortage>.05)a.push('<span class="chip bad">Déficit '+unit(g.shortage,"MW")+'</span>');
 if(g.price<0)a.push('<span class="chip warn">Prix négatif</span>');else if(g.price>180)a.push('<span class="chip warn">Prix spot élevé</span>');
 if(g.cash<0)a.push('<span class="chip bad">Trésorerie négative</span>');
 if(u.zones?.some(q=>q.weather?.gust>=25))a.push('<span class="chip warn">Fortes rafales</span>');
 return a.join("")||'<span class="chip good">Aucune alerte immédiate</span>';
}
function header(g){return `<div id="vd-work-sections"></div><div id="post-room"></div><section id="vd-work-saves" hidden></section><section class="intro"><div><div class="label" id="archive-head"></div><h1 id="terminal-title">Poste de contrôle</h1><p id="subtitle"></p></div>${hubSpeedPanel(g)}</section>
<div class="statgrid">${[["Trésorerie","h-cash","cash"],["Production","h-prod","energy"],["Demande","h-demand","demand"],["Prix appliqué","h-spot","market"],["Horloge","h-clock","clock"]].map(([n,id,mark])=>`<section class="stat">${icon(mark)}<span class="label">${n}</span><strong id="${id}"></strong></section>`).join("")}</div><div class="group" id="alarms" style="margin:0 0 12px"></div><div id="briefpanel"></div><div id="nordhavn-accord"></div><div id="advisory-rail"></div><div id="agenda-rail"></div><div id="post-section-index"></div><div id="viewpanel"></div><div id="agency-panel"></div>`;}
function updateHud(g,u){
 const write=(id,t)=>{if($(id))$(id).textContent=t;};write("archive-head",g.archive?"Archives 2025 · "+g.archiveDate:"Provence · Simulation");
 write("subtitle",(g.rule==="solo"?"Entraînement guidé":"Campagne solo · IA")+" · "+e(g.level)+" · Groupe "+money(g.worth)+" · Demande couverte depuis le départ "+unit(g.cover,"%")+" · Parc "+unit(g.carbon,"gCO₂e/kWh",0));
 write("h-cash",money(g.cash));write("h-prod",unit(g.output,"MW"));write("h-demand",unit(g.demand,"MW"));write("h-spot",unit(g.price,"€/MWh",2));write("h-clock",time(g.clock));
 write("terminal-title",tab==="map"?"Atlas européen":tab==="overview"?"Accueil entreprise":views[tab]??"Poste de contrôle");
 write("speedlabel",g.safety?"Arrêt de sécurité":g.shift?"Veille d’exploitation":g.speed?"Horloge en marche · ×"+g.speed:"Horloge en pause");
 $("h-cash")?.classList.toggle("bad",g.cash<0);document.body.classList.toggle("paused",!g.speed);
 document.querySelectorAll('[data-a="speed"]').forEach(b=>{const sel=Number(b.dataset.k)===g.speed;b.classList.toggle("primary",sel);b.setAttribute("aria-pressed",sel);});
 $("alarms").innerHTML=alarms(g,u);
}
const loc=[[51,38],[31,63],[22,23],[74,71]], xy=[[408,190],[248,315],[176,115],[592,355]];
function terrain(zs){
 const path=[[2,0],[1,0],[0,3]].map(([a,b])=>{const[x,y]=xy[a],[ex,ey]=xy[b];return `<path d="M${x},${y} Q${(x+ex)/2},${(y+ey)/2-38} ${ex},${ey}" stroke="${zs[a].linked&&zs[b].linked?'#d8fa83':'#8baa9b'}" stroke-width="3" opacity=".8" fill="none" class="${zs[a].linked&&zs[b].linked?"flow":""}"/>`;}).join("");
 const contours=Array.from({length:10},(_,i)=>`<path d="M-25,${38+i*22} C150,${0+i*29} 199,${180-i*5} 365,${88+i*20} S640,${-40+i*21} 840,${31+i*30}"/>`).join("");
 return `<svg class="terrain" viewBox="0 0 800 500" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="l"><stop stop-color="#395746"/><stop offset="1" stop-color="#203628"/></linearGradient><pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" stroke="#90b99c" fill="none" opacity=".16"/></pattern></defs><rect width="800" height="500" fill="url(#l)"/><g stroke="#adcf9d" fill="none" opacity=".24">${contours}</g><path fill="#213f4b" stroke="#7ea69f" stroke-width="2" d="M0 400L45 380 78 394 104 365 149 363 183 386 223 373 250 402 282 414 319 405 352 426 396 401 430 422 457 415 500 434 525 419 562 431 615 418 641 390 677 405 709 385 743 388 771 369 800 377V500H0Z"/><path d="M211 270q40-52 60-13t-13 54q-23 23-38-4t-9-37Z" fill="#284c55" stroke="#698f88"/><path d="M134-10c90 101-26 115 45 191s-58 104-50 183" fill="none" stroke="#79a89e" stroke-width="4" opacity=".75"/><rect width="800" height="500" fill="url(#grid)"/><text x="34" y="42" fill="#d6e5ca" font-size="15" font-weight="700" font-family="monospace" letter-spacing="3">SECTEUR SUD</text><text x="43" y="461" fill="#91bfc9" font-size="15" font-family="monospace" letter-spacing="5">MÉDITERRANÉE</text>${path}</svg>`;
}
function mapView(g,u){
 const q=u.zones[zone]??u.zones[0];let action="";
 if(q.link)action="Raccordement dans "+remain(q.link,g.t);
 else if(q.linked)action=button("view","Gérer les installations",'data-v="plant"',"primary");
 else if(q.auction)action=e(q.auction.name)+" tient le secteur · réouverture dans "+remain(q.auction.at,g.t);
 else if(q.bid)action="Résultat dans "+remain(q.bid,g.t);
 else if(q.status==="À raccorder")action=button("view","Planifier le raccordement",'data-v="connections"',"primary");
 else action=`<label for="bidamount">Offre en k€ (minimum ${f(q.fee,0)})</label><div class=volt-field-max><input id="bidamount" type="number" step="1" min="${q.fee}" max="99999" value="${q.fee}" inputmode="numeric">${voltMaxButton("bidamount","bid")}</div>${button("bid","Déposer une offre",`data-z="${q.z}"`,"primary")}`;
 const chart=u.history.length?`<div class="chart" role="img" aria-label="Historique de couverture">${u.history.map(h=>`<i class="${h.c<99?"low":""}" style="height:${Math.max(3,Math.min(100,h.c))}%" title="${unit(h.c,"%")}"></i>`).join("")}</div>`:"<p class=muted>L’historique commence à la prochaine heure simulée.</p>";
 return `<div class="layout"><div class="stack"><section class="card mapcard"><div class="maphead"><div><div class="label">Carte schématique</div><h2>Réseau provençal</h2></div><span class="chip">${u.zones.filter(z=>z.linked).length} / 4 raccordées</span></div><div class="map">${terrain(u.zones)}${u.zones.map(z=>`<button data-a="zone" data-z="${z.z}" aria-pressed="${z.z===zone}" class="${z.linked?"live ":""}${z.z===zone?"sel":""}" style="left:${loc[z.z][0]}%;top:${loc[z.z][1]}%"><b>${e(z.name)}</b><span>${e(z.status)}</span></button>`).join("")}</div></section>${card("Continuité du service",chart,"Historique horaire")}</div><section class="stack">${card(e(q.name),`<p class="muted">${e(q.status)} · ${unit(q.d,"MW")} de référence</p>${action}`,"Zone sélectionnée")}${card("Conduite du réseau",row("Conditions locales",e(q.weather?.n??"—"))+row("Vent à 100 m",unit(q.weather?.wind,"m/s"))+row("Irradiance solaire",unit(q.weather?.ghi,"W/m²",0))+row("Rafales à 10 m",unit(q.weather?.gust,"m/s"))+row("Demande desservie",unit(g.coverage,"%"))+row("Import",unit(u.imported,"MW"))+row("Export",unit(u.spot,"MW"))+row("Écrêtement",unit(u.curtailed,"MW"))+row("Charge batterie",unit(u.charge,"MWh"))+row("Minage",unit(u.mining,"MW")))}</section></div>`;
}
function plantPilotNotice(asset,mission){
 if(!mission||mission.asset!==asset.id||mission.stage==="online")return null;
 const step=mission.steps?.find(s=>s.k==="commission"),go=step&&!step.reason;
 return {status:go?"Autorisé · à mettre en service":mission.stage==="licensed"?"Mise en service momentanément indisponible":"Contrôles ou démarches en cours",
  note:step?.reason|| (go?"L’autorisation a été délivrée. La mise en service se confirme dans le dossier d’État, pas depuis le bouton de démarrage du Parc.":"Suis l’étape restante et ses conditions dans le dossier d’État."),
  action:button("view","Ouvrir le dossier d’État VD-N24",'data-v="tenders"',"primary")};
}
function plantView(g,u){
 if(!u.owned.some(x=>x.z===zone))zone=0;
 const pts=u.plants.map(x=>{
  const wait=x.inspection?.until>g.t?x.inspection.until:x.readyAt>g.t?x.readyAt:x.repairUntil>g.t?x.repairUntil:!x.wired&&x.wireAt>g.t?x.wireAt:0;
  const pilot=plantPilotNotice(x,u.nuclearCampaign);
  const status=pilot?.status??(x.inspection?"Sous contrôle · "+remain(wait,g.t):x.readyAt>g.t?"En construction · "+projectDeadline(wait,g.t):x.needsHighVoltage?"Chantier livré · haute tension requise":!x.linked?"Secteur non raccordé":x.needsWire?"Chantier livré · à raccorder":wait?"Indisponible · "+remain(wait,g.t):x.on?"En service":x.diagnosis?.key==="inspection-restart"?"Contrôle clos · à redémarrer":"Raccordée · à l’arrêt");
  const action=pilot?.action??(x.needsHighVoltage&&x.readyAt<=g.t&&!x.inspection?button("view","Préparer la liaison haute tension",'data-v="connections"',"primary"):x.needsWire&&x.readyAt<=g.t?(x.linked?button("line-wire-review","Voir le devis du câble · "+money(x.wireCost),`data-id="${x.id}" data-cost="${x.wireCost}"`,"primary"):button("view","Raccorder le secteur dans l’atlas",'data-v="map"')):button(x.diagnosis?.key==="inspection-restart"?"inspectionRestart":x.on?"plantOffline":"plantOnline",x.on?"Arrêter":"Démarrer",`data-id="${x.id}" ${wait||!x.linked||!x.wired||x.wear>=100||(!x.on&&x.feed?.required&&!x.feed.ready)?'disabled':''}`,x.on?"":"primary"));
  return `<article class=tile ${x.k==="battery"?`id="vd-batterie-cession-${x.id}"`:""}><h3>${e(x.name)}</h3><span class=meta>${e(x.z)} · ${e(status)}</span>${voltModelImage(x.k)}${plantFlow(x,g,u)}${pilot?`<p class=meta>${e(pilot.note)}</p>`:""}${x.inspection?`<div class=inspection-note><b>${e(x.inspection.kind==="sanction"?"Décision de justice":x.inspection.authority)}</b><p>${x.inspection.kind==="sanction"?"Suspension après jugement.":e(x.inspection.reason)+" · "+money(x.inspection.fee)+" facturés à l’ouverture."} Production à l’arrêt.</p>${!x.inspection.attempted?button("plant-inspection","Voir les options",`data-id="${x.id}"`):""}</div>`:""}${plantReadout(x,g)}${thermalFeedPanel(x,g)}<div class=wear-status><b>Usure ${unit(x.wear,"%",1)} · ${x.wear<10?"Faible":x.wear<45?"À surveiller":x.wear<100?"Révision conseillée":"Arrêt technique"}</b><meter min=0 max=100 low=10 high=45 optimum=0 value="${x.wear}">${unit(x.wear,"%",1)}</meter><small>${unit(x.wear*.17,"%",2)} de perte de capacité théorique · +${unit(x.retire?.wearPerHour,"pt/h simulée",3)} en charge. Arrêt automatique à 100 %.</small></div><div class=group>${action}${voltModelAction(x.k,"Voir en 3D",x.name)}${button("asset-live","Voir la télémétrie",`data-id="${x.id}"`,"ghost")}${button("plant-maintenance","Comparer les devis",`data-id="${x.id}" ${wait?'disabled':''}`,"ghost")}${!wait&&(!x.on||x.k==="battery")&&x.retire?button("plant-disposal",x.k==="battery"?"Céder cette batterie":"Céder ou démanteler",`data-id="${x.id}"`,"ghost"):""}</div></article>`;
 }).join("");
 return `<div class="layout plantlayout project-catalogue-layout"><div id="project-park" tabindex="-1">${card("Parc d’exploitation",voltModelAction("catalog","Catalogue 3D")+" "+button("view","Suivre les dossiers",'data-v="projects"',"ghost")+" "+button("project-catalogue-jump","Comparer les installations",'data-k="catalogue"',"ghost")+inspectionDesk(g,u.inspections)+plantLiveDesk(g,u)+dispatchPolicyDesk(u.spotProtection)+vdLot7NuclearScada(g,u)+storageDesk(g,u)+(u.plantEvent?plantEventCard(g,u.plantEvent):"")+`<div class="tiles" style="margin-top:12px">${pts}</div>`)}</div>${cataloguePanel(u,zone)}</div>`;

}
function operations(g,u){
 const groups=[["critical","Services prioritaires", "Hôpitaux et services essentiels"],["domestic","Habitations et commerces","Prioritaires sur l’industrie"],["industry","Industrie","Charge modulable par accord"]];
 const entries=groups.map(([k,n,desc])=>{const x=u.client[k];
 return `<article class=tile><div class=label>${desc}</div><h3>${n}</h3>${row("Demande après effacement",unit(x.requested,"MW"))}${row("Alimentée",unit(x.served,"MW"))}${row("Non desservie",unit(x.unserved,"MW"))}</article>`;}).join("");
 const incident=u.incident?`<p class=warn><b>${u.incident.exercise?"Exercice en cours":"Incident simulé en cours"}</b> · rétablissement dans ${remain(u.incident.at,g.t)}.</p>${button("intervene","Intervention prioritaire · "+money(u.repairCost),u.incident.expedite||u.incident.at-g.t<=36?"disabled":"","primary")}`:`<p>Aucun incident actif.</p>${button("exercise","Lancer un exercice",g.t<u.exerciseAt?"disabled":"","ghost")}${g.t<u.exerciseAt?`<p class=meta>Prochain exercice dans ${remain(u.exerciseAt,g.t)}.</p>`:""}`;
 const alerts=operationsAlert(g,u),readout=operationsReadout(g,u),transport=typeof scadaSectorPanel==="function"&&uiVisibleShell()?scadaSectorPanel(g,u):"";
 const synopsis=$("main")?.dataset.deskPilot==="scada"?transport+"<details class=vd-desk-secondary><summary>Équilibre détaillé et réglages de sécurité</summary>"+alerts+readout+"</details>":alerts+readout+transport;
 return synopsis+diagnosticEntry()+ppaConduite(u.ppa)+scadaCCGTPanel(u)+inspectionDesk(g,u.inspections,"ops")+`<div class=layout><div class=stack>${gridTraces(u)}${card("Priorités de fourniture",`<p>En cas de déficit, le réseau maintient d’abord les services essentiels, puis les habitations. Le minage ne consomme rien si la demande réseau est déjà en défaut.</p><div class=tiles>${entries}</div>`+row("Demande brute",unit(u.originalDemand,"MW"))+row("Énergie cumulée non desservie aux prioritaires",unit(u.criticalEnergy,"MWh")),"Conduite du réseau")}${card("Effacement industriel",`<p>Une partie des sites industriels accepte de réduire sa demande en cas de manque. Maximum 2 h par jour simulé. La réduction est rémunérée, pas comptée comme une coupure.</p>`+row("Demande réduite maintenant",unit(g.flex,"MW"))+row("Temps utilisé aujourd’hui",unit(u.flexUsed,"min",0)+" / "+unit(u.flexCapacity,"min",0))+row("Indemnité",unit(u.flexRate,"€/MWh",0))+row("Énergie totale effacée",unit(u.flexEnergy,"MWh"))+button("flex",u.flexOn?"Désactiver l’effacement":"Autoriser l’effacement","","primary"))}</div><div class=stack>${plantEventCard(g,u.plantEvent)}${card("Interconnexion",row("Capacité disponible",unit(u.available,"MW"))+row("Capacité nominale",unit(u.normal,"MW"))+incident+"<p class=meta>Incidents et délais de réparation simulés. Le vent est issu des archives.</p>","Astreinte")}</div></div>`;
}
function marketView(g,u){
 const o=u.offer;
 const fixed=u.hedge?row("Import couvert maintenant",unit(u.fixedMW,"MW"))+row("Prix plafond",unit(u.hedge.rate,"€/MWh"))+row("Échéance",remain(u.hedge.at,g.t)):`<p>L’option limite ton coût sur au plus ${o.mw} MW importés pendant ${Math.round(o.ticks/12)} h simulées. Si le spot est moins cher, tu gardes le spot. Ne garantit pas la disponibilité de la ligne.</p>`+button("hedge","Signer · prime "+money(o.fee),"","primary");
 const contract=u.contract?`<p><b>${e(u.contract.name)}</b> · ${unit(u.contract.cover,"%")} servis · ${remain(u.contract.at,g.t)} restantes</p>`:`<p>Continuité 98 % sur 24 h, ou garantie 99,5 % sur 48 h.</p><div class=group>${button("contract","Continuité · 420 k€",'data-k="regulier"',"primary")}${button("contract","Garantie · 950 k€",'data-k="pointe"',"primary")}</div>`;
 return `<div class="layout"><div class="stack">${card("Échanges et coûts marginaux",row("Électricité appliquée",unit(g.price,"€/MWh",2))+row("Repère historique",unit(g.referencePrice,"€/MWh",2))+row("Coût marginal du gaz",unit(u.marginal,"€/MWh"))+row("Coût d’import",unit(u.importPrice,"€/MWh"))+row("Import / export",unit(u.imported,"MW")+" / "+unit(u.spot,"MW"))+row("Interconnexion",unit(u.exchange,"MW"))+`<div class=group>${button("market",u.marketOn?"Couper les échanges":"Autoriser les échanges")}${u.exchangeReady?remain(u.exchangeReady,g.t):button("upgrade","+20 MW · 5,2 M€","","ghost")}</div>`)}${card("Compte d’exploitation",row("Produits",money(u.gross)+"/h")+row("Énergie et combustible",money(u.fuel)+"/h")+row("Déficit · pénalité",money(u.fine)+"/h")+row("Résultat net",money(u.net)+"/h"),"Projection instantanée")}</div><section class=stack>${card("Contrats",contract)}${card("Option d’achat à prix fixe",fixed)}${fundingCard(g,u)}</section></div>`;
}
function archiveView(g,u){
 const q=u.loc?.[zone]??{}, metrics=["Consommation PACA","Thermique régional","Solaire régional","Éolien terrestre","Hydraulique régional","Solde des échanges"];
 return `<div class=layout><div class=stack>${card("Rejouer les conditions de 2025",`<p class=muted>Choisir une date historique sans réinitialiser tes installations. L’archive boucle.</p><div class=group>${u.scenarios.map(x=>button("archive",e(x.name),`data-k="${x.key}"`)).join("")}</div>`+row("Date historique",e(g.archiveDate))+(u.regional?metrics.map((n,i)=>row(n,unit(u.regional[i],"MW",0))).join(""):row(e(u.loadRegion??"Référence de charge"),unit(u.loadReference,"MW",0)))+(u.gap?"<p>Point manquant : dernier relevé valide conservé.</p>":""))}${card("Prochaines heures du rejeu",u.look.map(x=>row("+"+x.h+" h · "+e(x.n),unit(x.price,"€/MWh",2))).join(""))}</div><aside>${card(e(u.zones[zone]?.name),`<div class=group>${u.zones.map(x=>button("zone",e(x.name),`data-z="${x.z}"`,x.z===zone?"primary":"")).join("")}</div>`+row("Conditions",e(q.n))+row("Vent à 100 m",unit(q.wind,"m/s"))+row("Rafales",unit(q.gust,"m/s"))+row("Irradiance",unit(q.ghi,"W/m²",0))+row("Nuages",unit(q.cloud,"%"))+row("Pluie",unit(q.precipitation,"mm"))+row("Température",unit(q.temp,"°C"))+row("Indice hydro modélisé",unit(q.flow==null?null:q.flow*100,"%"))+row("Demande simulée du secteur",unit(u.zones[zone]?.localDemand,"MW")))}</aside></div>`;
}
let mineLegacyOpen=false,mineStudy=null,mineTab="fleet",mineConfigureChia=false;
const mineChiaDraft={kit:"one",site:"0",settle:"sell",cpu:"compact",ram:"8",cooling:"air",media:"blank"};
const minePick={asset:"ORV",machine:"nano6",host:"starter",term:"short",plan:"margin",deal:"lease",settle:"sell",seed:"NOVA",site:"0",source:"grid",building:"0",rigs:"4",cooling:"air",profile:"normal"};
const warehousePick={region:"",site:"0",kind:"hall",deal:"rent"};
function warehouses(g,v,concessions,madrid){
 const choices=(k,label,items)=>`<label>${e(label)}<select data-warehouse="${k}">${items.map(x=>`<option value="${e(x.id)}" ${x.id===warehousePick[k]?"selected":""}>${e(x.label)}</option>`).join("")}</select></label>`;
 const statuses={review:"À l’étude",question:"Réponse attendue",decision:"En délibération",approved:"Hangar validé",work:"Aménagement",ready:"Opérationnel",refused:"Refusé",integrity:"Réexamen sous risque",hearing:"Dossier au tribunal",court:"Audience programmée"};
 const dossiers=v.buildings.map(b=>{
  const expired=b.end!==null&&b.end<=g.t, chat=b.chat.map(x=>`<div class="city-bubble ${x.from==="Exploitant"?"mine-sent":""}"><span class=label>${e(x.from)}</span><p>${e(x.text)}</p></div>`).join("");
  const opts=(b.question??[]).map(o=>button("warehouseReply",e(o.label)+(o.fee?" · "+money(o.fee):" · sans frais"),`data-id="${b.id}" data-choice="${o.id}"`)).join("");
  const side=b.opaque?`<div class=city-opaque><b>Proposition hors procédure</b><p>Refuser ou signaler est sans frais. Un paiement peut être perdu, et un audit peut coûter une pénalité et de la réputation.</p><div class=group>${button("warehouseIntegrity","Refuser",`data-id="${b.id}" data-k="decline"`)}${button("warehouseIntegrity","Signaler",`data-id="${b.id}" data-k="report"`)}${button("warehouseIntegrity","Tenter en euros · "+money(b.opaque.fee),`data-id="${b.id}" data-k="cash"`,"danger")}${button("warehouseIntegrity","Tenter en Bitcon · "+unit(b.opaque.crypto,"ORV",4),`data-id="${b.id}" data-k="crypto" ${b.opaque.canCrypto?"":"disabled"}`,"danger")}</div><p class=meta>Le prix du hangar doit aussi être immobilisé de nouveau.</p></div>`:"";
  const court=b.court?`<div class=city-opaque><b>Dossier en audience</b><p>Le jugement simplifié coûte moins que l’amende proposée. Une audience peut réduire ou alourdir la sanction.</p><div class=group>${button("warehouseCourt","Accepter · "+money(b.court.accept),`data-id="${b.id}" data-k="accept"`)}${button("warehouseCourt","Contester · "+money(b.court.contest)+" de frais",`data-id="${b.id}" data-k="contest"`,"primary")}</div></div>`:"";
  const review=b.stage==="work"?"Fin des travaux":"Réponse attendue";
  return `<article class=tile id="mine-hangar-${b.id}" tabindex="-1"><div class="label">${expired?"BAIL EXPIRÉ":e(statuses[b.stage])} · ${b.deal==="rent"?"LOCATION":"ACHAT"}</div><h3>${e(b.label)} ${b.id} · ${e(b.place)}</h3>
    ${row("Puissance réservée / admissible",unit(b.used,"MW",2)+" / "+unit(b.cap,"MW",2))}${b.at?row(review,remain(b.at,g.t)):""}${b.end!==null?row("Échéance du bail",expired?"Expiré":remain(b.end,g.t)):""}
    <div class=group>${b.stage==="approved"?button("warehouseWork","Lancer l’aménagement · "+money(b.work),`data-id="${b.id}"`,"primary"):""}${b.canRenew?button("warehouseRenew","Renouveler le bail · "+money(b.rent),`data-id="${b.id}"`):""}${b.canExit?button("warehouseExit",b.stage==="refused"?"Archiver le dossier":b.deal==="rent"?"Clôturer le bail":"Revendre le hangar",`data-id="${b.id}"`):""}</div>
    <details class=city-chat data-city-detail="${b.id}" ${b.question||b.opaque||b.court||openCityChats.has(b.id)?"open":""}>
      <summary>Messagerie · ${e(b.place)}${b.question?" · réponse attendue":""}</summary><div class=city-thread>${chat}${opts?`<div class="group city-replies">${opts}</div>`:""}${side}${court}</div>
    </details>
  </article>`;
 }).join("");
 return warehouseMarket(g,v,choices,concessions,madrid)+`<section class="card" aria-label="Dossiers d’implantation"><h2>Dossiers d’implantation</h2><div class=stack>${dossiers||"<p class=muted>Aucun dossier d’implantation.</p>"}</div></section>`;
}
const openCityChats=new Set();
let mineStockPick=null;
function minePayload(){const {asset,machine,host,term,plan,deal,settle,site,source,building,rigs,cooling,profile}=minePick;return {asset,machine,host,term,plan,deal,settle,site:Number(site),source,building:Number(building),rigs:Number(rigs),cooling,profile,slot:null,...(mineStockPick?{offer:mineStockPick}:{})};}
let mineReadinessMemo=null,mineReadinessTimer=null;
const mineReadinessKey=(g,w)=>JSON.stringify([g.hq,Math.floor(g.t/12),minePayload(),(w.buildings??[]).map(b=>[b.id,b.z,b.stage,b.cap,b.used,b.end])]);
function mineReadinessHTML(plan){
 if(!plan)return '<p class=meta>Vérifie la concession, le matériel et son refroidissement pour obtenir une proposition.</p>';
 const h=plan.hangar,d=plan.power,suffix=`type="button" data-z="${plan.site}"`;
 const line=(name,v)=>row(name,e(v)),kw=n=>unit(n,"kW",2);
 const headline={ok:"Hangar compatible",alternative:"Utiliser un hangar déjà prêt",pending:"Terminer le dossier existant",new:"Préparer un hangar adapté",oversize:"Réduire ou répartir le lot",quota:"Libérer un emplacement dans le parc"}[h.status];
 const facts=line("À réserver dans le hangar",kw(h.needKw))+line(h.selected!=null?"Restant dans le hangar nº "+h.selected:"Aucun hangar sélectionné",kw(h.freeKw));
 const control=h.status==="alternative"?'<p>Un autre hangar de ce secteur a assez de puissance et une place libre.</p>'+button("mine-readiness-use","Choisir le hangar nº "+h.alternative,`type="button" data-id="${h.alternative}"`,"primary"):
  h.status==="pending"?`<p>Le hangar nº ${h.pending.id} a la puissance nécessaire. Termine son instruction ou son aménagement avant de payer un second bâtiment.</p>`+button("mine-readiness-follow","Suivre le dossier nº "+h.pending.id,`type="button" data-id="${h.pending.id}"`,"primary"):
  h.status==="new"?'<p>Le site actuel ne peut pas recevoir ce lot. Ces offres couvrent sa puissance, refroidissement compris. Le dépôt en mairie reste obligatoire.</p><div class=mine-build-plan-quotes>'+
   h.options.map(o=>`<article><strong>${o.deal==="rent"?"Louer et aménager":"Acheter et aménager"} · ${e(o.label)}</strong>
    ${line("Puissance du local",kw(o.capacityKw))}${line("Payé au dépôt",money(o.entry))}${line("Budget avec aménagement",money(o.total))}
    ${line("Délai estimé après dépôt",unit(o.hours,"h simulées",0))}${o.renew!=null?line("Renouvellement du bail",money(o.renew)+" / 60 j"):""}
    ${button("mine-readiness-warehouse","Ouvrir ce devis",suffix+` data-k="${e(o.kind)}" data-deal="${e(o.deal)}"`,"primary")}</article>`).join("")+'</div>':
  h.status==="quota"?'<p>Le groupe a atteint la limite de 24 lots. Archive un contrat terminé ou revends un lot. Acheter un autre hangar ne lèverait pas cette limite.</p>':
  h.status==="oversize"?'<p>Aucun hangar proposé dans ce secteur ne peut accueillir toute cette configuration. Réduis la quantité ou divise la ferme en plusieurs lots.</p>':"";
 let energy="";
 if(d.kind==="network")energy='<p>Il manque la liaison du secteur au réseau. Étudie et construis le tracé avant le câble du lot.</p>'+line("Liaison secteur · repère hors tracé",money(d.cost))+button("mine-readiness-network","Ouvrir Raccordements",suffix,"ghost");
 else if(d.kind==="line")energy='<p>La liaison existante ne laisse pas assez de puissance à cet instant. Vérifie les usages et chiffre un renforcement si la saturation revient.</p>'+line("Liaison disponible au relevé",kw(d.freeKw))+button("mine-readiness-network","Examiner les liaisons",suffix,"ghost");
 else if(d.kind==="own")energy='<p>Le surplus de production propre ne suffit pas à ce relevé. Compare un autre horaire, une autre consigne ou un site mieux alimenté avant de construire une centrale pour ce seul lot.</p>'+line("Surplus propre au relevé",kw(d.freeKw))+button("view","Voir la conduite du réseau",'data-v="ops" type="button"',"ghost");
 else if(d.kind==="fuel"){
  energy=d.missingDepot?'<p>Premier ouvrage : le dépôt de combustible dans ce secteur.</p>'+line("Achat du dépôt",money(d.depot.cost))+(d.depot.rent==null?"":line("Location du dépôt",money(d.depot.rent)+" / 30 j")):
   d.missingGroup?'<p>Premier ouvrage : le groupe autonome. Relie-le ensuite au dépôt.</p>'+line("Construction du groupe",money(d.group.cost)):
   d.reason?'<p>'+e(d.reason)+'</p>':d.needStock?'<p>La chaîne est prête, mais le dépôt doit recevoir du combustible.</p>':
   d.groupFull?'<p>Le groupe ne laisse pas assez de puissance. Compare la marge avant de réserver une extension.</p>'+(d.extension?line("Extension possible",money(d.extension.cost)+" · "+unit(d.extension.hours,"h",0)):""):'<p>Dépôt et groupe opérationnels. Prévois encore le câble du lot après livraison.</p>';
  energy+=button("mine-readiness-fuel","Ouvrir le dépôt et le groupe",suffix+` data-k="${e(d.fuel)}"`,"ghost");
 }else energy='<p>La liaison du secteur est en service. Il restera à raccorder tes machines et à les démarrer après livraison.</p>';
 return `<header><p class=label>PLAN DU PROJET / ${e(plan.place)}</p><h3>${e(headline)}</h3></header>${facts}${control}<article class=mine-build-plan-energy><h4>Alimentation et raccordement</h4>${line("Appel du lot au relevé",kw(plan.currentKw))}${energy}${line("Câble du lot après livraison",money(d.wire))}<p class=meta>Les devis n’engagent aucun achat. Le budget immobilier ne comprend ni les machines ni l’énergie.</p></article>`;
}
function mineReadinessSync(g,w){
 const panel=$("mine-build-readiness");
 if(!panel||!w||mineTab!=="configure"||minePick.host!=="local")return;
 const quote=minePayload(),key=mineReadinessKey(g,w);
 if(mineReadinessMemo?.key===key){panel.innerHTML=mineReadinessMemo.html;return;}
 if(mineReadinessTimer?.key===key)return;
 clearTimeout(mineReadinessTimer?.timer);
 mineReadinessTimer={key,timer:setTimeout(async()=>{
  try{
   if(tab!=="mining"||mineTab!=="configure"||!$("mine-build-readiness"))return;
   const x=await api("/api/play",{op:"fleetReadiness",view:"mining",quote});
   if(tab!=="mining"||mineTab!=="configure"||!snapshot?.ui.workshop||mineReadinessKey(snapshot.game,snapshot.ui.workshop)!==key)return;
   const html=x.ok?mineReadinessHTML(x.plan):"<p class=warn>"+e(x.error??"Plan indisponible.")+"</p>";
   mineReadinessMemo={key,html,plan:x.ok?x.plan:null};
   const out=$("mine-build-readiness");if(out)out.innerHTML=html;
  }catch{const out=$("mine-build-readiness");if(out&&mineReadinessTimer?.key===key)out.innerHTML="<p class=warn>Le plan n’a pas pu être chargé. Change un réglage ou rouvre ce poste.</p>";}
  finally{if(mineReadinessTimer?.key===key)mineReadinessTimer=null;}
 },230)};
}
function mineNominal(machine){
 const p=machine?.spec?.match(/^([\d.,]+)\s+([TGk]H)\/s/u);
 if(!p||!(machine.kw>0))return null;
 const rate=Number(p[1].replace(",","."));
 return rate>0?{rate,scale:p[2],efficiency:1000*machine.kw/rate}:null;
}
const minePolicyNotes={
 surplus:"N’utilise que l’électricité autrement écrêtée. Aucune facture d’import ni vente de surplus sacrifiée ; la production peut s’interrompre longtemps.",
 own:"N’importe rien. Utilise la production propre disponible si miner rapporte plus que la vendre ; compare tout de même le manque à gagner à l’export.",
 margin:"Fait tourner le lot quand le produit estimé couvre l’électricité disponible et l’entretien. Si le réseau l’autorise, peut consommer du courant acheté.",
 growth:"Privilégie la production même si la marge devient négative. Les limites du réseau, les clients prioritaires et les interruptions restent applicables."
};
const mineQuoteMoney=n=>Number.isFinite(n)&&Math.abs(n)<1?unit(n*1000,"€",2):money(n);
function mineFullCostPanel(draft,t,cash){
 const j=draft?.fullCost;
 if(!j)return "";
 const price=mineQuoteMoney, scenario=(label,s,hint)=>'<div><small>'+e(label)+'</small><strong>'+price(s.total)+'</strong>'+
  row("Heures actives estimées",unit(s.hours,"h",1))+row("Valeur des récompenses",price(s.revenue))+row("Charges d’exploitation estimées",price(s.operating))+row("Marge avant la mise",price(s.margin))+
  '<p class=meta>'+e(hint)+'</p></div>';
 const simDay=Math.floor((t+96)/288)+1, hour=Math.floor(((t+96)%288)/12);
 const details=j.parts.map(x=>row(e(x.label),price(x.cost))).join("");
 const fuel=j.advance?row("Première livraison · "+unit(j.advance.quantity,j.advance.unit,0),price(j.advance.commodity))+row("Fret de cette livraison",price(j.advance.freight)):"";
 const gap=j.cashNeed>cash?'<p class=warn>Les dépenses chiffrées dépassent la trésorerie du relevé de '+price(j.cashNeed-cash)+'. Le financement du solde est distinct de ta commande.</p>':"";
 const extras=j.gaps.length?'<p class=warn><strong>Pas encore chiffré :</strong> '+j.gaps.map(e).join(" ")+'</p>':"";
 const basis='Relevé J'+simDay+' à '+String(hour).padStart(2,"0")+' h. Horizon après préparation : '+unit(j.quoteHours,"h",1)+
  '. Le relevé permet au plus '+unit(j.activeLimit,"h actives",1)+' si ses conditions se répètent. '+
  (j.localFactor<1?"Le central retient 90 % de ces heures par prudence. ":"Le central inclut déjà les indisponibilités prévues par le profil d’hébergement. ")+
  'Le scénario dégradé retire encore 25 % des heures du central. Ces hypothèses ne garantissent aucune disponibilité.';
 const residue=j.residue?row("Valeur de revente indicative · matériel acheté",price(j.residue.value))+
  '<p class=meta>Estimation au barème de revente du jeu, selon le modèle, l’âge et l’état. Pas de rabais supplémentaire sur l’estimation. Aucun encaissement avant une cession.</p>':
  '<p class=meta>Matériel loué : aucune valeur de revente pour ton entreprise.</p>';
 return '<section class="mine-order-check mine-full-cost" aria-label="Coût complet avant commande"><h3>Coût complet avant de commander</h3>'+
 '<div class=mine-estimate><div><small>Aujourd’hui · paiement de la commande seule</small><strong>'+price(j.order)+'</strong>'+
 (j.laterWire>0?row("Câble du lot · à commander séparément",price(j.laterWire)):"")+details+fuel+'</div>'+
 '<div><small>Trésorerie à prévoir · postes chiffrés uniquement</small><strong>'+price(j.cashNeed)+'</strong>'+
 row("Mise hors premier stock et fret",price(j.setup))+
 (j.minRigs||j.minDays?row("Conditions de l’hébergeur",j.minRigs+" machines minimum · "+j.minDays+" j minimum"):"")+
 '<p class=meta>'+e(j.prepaid?"Location payée d’avance : pas de remboursement en cas de pause ou de panne.":"Achat : valeur de revente non incluse dans la projection.")+(j.advance?" Le combustible acheté est une avance de caisse ; sa valeur n’est pas déduite une deuxième fois du résultat.":"")+'</p></div></div>'+
 '<div class=mine-estimate>'+scenario("Scénario central · résultat après mise",j.central,"Hypothèses constatées au relevé.")+
 scenario("Scénario dégradé · résultat après mise",j.downside,"Récompenses −20 %"+(j.surcharge?" et électricité/combustible +15 %":" ; tarif d’hébergement inchangé")+" ; 25 % d’heures actives en moins. Une stratégie de marge peut arrêter le lot.")+'</div>'+
 (Number.isFinite(draft.breakeven)?row("Prix électrique plafond pour couvrir les frais d’exploitation",unit(draft.breakeven,"€/MWh",2)):"")+
 residue+(Number.isFinite(j.breakEvenDays)?(j.breakEvenDays*24>j.quoteHours&&j.prepaid?'<p class=warn>La mise n’est pas récupérée avant la fin de la location dans le scénario central.</p>':row("Récupération indicative de la mise",unit(j.breakEvenDays,"jours",1))):'<p class=meta>Pas de récupération chiffrable en trésorerie avec cette marge ou ces choix de règlement.</p>')+extras+gap+'<p class=meta>'+e(basis)+(j.paysRewards?" Les recettes supposent la vente automatique.":" Tu as choisi de conserver les cryptos : leur valeur n’est pas de la trésorerie encaissée.")+'</p>'+
 j.notes.map(n=>'<p class=meta>'+e(n)+'</p>').join("")+'<p class=meta>Hors financement, fiscalité, charges communes, renouvellements, livraisons ultérieures, revente et postes encore non chiffrés.</p></section>';
}
function mineForecast(study){
 const x=study.main, state=x.warning?`<p class=warn>${e(x.warning)}</p>`:"";
 const providers=new Map();
 for(const q of study.columns){if(!providers.has(q.company))providers.set(q.company,[]);providers.get(q.company).push(q);}
 const comparatives=[...providers].map(([provider,rows],idx)=>`<details class="mine-compares" data-live-details="mine-compare-${idx}"${liveDisclosures.has("mine-compare-"+idx)?" open":""}><summary>${e(provider)} · ${rows.length} configurations</summary><div class=tiles>${rows.toSorted((a,b)=>b.horizon-a.horizon).map(q=>`<article class="tile"><div class=label>${e(({water:"CIRCUIT LIQUIDE",immersion:"IMMERSION",air:"AIR"})[q.cooling])} · ${e(({overclock:"SURCADENCE",boost:"HAUTE CADENCE",normal:"NOMINAL",eco:"ÉCO"})[q.profile])} · ${q.rigs} MACHINES</div><h4>${e(q.model)}</h4>
 ${row("Puissance du lot",unit(q.mw*1000,"kW",1))}${row("Capital à engager",money(q.upfront))}${row("Coût électrique sur 24 h",money(q.electricity+q.exportCost))}${row("Marge d’exploitation sur 24 h",money(q.daily))}${row("Résultat après "+q.days+" j, coût du lot seul déduit",money(q.horizon))}${q.warning?`<p class=meta>${e(q.warning)}</p>`:""}</article>`).join("")}</div></details>`).join("");
 return card("Étude de rentabilité",state+`<div class=mine-estimate><div>
 <h3>Mise de départ</h3>${row("Matériel ou prépaiement",money(x.hardware))}${row("Refroidissement",money(x.coolingFee))}${row("Installation et alimentation",money(x.installation))}${row("Raccordement différé",money(x.wire))}${row("Capital à engager",money(x.upfront))}
 </div><div>
 <h3>Relevé d’exploitation · 24 h</h3>${row("Puissance du lot, auxiliaires compris",unit(x.mw*1000,"kW",1))}${row("PUE du site",unit(x.pue,"",2))}${row("Énergie sur 24 h",unit(x.energy,"MWh",2))}${row("Import nécessaire",unit(x.importMW,"MW",3))}${row("Coût électrique maximal à l’équilibre",unit(x.breakeven,"€/MWh",2))}</div></div>
 <div class=mine-estimate><div>
 <h3>Charges d’exploitation</h3>${row("Courant acheté, combustible et quotas",money(x.electricity))}${row("Vente de surplus sacrifiée",money(x.exportCost))}${row("Entretien du lot",money(x.maintenance))}</div><div>
 <h3>Résultat</h3>${row("Production, nette de commission",money(x.proceeds))}${row("Marge sur 24 h",money(x.daily))}${row("Après "+x.days+" j, coût du lot seul déduit",money(x.horizon))}</div></div>
 <p class=meta>Projection si le prix, la récompense, la température et la capacité du relevé se maintiennent. Valorisation au cours actuel, même pour des actifs conservés. Hors achat et aménagement du bâtiment, dépôt, groupe autonome, fret d’approvisionnement, crédit, fiscalité et valeur de revente. Les prestataires externes n’utilisent jamais ton surplus ; les contrats et matériels incompatibles sont exclus. Le tableau indique le profil comparé ; à défaut de surcadence compatible, il utilise le profil nominal.</p>
 ${comparatives}`,"COMPARATIF · PAR HÉBERGEUR ET MATÉRIEL");
}
const minePortfolioCash=n=>n==null?"—":unit(n*1000,"€",2);
const minePortfolioQty=(n,id)=>n>0&&n<1e-8?"< 0,00000001 "+id:unit(n??0,id,8);
function minePortfolioDate(t){const mins=(t+96)*5;return "J"+(Math.floor(mins/1440)+1)+" · "+String(Math.floor(mins/60)%24).padStart(2,"0")+":"+String(mins%60).padStart(2,"0");}
function minePortfolio(g,v){
 const w=v.portfolio;
 if(!w)return card("Portefeuille du minage","<p>Le relevé du portefeuille n’est pas disponible dans cette version. Recharge la page.</p>");
 const moneyCell=n=>e(minePortfolioCash(n)), qty=(n,id)=>e(minePortfolioQty(n,id));
 const displayWorth=(w.unpriced?"Au moins ":"")+minePortfolioCash(w.value);
 const kpi=(name,num,note)=>`<div><span>${e(name)}</span><strong>${e(num)}</strong><small>${e(note)}</small></div>`;
 const tracked=w.complete?"Depuis l’ouverture de la campagne":"Depuis "+minePortfolioDate(w.from);
 const detailed=(w.autoCash??0)+(w.manualCash??0)+(w.chiaCash??0),gap=Math.round(((w.allReceipts??0)-detailed)*1e5)/1e5;
 let freeNet=0,pledgedGross=0,custodyGross=0,unpricedFree=false;
 const coins=w.assets.map(a=>{
  const pledge=Math.min(a.side,Math.max(0,v.pledged?.[a.id]??0)),free=Math.max(0,a.side-pledge),legacy=a.legacy??0;
  const custody=Math.min(free,Math.max(0,v.bankCustody?.[a.id]??0)),chia=a.source==="chia";
  const net=chia?(a.liquidation?.amountCents??0)/100000:a.price==null?null:(free*.99+legacy)*a.price/1000;
  const sellable=chia?(a.liquidation?.xchAtoms??0)/100000000:free+legacy;
  if(net!=null){freeNet+=net;pledgedGross+=pledge*a.price/1000;custodyGross+=custody*a.price/1000;}
  else if(free+legacy>1e-11)unpricedFree=true;
  const amounts=`<strong>${qty(a.balance,a.id)}</strong>${a.source==="chia"&&a.pending>0?`<small>${qty(a.pending,a.id)} en attente, hors solde</small>`:""}${custody>0?`<small>En garde bancaire, libre : ${qty(custody,a.id)}</small>`:""}${pledge>0?`<small>Nanti : ${qty(pledge,a.id)}</small>`:""}${a.legacy>0?`<small>Dont parc d’origine : ${qty(a.legacy,a.id)}</small>`:""}`;
  const price=a.price==null?"Non coté":unit(a.price,"€",a.price<1?6:2);
  const sales=a.source==="chia"?"<small>Encaissements regroupés par ferme</small>":`<small>Vente automatique : ${qty(a.autoUnits,a.id)}</small><small>Manuelles : ${qty(a.manualUnits,a.id)}</small>`;
  const choices=a.source==="chia"?button("mine-tab","Voir les fermes Chia",'data-k="chia" type="button"',"ghost")+button("xch-open-market","Marché XCH",'type="button"',"ghost"):`${free>1e-11&&a.price!=null?button("fleetSell","Vendre tout le solde libre",`data-k="${e(a.id)}" type="button"`,"ghost"):""}${a.legacy>1e-11&&a.price!=null?button("mineSell","Vendre le solde d’origine",'type="button"',"ghost"):""}`;
  return `<tr><th scope=row>${e(a.label)} <small>${e(a.id)}</small></th><td>${amounts}</td><td>${e(price)}</td><td>${moneyCell(a.value)}</td><td><strong>${qty(sellable,a.id)}</strong><small>${moneyCell(net)} net estimé${chia?" · au carnet":""}</small></td><td>${qty(a.produced,a.id)}</td><td>${sales}</td><td>${a.source==="chia"?"—":qty(a.bought,a.id)}</td><td>${choices||"—"}</td></tr>`;
 }).join("");
 const movements=w.recent.map(x=>`<tr><td>${e(minePortfolioDate(x.at))}</td><td>${x.kind==="buy"?"Achat":"Vente"}<small>${e(x.venue??"Portefeuille")}</small></td><td>${qty(x.units,x.ticker)}</td><td><b>${x.kind==="buy"?"−":"+"}${moneyCell(x.cash)}</b></td></tr>`).join("");
 const note=w.complete?"La production inclut les jetons revendus automatiquement, même s’ils ne sont jamais entrés dans le portefeuille.":"Les soldes et les encaissements globaux sont conservés. La production affichée inclut le parc d’origine (cumul conservé) et les lots suivis depuis "+minePortfolioDate(w.from)+". Aucun volume historique manquant n’est compté comme nul.";
 return `<section class=mine-portfolio aria-labelledby=mine-portfolio-title><header class=mine-portfolio-hero><div><p class=label>MINAGE / COMPTE D’ACTIFS</p><h2 id=mine-portfolio-title>Portefeuille du minage</h2><p>Suis ce que tes machines ont produit, ce que tu détiens et les ventes réellement réglées.</p></div>${button("crypto-collateral-jump","Banque : utiliser mes cryptos en garantie",'type="button"',"ghost")}</header>
 <section class="card mine-portfolio-section" aria-labelledby="mine-balance-title"><p class=label>01 · TES JETONS AUJOURD’HUI</p><h3 id="mine-balance-title">Ce que tu peux vendre</h3>
 <div class=mine-portfolio-kpis>${kpi("Vendable maintenant",(unpricedFree?"Au moins ":"")+minePortfolioCash(freeNet),"Estimation nette après frais, pas encore encaissée")}${kpi("Valeur totale détenue",displayWorth,"Tout ton portefeuille, garanties comprises, avant frais")}${kpi("Bloqué en garantie",minePortfolioCash(pledgedGross),"Valeur brute des jetons que tu ne peux pas vendre")}${kpi("En garde bancaire, mais libre",minePortfolioCash(custodyGross),"Ces jetons sont déjà dans le solde libre. Valeur avant frais.")}</div>
 <p class=meta>${v.bankSweep?"Dépôt automatique actif sur les nouveaux jetons acceptés, y compris les gains solo conservés. Un dépôt ne bloque pas tes jetons et ne déclenche pas de crédit.":"Dépôt automatique désactivé. Les garanties en cours restent bloquées."}${w.unpriced?" Certains soldes n’ont pas de cours exploitable.":""}</p></section>
 <section class="card mine-portfolio-section" aria-labelledby="mine-receipts-title"><p class=label>02 · TES VENTES ET ACHATS</p><h3 id="mine-receipts-title">Ce qui est vraiment passé en caisse</h3>
 <div class=mine-portfolio-kpis>${kpi("Ventes encaissées cumulées",minePortfolioCash(w.allReceipts),"Ne mesure pas ton bénéfice : les coûts ne sont pas déduits")}${kpi("Total détaillé",minePortfolioCash(detailed),tracked)}${gap>0?kpi("Sans détail dans le relevé",minePortfolioCash(gap),"Inclus dans le cumul, pas dans le détail ci-dessous"):""}</div>
 ${gap<0?'<p class=alert>Le détail dépasse le cumul : les historiques ne concordent pas.</p>':""}
 <dl class=mine-portfolio-breakdown><div><dt>Ventes automatiques à la production</dt><dd>${moneyCell(w.autoCash)}</dd></div><div><dt>Ventes manuelles</dt><dd>${moneyCell(w.manualCash)}</dd></div>${w.assets.some(a=>a.source==="chia")?`<div><dt>Ventes Chia · tous modes</dt><dd>${moneyCell(w.chiaCash)}</dd></div>`:""}<div><dt>Achats de jetons payés</dt><dd>${moneyCell(w.paid)}</dd></div></dl>
 <p class=meta>${e(tracked)} pour ce détail. L’achat de machines, les loyers, l’énergie et l’entretien ne sont pas des achats de jetons. Une vente manuelle peut porter sur des jetons minés ou achetés.</p></section>
 <div class=mine-portfolio-notice><strong>Comment lire les volumes</strong><p>${e(note)} Une unité minée ou détenue n’est pas un euro encaissé.</p></div>
 <section class="card mine-portfolio-section"><p class=label>03 · DÉTAIL PAR JETON</p><h3>Soldes, cours et production</h3><div class=mine-portfolio-scroll tabindex="0" aria-label="Tableau défilant des actifs"><table><thead><tr><th scope=col>Actif</th><th scope=col>Solde total</th><th scope=col>Cours par jeton</th><th scope=col>Valeur brute</th><th scope=col>Solde libre · vente nette</th><th scope=col>Production suivie</th><th scope=col>Quantités vendues</th><th scope=col>Achats suivis</th><th scope=col>Ordres</th></tr></thead><tbody>${coins}</tbody></table></div><p class=meta>La conversion de l’atelier applique 1 % de commission au solde libre des lots. Le parc d’origine conserve son règlement distinct. Les cours sont issus des données rejouées ; Chia utilise le marché simulé de la partie. Seuls les XCH versés et couverts par le carnet d’achats entrent dans l’estimation de vente nette.</p></section>
 <section class="card mine-portfolio-section"><h3>Derniers règlements manuels</h3>${movements?`<div class=mine-portfolio-scroll><table><thead><tr><th scope=col>Horloge</th><th scope=col>Opération</th><th scope=col>Quantité</th><th scope=col>Trésorerie</th></tr></thead><tbody>${movements}</tbody></table></div>`:"<p>Aucun ordre détaillé n’apparaît dans ce relevé. Les ventes Chia sont regroupées par ferme.</p>"}<p class=meta>Les ventes automatiques, plus fréquentes, sont additionnées et apparaissent dans le tableau plutôt qu’une ligne par production.</p></section></section>`;
}
function mineWorkshop(g,u){
 const os=typeof uiVisibleShell==="function"&&uiVisibleShell();
 const v=u.workshop;if(!v)return os?mineOSHeading(g,mineTab)+'<p class=meta>Relevé Minage indisponible.</p>':"";
 const find=(rows,id)=>rows.find(x=>x.id===id);
 const asset=find(v.assets,minePick.asset)??v.assets[0], machines=v.machines.filter(x=>x.algo===asset.algo);
 const m=find(machines,minePick.machine)??machines[0],h=find(v.hosts,minePick.host)??v.hosts[0],t=find(v.terms,minePick.term);
 minePick.host=h.id;
 const stock=v.stockMarket?.offers.find(o=>o.id===mineStockPick);
 const badStock=!!mineStockPick&&(!stock||stock.machine!==m.id||Number(minePick.rigs)>stock.remaining||minePick.deal!=="buy");
 minePick.machine=m.id;if(h.id!=="local")minePick.source="grid";
 const coolingChoices=v.cooling.filter(c=>h.cooling.includes(c.id)&&(!m.cooling||m.cooling.includes(c.id)));
 if(!coolingChoices.some(c=>c.id===minePick.cooling))minePick.cooling=coolingChoices[0]?.id??"air";
 const canOverclock=Array.isArray(m.overclockCooling)?m.overclockCooling.includes(minePick.cooling):["pro","xp","l9"].includes(m.id)&&["water","immersion"].includes(minePick.cooling);
 if(!canOverclock&&minePick.profile==="overclock")minePick.profile="normal";
 const profileChoices=v.profiles.map(p=>p.id==="overclock"&&!canOverclock?{...p,label:p.label+" (indisponible)",disabled:true}:p);
 if(!Number.isInteger(+minePick.rigs)||+minePick.rigs<1)minePick.rigs="1";
 const maxRigs=Math.min(m.n,h.max??m.n);
 if(+minePick.rigs>maxRigs)minePick.rigs=String(maxRigs);
 const cool=find(v.cooling,minePick.cooling), profile=find(v.profiles,minePick.profile);

 const supply=find(v.power,minePick.source)??v.power[0],site=find(v.sites,minePick.site)??v.sites[0];
 if((h.id!=="local"||supply.id!=="grid")&&["surplus","own"].includes(minePick.plan))minePick.plan="margin";
 const allowedBuildings=v.buildings.filter(b=>b.z===Number(minePick.site)&&b.stage==="ready"&&(b.end===null||b.end>g.t));
 if(!allowedBuildings.some(b=>String(b.id)===minePick.building))minePick.building=String(allowedBuildings[0]?.id??0);
 const plans=h.id==="local"&&supply.id==="grid"?v.plans:v.plans.filter(x=>!["surplus","own"].includes(x.id));
 const select=(key,name,rows,value=minePick[key])=>`<label>${e(name)}<select data-mine="${key}">${rows.map(x=>`<option value="${e(x.id)}" ${x.id===value?"selected":""} ${x.disabled?"disabled":""}>${e(x.label)}</option>`).join("")}</select></label>`;
 const currentStudy=!badStock&&mineStudy?.key===JSON.stringify(minePayload())?mineStudy.result:null;
 const selected=currentStudy?.main;
 const nominal=mineNominal(m),fleetKw=m.kw*Number(minePick.rigs);
 const hardware=m.cost*Number(minePick.rigs)/m.n;
 const rawHardware=minePick.deal==="buy"?(stock?stock.price*Number(minePick.rigs)/1000:hardware):hardware*t.price;
 const hardwareBill=h.id==="starter"&&!stock?Math.ceil(rawHardware*1000-1e-10)/1000:Math.ceil(rawHardware);
 const cost=hardwareBill+h.install+cool.fit+Math.ceil(cool.factor*hardware);
 const blocked=!coolingChoices.length||Number(minePick.rigs)<h.min||t.days<h.minDays;
 const providerTerms=!coolingChoices.length?(typeof mineCoolingAlternatives==="function"?mineCoolingAlternatives(v,h,m,machines):'<p class=warn>Aucun refroidissement compatible.</p>'):blocked?`<p class=warn>Contrat ${e(h.label)} : minimum ${h.min} machines et ${h.minDays} jours.</p>`:"";

 const ledger=(v.history??[]).map(line=>`<li><time>${"J"+(Math.floor((line.at+96)/288)+1)}</time><span><strong>Lot ${line.id} · ${e(find(v.machines,line.machine)?.label??"Matériel")}</strong><small>${e(find(v.hosts,line.host)?.label??"Exploitation")} · ${e(line.note)}</small></span></li>`).join("");
 const tabs=[["fleet","Exploitation"],["configure","Nouveau lot"],["sites","Implantations"],["market","Marché du matériel"],["wallet","Portefeuille"],["networks","Pools & calcul"],["chia","Farming Chia"],["compute","Calcul GPU"],["history","Journal"]];
 const moves=`<div class=mine-tabs aria-label="Espace Minage">${tabs.map(([k,title])=>button("mine-tab",title,`data-k="${k}" aria-pressed="${mineTab===k}"`,mineTab===k?"primary":"ghost")).join("")}</div>`;
 const legacy=u.racks?.length||u.wallet>0||u.earned>0?`<details class=mine-legacy ${mineLegacyOpen?"open":""}><summary>Parc historique</summary>${legacyMiningView(g,u)}</details>`:"";
 const plansSaved=v.savedPlans?.length?card("Configurations enregistrées", v.savedPlans.map(x=>row(e(find(v.machines,x.machine)?.label??"Matériel")+" × "+x.rigs+" · "+e(x.asset),button("mine-reuse","Reprendre",`data-id="${x.id}"`,"ghost"))).join("")):"";
 const assetChoices=[...v.assets.map(x=>({...x,label:x.chain+" · "+x.id})),...(v.chia?.offers?.length?[{id:"XCH",label:"Chia (XCH) · farming sur disque"}]:[])];
 let body;
 if(mineTab==="configure"&&mineConfigureChia&&v.chia?.offers?.length)body=card("Composer un lot Chia",
  '<div class="mine-selects">'+select("asset","Blockchain / crypto",assetChoices,"XCH")+'</div>'+mineChiaInlineForm(v.chia,mineChiaDraft));
 else if(mineTab==="room")body=mineRoomScreen(g,v,mineRoomId);
 else if(mineTab==="fleet")body=mineOperations(g,v)+hardwareOrderPanel(v);
 else if(mineTab==="market"&&typeof mineMarket==="function")body=(typeof mineResearchPanel==="function"?mineResearchPanel(g,v):"")+mineMarket(g,v);
 else if(mineTab==="sites")body=madridPanel(g,u.madrid)+warehouses(g,v,u.concessions,u.madrid);
 else if(mineTab==="networks")body=mineComputeRoom(g,v);
 else if(mineTab==="chia")body=mineChiaScreen(v.chia,v,g);
 else if(mineTab==="compute")body=gpuPanel(g,v.compute,hardwareOrderPanel(v));
 else if(mineTab==="history")body=card("Journal des lots",ledger?`<ul class=mine-ledger>${ledger}</ul>`:"<p class=muted>Les bons de commande, mises en service et fins de contrat apparaissent ici.</p>");
 else if(mineTab==="wallet")body=minePortfolio(g,v)+mineHoldPanel(v)+

 card("Identifiant du coffre",`<p class=muted>Référence interne. Une nouvelle référence ne change ni les soldes ni les ordres.</p>${select("seed","Préfixe",v.options.map(id=>({id,label:id})))}${row("Identifiant actif",v.vault?`<code>${e(v.vault)}</code>`:"Non généré")}${button("fleetSeed",v.vault?"Renouveler la référence":"Générer la référence")}`)+legacy;
 else body=madridMiningEntry(g,u.madrid)+card("Composer un lot",`<p>Choisis où miner, dimensionne le matériel et calcule le devis avant de confirmer.</p>
 ${mineStockPick?`<div class="mine-stock-selection"><b>${stock?e(stock.label+" · "+stock.remaining+" machines en stock"):"Offre expirée"}</b><p>${stock?e(unit(stock.price,"€",0)+" / machine hors installation · "+stock.wear+" % d’usure initiale"):"Un nouveau stock est disponible au marché."}</p>${badStock?'<p class=warn>Vérifie le stock, garde le modèle proposé et choisis l’achat, pas la location.</p>':""}<div class=group>${button("mine-stock-clear","Quitter l’offre et revenir au tarif usine",'type=button',"ghost")}${button("mine-tab","Retour au marché",'type=button data-k=market',"ghost")}</div></div>`:""}
 <div class=mine-form-sections>
 <div class=group aria-label="Façons de démarrer">${button("mine-starter","Essai · 4 mini-ASIC","","primary")}${button("mine-tab","Voir le stock et les offres",'data-k="market"',"ghost")}</div>
 <p class=meta>Essai en micro-hébergement : pas de hangar à acheter. Compare trois voies : louer un petit lot, acheter un lot en stock, ou commander au constructeur. Regarde le délai, les frais et la marge avant de signer. Si tu n’en veux pas, ne passe aucune commande.</p>
 <fieldset><legend>01 · Site et énergie</legend><div class=mine-selects>${select("host","Hébergement",v.hosts)}${h.id==="local"?select("site","Implantation",v.sites.map(x=>({...x,label:x.label+(x.linked?"":" · réseau non raccordé")})))+select("source","Alimentation",v.power)+select("building","Hangar aménagé",allowedBuildings.length?allowedBuildings.map(b=>({id:String(b.id),label:b.label+" "+b.id+" · "+unit(b.cap-b.used,"MW",2)+" libres"})):[{id:"0",label:"Aucun hangar prêt dans ce secteur"}]):""}</div></fieldset>
 <fieldset><legend>02 · Matériel</legend><div class=mine-selects>${select("asset","Blockchain / crypto",assetChoices)}${select("machine","Type de mineur",machines)}<div><label for=mine-rigs>Machines à installer</label><div class=volt-field-max><input id=mine-rigs type="number" data-mine="rigs" value="${e(minePick.rigs)}" min="1" max="${maxRigs}" step="1" inputmode="numeric">${button("fleetMax","Max",'type="button" title="Vérifier le maximum commandable"',"ghost")}</div></div>${select("profile","Profil de puissance",profileChoices)}${coolingChoices.length?select("cooling","Refroidissement",coolingChoices):'<label>Refroidissement<select data-mine=cooling disabled><option>Aucun mode compatible</option></select></label>'}</div></fieldset>
 <fieldset><legend>03 · Contrat et conduite</legend><div class=mine-selects>${select("plan","Stratégie",plans)}${select("deal","Investissement",[{id:"lease",label:"Location prépayée"},{id:"buy",label:"Achat et revente possible"}])}${select("term","Horizon",v.terms.map(x=>({...x,label:x.label+" · "+x.days+" j"})))}${select("settle","Récompenses",[{id:"store",label:"Garder en portefeuille"},{id:"sell",label:"Vendre à la production"}])}</div></fieldset></div> <div class=mine-estimate><div>${row("Modèle et quantité",e(m.label)+" × "+e(minePick.rigs))}${row("Puissance par machine",unit(m.kw*1000,"W",1))}${nominal?row("Débit et efficacité par machine",unit(nominal.rate,nominal.scale+"/s",2)+" · "+unit(nominal.efficiency,"J/"+nominal.scale,2)):""}${row("Puissance du lot hors refroidissement, au nominal",unit(fleetKw,"kW",2))}${row("Électricité",h.id==="local"?e(supply.label):unit(h.rate,"€/MWh",0))}${coolingChoices.length&&!badStock?row("Délai de livraison estimé",unit(((minePick.deal==="buy"?288+(m.lead??0):12)+h.lead+cool.lead)/12,"h",0))+row("Prix estimé de la commande",mineQuoteMoney(cost)):row("Prix de la commande","Non chiffrable avec ce choix")}</div><div><p><b>Avantage :</b> ${e(m.plus)}<br><b>Limite :</b> ${e(m.minus)}</p><p>${e(h.id==="local"?supply.risk:h.risk)}</p><p class=meta>${e(cool?.desc)} ${e(profile?.desc)} <b>${e(mineHardwareType(m))} · ${e(m.algo)}.</b> ${e(mineHardwareProfile(m,minePick.cooling,h.cooling))}</p>${h.id==="local"?`<p class=meta>${e(site?.label)} · ${unit(site?.temp,"°C",1)}. ${supply.id==="grid"?"Raccordement et démarrage manuels.":"Le dépôt, le groupe et leurs raccordements sont à commander à part dans Énergie."}</p>`:""}<p class=muted>${minePick.deal==="lease"?"Prépayé : pas de remboursement en cas de pause ou de panne. Le lot s’arrête à l’échéance.":"Le matériel reste à toi. La revente est un choix ; sa valeur dépend de l’âge et de l’état."}</p><p class=muted><b>Conduite :</b> ${e(minePolicyNotes[minePick.plan])}</p></div></div>
 ${providerTerms}
 ${h.id==="local"?'<section id="mine-build-readiness" class="mine-build-plan" aria-label="Infrastructures du nouveau lot"><p class=meta>Vérification des infrastructures du lot…</p></section>':""}
 ${selected?mineFullCostPanel(selected,currentStudy.at,g.cash):""}
 <div class=group>${button("fleetQuote",currentStudy?"Actualiser le devis":"Calculer le devis",blocked||badStock?"disabled":"","primary")}
 ${!badStock&&!blocked&&selected?.canOrder?button("fleetOrder","Examiner la commande · "+mineQuoteMoney(selected.cost),selected.cost>g.cash?"disabled":"","ghost"):""}</div>
 ${selected?.canOrder&&selected.cost>g.cash?"<p class=warn>Trésorerie insuffisante pour cette commande.</p>":""}
 <details class=mine-catalog data-live-details="mine-catalog"${liveDisclosures.has("mine-catalog")?" open":""}><summary>Comparer les ${machines.length} modèles pour ${e(asset.label??asset.id)}</summary><p class=meta>Un ASIC est spécialisé dans un algorithme ; RandomX utilise ici des nœuds CPU, pas des ASIC SHA-256 ou Scrypt. À algorithme et unités identiques, moins de joules par unité de calcul signifie un meilleur rendement. Les puissances ci-dessous excluent la ventilation et les pompes.</p><div class=tiles>${machines.map(r=>{const perf=mineNominal(r);return `<article class=tile><div class=label>${e(mineHardwareType(r))} · ${e(r.algo)}</div><h3>${e(r.label)}</h3>${row("Prix usine / machine",mineHardwareFacts(r)[0])}${row("Puissance nominale",unit(r.kw*1000,"W",1))}${perf?row("Débit",unit(perf.rate,perf.scale+"/s",2))+row("Efficacité",unit(perf.efficiency,"J/"+perf.scale,2)):""}<p>${e(r.plus)} ${e(r.minus)}</p><p class=meta>${e(mineHardwareProfile(r))}</p></article>`;}).join("")}</div></details>`)+
 (currentStudy?mineForecast(currentStudy):"")+plansSaved;
 if(os)return `<div class=mine-page>${mineOSHeading(g,mineTab)}${body}</div>`;
 return `<div class=mine-page><section class=mine-hero><div><div class=label>VOLT DOMINION / INFRASTRUCTURE NUMÉRIQUE</div><h2>Atelier de minage</h2><p>Exploite tes fermes, suis le courant consommé et distingue ce que tu produis de ce que tu encaisses.</p></div>${button("mine-tab","Nouveau lot",'data-k="configure"',"primary")}</section>
 ${moves}${body}</div>`;
}

function projectOpportunityBoard(g,u){
 const rows=u.projectOpportunities??[];
 if(!rows.length)return "";
 return card("Opportunités de chantier",`<p>Des collectivités publient de nouvelles propositions tous les cinq jours simulés. Examiner un dossier est gratuit.</p><div class=project-list>${rows.map(o=>`
 <article class=tile><div class=label>PROPOSITION TERRITORIALE · ${e(o.place)}</div><h3>${e(o.title)}</h3><p>${e(o.brief)}</p>${row("Installation recherchée",e(o.name))}
 ${row("Prime après mise en service",money(o.bonus))}${row("Date limite de mise en service",e(caseMoment(o.deadline)))}
 ${o.status==="filed"?`<p class=meta>Dossier déposé. Retrouve-le dans le registre, puis dans les archives après réception.</p>${button("workspace-inspect","Inspecter le dossier proposé",`data-k=project data-id="${o.seq}"`,"ghost")}`:
 row("Budget indicatif",money(o.cost))+row("Dépôt possible jusqu’au",e(projectDeadline(o.expires,g.t)))+button("project-opportunity","Étudier la proposition",`data-k="${e(o.id)}"`,"primary")}
 </article>`).join("")}</div><p class=meta>La prime n’est acquise que si l’ouvrage démarre à temps. Elle ne finance pas l’acompte ; permis, chantier et raccordement restent à ta charge.</p>`);
}
function legacyMiningView(g,u){
 const modes=[["off","Arrêt"],["surplus","Surplus seul"],["market","Surplus + marché"]];
 return `<div class=layout><div class=stack>${card("Parc Bitcon d’origine",`<p>Charge effaçable : la fourniture aux clients reste prioritaire.</p><div class="group">${modes.map(([k,n])=>button("mineMode",n,`data-k="${k}"`,k===u.mode?"primary":"")).join("")}</div>`+row("Puissance absorbée",unit(u.active,"MW"))+row("Import supplémentaire",unit(u.imported,"MW"))+row("Hashrate actif",unit(u.hashrate,"PH/s"))+row("Marge hors électricité",unit(u.margin,"€/MWh",2))+row("Cours Bitcon",unit(u.btcEUR,"€",2))+row("Puissance réseau Bitcon",unit(u.network==null?null:u.network/1e6,"EH/s"))+row("Refroidissement · PUE",unit(u.pue,"",2)))}${card("Conteneurs Foudre F234 Pro",row("Prêts / commandés",u.ready+" / "+u.racks.length)+u.racks.filter(at=>at>g.t).slice(0,8).map(at=>row("Livraison",remain(at,g.t))).join(""))}</div><aside>${card(e(u.legacyName),`<p class=meta>Solde conservé de ton parc d’origine.</p>`+row("Solde disponible",unit(u.wallet,e(u.legacyTicker),6))+row("Total produit",unit(u.earned,e(u.legacyTicker),6))+row("Énergie",unit(u.energy,"MWh",2))+row("Total encaissé",money(u.fiat))+`<div class=group>${button("mineAuto",u.autosell?"Conversion auto active":"Conversion auto inactive")}${button("mineSell","Vendre le solde")}</div>`)}</aside></div>`;
}
function rivalsView(g,u){
 const body=g.rule==="solo"?'<p>La concurrence est désactivée en solo libre. Tu peux la réactiver sans effacer ta partie.</p>':`<p>Les concurrents vont enchérir et investir. S’ils te battent, la concession est bloquée 48 h simulées.</p><div class="tiles">${u.rivals.map(r=>`<article class=tile><div class=label>${e(r.mix)}</div><h3>${e(r.name)}</h3><p>${e(r.last)}</p>${row("Puissance",unit(r.cap,"MW"))}${row("Enchères gagnées",r.won)}${row("Dernière mise",r.lastBid?money(r.lastBid):"—")}${r.projectAt>g.t?row("Renfort prévu",remain(r.projectAt,g.t)):""}</article>`).join("")}</div>`;
 return card("Concurrents IA",body+button("rule",g.rule==="solo"?"Activer le mode contre IA":"Passer à l’entraînement",`data-k="${g.rule==="solo"?"rivals":"solo"}"`,"primary"));
}
function logsView(g,u){return `<div class=layout><div class=stack>${card("Journal d’exploitation",`<ul class=feed>${u.log.map(x=>`<li><time>J${Math.floor((x.t+96)/288)+1}</time>${e(x.msg)}</li>`).join("")}</ul>`)}${card("Journal d’accès et de remise à zéro",`<p class=meta>Horodatage et type d’événement seulement. Pas d’e-mail, d’IP ni de code dans les journaux du jeu.</p><ul class=feed>${u.audit.map(x=>`<li><time>${when(x.at)}</time>${e(x.event)}</li>`).join("")}</ul>`)}</div><aside>${card("Jalons facultatifs",u.goals.map(x=>row(e(x.title),x.done?"Validé":money(x.reward))).join(""))}</aside></div>`;}
function sourcesView(){return card("Données, sources et limites",`<p>Rejeu 2025, pas de direct. Les quatre concessions, les coûts du jeu et les concurrents restent fictifs. L’hydro correspond à un indice régional et à la pluie retardée, pas au débit d’un barrage.</p><ul class=feed>
<li><a href="https://open-meteo.com/en/docs/historical-weather-api" rel=noopener target=_blank>Open-Meteo / Copernicus ERA5 (CC BY 4.0)</a> : quatre séries horaires météo.</li>
<li><a href="https://odre.opendatasoft.com/explore/dataset/eco2mix-regional-cons-def/" rel=noopener target=_blank>RTE éCO₂mix / ODRÉ (Licence Ouverte v2.0)</a> : demande et production PACA, pas de 30 min. Trois points absents remplacés par le dernier point valide.</li>
<li><a href="https://api.energy-charts.info/" rel=noopener target=_blank>Fraunhofer ISE Energy-Charts.info ; SMARD.de / Bundesnetzagentur (CC BY 4.0)</a> : prix français day-ahead 2025.</li>
<li><a href="https://github.com/coinmetrics/data" rel=noopener target=_blank>Coin Metrics (CC BY-NC 4.0)</a> · <a href="https://data.ecb.europa.eu/data/datasets/EXR/EXR.D.USD.EUR.SP00.A" rel=noopener target=_blank>BCE</a> : références des marchés crypto et taux de change (noms fictifs en jeu) ; <a href="https://support.bitmain.com/hc/en-us/articles/31321354157593-S21-Pro-Specification" rel=noopener target=_blank>Bitmain</a> : données ASIC.</li>
<li><a href="https://www.vestas.com/en/energy-solutions/onshore-wind-turbines/4-mw-platform/V150-4-2-MW" rel=noopener target=_blank>Vestas V150</a> · <a href="https://www.tesla.com/megapack/design" rel=noopener target=_blank>Tesla Megapack</a> · <a href="https://analysesetdonnees.rte-france.com/bilan-electrique-2025/emissions" rel=noopener target=_blank>Facteurs carbone RTE</a>.</li></ul>
<p>Cartographie : limites <a href="https://geo.api.gouv.fr/" rel="noopener" target="_blank">IGN et Etalab</a>, pays et routes <a href="https://www.naturalearthdata.com/about/terms-of-use/" rel="noopener" target="_blank">Natural Earth</a>, relief de <a href="https://registry.opendata.aws/terrain-tiles/" rel="noopener" target="_blank">Mapzen Terrain Tiles</a> (NASA / données Copernicus, <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" rel="noopener" target="_blank">crédits détaillés</a>). Les concessions et liaisons ne reproduisent pas le réseau réel.</p><p>Les profils français hors PACA viennent aussi de RTE et ODRÉ ; les profils nationaux belge, allemand et espagnol et leurs repères de prix proviennent d’Energy-Charts.info. Une correction météorologique de jeu est appliquée à la demande de chaque secteur. Les contrats, marchés publics, actions, remplissage régional et adjudications sont fictifs.</p><p>Le moteur, l’argent et la sauvegarde sont sur le serveur. Le navigateur reçoit les chiffres et les commandes utiles à l’écran, pas les fichiers d’archives ni le résultat futur d’une enchère.</p>`);}
const WIKI={
 clock:{name:"Horloge et veille",nav:"ops",body:"La partie n’a pas de tours. ×1, ×4 et ×16 font avancer le temps tant que la partie est ouverte. La veille avance plus lentement, pour une durée de 6, 12, 24 ou 48 heures réelles. En campagne solo, une offensive importante ou une urgence réseau peut déclencher une pause de sécurité. Reprendre sans répondre laisse l’échéance avancer."},
 grid:{name:"Réseau, météo et stockage",nav:"map",body:"Compare la production à la demande de chaque secteur. Le soleil, les rafales et le froid changent les volumes. Les services essentiels passent avant l’industrie et le minage sur réseau. Une batterie ne crée pas d’énergie : charger ou décharger depuis un autre secteur réserve de la place sur la liaison."},
 build:{name:"Construire et raccorder",nav:"projects",body:"Choisis une concession, monte le financement et attends l’avis municipal. Après le permis, lance le chantier. Une installation livrée ne produit rien tant que son raccordement et son démarrage ne sont pas commandés. Un créneau prioritaire réduit un délai, sans garantir le permis."},
 fuels:{name:"Bourse de l’énergie et ressources",nav:"fuels",body:"L’électricité s’échange en €/MWh, le gaz en €/MWh PCI et le pétrole en €/baril. L’hydrogène se vend au kg. Les achats de combustible garnissent un stock : tes groupes thermiques peuvent le consommer pour produire. Quand l’électricité monte, un importateur paie plus et un exportateur peut gagner davantage."},
 carbon:{name:"Quotas et coût du carbone",nav:"carbon",body:"Chaque tonne de CO₂ direct doit être couverte par un quota du jeu. Le gaz et le diesel de tes propres fermes comptent aussi. Compare les revenus aux coûts de combustible, de quotas et à la marge disponible au lieu de décider uniquement sur la puissance."},
 mining:{name:"Cryptos, hangars et minage",nav:"mining",body:"Un ASIC et une grappe CPU ne travaillent pas sur les mêmes réseaux. Compare leur puissance et leur consommation. En propre : choisis un hangar, réponds à la mairie, aménage, commande, raccorde et démarre. En colocation : le contrat remplace le hangar. Garde les récompenses ou vends-les. La seed est un identifiant fictif, jamais une clé réelle."},
 stocks:{name:"Bourse des sociétés, OPA et fusion",nav:"rivals",body:"Les concurrents ont une valeur, des projets et des parts à vendre. Acheter un bloc te donne une participation, pas le contrôle. Une OPA cherche à racheter les titres restants ; une fusion a ses propres conditions. Les décisions d’un rival peuvent déplacer le prix régional ou bloquer une concession."},
 muni:{name:"Négociations, intégrité et sanctions",nav:"mining",body:"Lis le message de la mairie et compare le coût de tes engagements : aucun choix ne garantit le permis. Un arrangement peut finir en perte sèche, contrôle ou tribunal. Accepter le jugement simplifié et demander une audience n’ont pas le même coût ni le même risque."},
 goals:{name:"Objectif de la campagne",nav:"map",body:"Bâtis un groupe qui peut rester rentable malgré les chocs. Un producteur dépend du réseau et des contrats ; un mineur dépend du courant et de ses débouchés. Diversifie-toi à ton rythme. Le guide ne change pas le budget, la difficulté ni les actions des concurrents."}
};
let wikiFilter="",wikiFocus="all";
function wikiView(){
 const q=wikiFilter.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
 const entries=Object.entries(WIKI).filter(([k,a])=>(wikiFocus==="all"||wikiFocus===k)&&(!q||(" "+a.name+" "+a.body).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").includes(q)));
 return `<header class=hub-library-hero><p class=label>DOCUMENTATION / CONDUITE ET FINANCE</p><h2>Wiki interne</h2><p>Retrouve une règle ou un terme sans réactiver le tutoriel.</p></header>
 <form id=wiki-search class=hub-search><label>Rechercher une notion<input id=wiki-query type=search name=q value="${e(wikiFilter)}" placeholder="Ex. quotas, OPA, stockage"></label><button type=submit class="btn primary">Rechercher</button></form>
 <div class=hub-wiki-shell><nav class="card hub-wiki-index" aria-label="Index du wiki">${button("wiki-topic","Toutes les fiches",'data-k="all"',wikiFocus==="all"?"primary":"ghost")}${Object.entries(WIKI).map(([k,a])=>button("wiki-topic",e(a.name),`data-k="${k}" aria-pressed="${wikiFocus===k}"`,wikiFocus===k?"primary":"ghost")).join("")}</nav>
 <section class="card hub-wiki-article"><p class=label>${entries.length} FICHE${entries.length===1?"":"S"}</p>${entries.length===1?entries.map(([,a])=>`<article><h3>${e(a.name)}</h3><p>${e(a.body)}</p>${snapshot?.game.hq?button("hub-route","Ouvrir le poste",`data-v="${a.nav}"`,"primary"):""}</article>`).join(""):entries.length?`<div class=hub-wiki-list>${entries.map(([k,a])=>button("wiki-topic",e(a.name)+ " ↗",`data-k="${k}"`,"ghost")).join("")}</div>`:"<p>Aucune notion ne correspond. Essaie un autre terme ou affiche tout.</p>"}</section></div>`;
}
const asicViewControl="button,summary,a[href],[tabindex]";
function asicFocusKey(node){
 const detail=node.closest("details")?.getAttribute("data-live-details");
 if(node.id)return JSON.stringify([node.tagName,"id",node.id]);
 if(node.matches("summary"))return detail?JSON.stringify(["summary",detail]):null;
 const data=[...node.attributes].filter(a=>a.name.startsWith("data-")).map(a=>[a.name,a.value]).sort(([a],[b])=>a.localeCompare(b));
 if(!data.length&&!node.hasAttribute("href"))return null;
 return JSON.stringify([node.tagName,detail,node.closest(".mine-tabs")!==null,node.getAttribute("href"),data]);
}
function asicReplacePanel(panel,html,force,section){
 const mounted=panel.firstElementChild?.matches(".mine-page")&&panel.voltAsicSection===section;
 if(mounted&&!force&&panel.voltRoomMarkup===html)return;
 const active=panel.ownerDocument?.activeElement;
 const focus=mounted&&!force&&active?.matches(asicViewControl)&&panel.contains(active)?asicFocusKey(active):null;
 panel.innerHTML=html;panel.voltRoomMarkup=html;panel.voltAsicSection=section;
 if(focus){
  const next=[...panel.querySelectorAll(asicViewControl)].filter(n=>asicFocusKey(n)===focus&&!n.matches(":disabled")&&!n.closest("[hidden]"));
  if(next.length===1)next[0].focus({preventScroll:true});
 }
}

let atlasScopeTemplates=null;
function atlasScopePatch(panel,x){
 if(!atlasVectorWanted){euroReplace(panel,atlasDashboard(x.game,x.ui));return;}
 const cache=atlasScopeTemplates??=new Map();
 let render=cache.get(mapscope);
 if(!render){
  const template=document.createElement("template");
  template.innerHTML=atlasDashboard(x.game,x.ui);
  render={template,active:euroActive};cache.set(mapscope,render);
 }
 euroActive=render.active;
 euroReplace(panel,"",render.template);
}
function show(x,force=false){
 atlasScopeTemplates=null;
 snapshot=x;
 if(!force&&voltMenuInteraction())return;
 const scope=JSON.stringify([x.game.hq,hubScreen,tab,pcDirectory,pcPart(tab),tab==="map"?[mapscope,zone,euroInspect,euroGeoPicked?.pt]:null]);
 const saved=scope===voltLastMenuScope?voltMenuCapture(document):null;
 paintView(x,force);
 voltLastMenuScope=scope;
 if(saved)voltMenuRestore(document,saved);
}
function paintView(x,force=false){
 if(typeof scadaChartLeave==="function")scadaChartLeave(hubScreen==="game"&&!pcDirectory&&uiVisibleShell()?tab:null);
 if(typeof atlasVectorStop==="function"&&(hubScreen!=="game"||tab!=="map"||pcDirectory||!uiVisibleShell()))atlasVectorStop();
 workspaceUpdate(x.game,tab);
 workspaceInspectorUpdate(x);
 pcMiningAlertUpdate(x.game);
 osSync(x.game);
 if(hubScreen==="game"&&x.game.hq){pcRouteSync(tab);navigation();}
 $("game").dataset.view=hubScreen==="game"?(typeof pcDirectory!=="undefined"&&pcDirectory?"department-"+pcDirectory:tab):hubScreen;
 if(hubScreen!=="game"&&hubScreen!=="configure"){
  delete $("main").dataset.deskPilot;
  $("nav").hidden=true;if(force||!$("game").firstElementChild)$("game").innerHTML=hubRefView(x);else if(hubScreen==="home")updateHubValues(x.game);return;
 }
 if(x.game.hq===null){$("nav").hidden=true;euroReplace($("game"),campaignView(x));return;}
 $("nav").hidden=false;if(!$("viewpanel")){$("game").innerHTML=header(x.game);navigation();workspaceUpdate(x.game,tab);}
 const ndh=$("nordhavn-accord"), accord=x.game.nordhavnAccord;
 if(ndh){
  const section=accord&&["ops","market","overview","map"].includes(tab)?'<section class="tile"><h3>Accord Nordhavn · '+(accord.active?"bonus actif":"bonus terminé")+'</h3>'+
   (accord.active?row("Fin du bonus",e(caseMoment(accord.end)))+row("Versements · périodes",e(accord.periods+" / 10"))+
    row("Primes de livraison reçues",money(accord.total))+row("Prochain versement",e(caseMoment(accord.nextPayment)))+(accord.perk?row("Rabais actif",e(accord.perk)):row("Bonus financier",accord.projectFacility?"Fonds pour le premier chantier nucléaire":"Dossier financé ou offre close")):
    row("Renouvellement possible à partir de",e(caseMoment(accord.next)))+row("Renouvellements sur 365 jours",e(accord.renewals+" / 2"))+
    (accord.eligible?button("euro-boost-renew-review","Voir le renouvellement",`data-q="${e(String(accord.end))}"`,"primary"):""))+'</section>':"";
  if(ndh._accordHTML!==section){ndh._accordHTML=section;ndh.innerHTML=section;}
 }
 const briefEl=$("briefpanel"),briefHtml=(tab==="map"?shiftDeck(x.game):"")+(x.game.safety||voltShowMarketBrief(tab)?brief(x.game):"");
 if(briefEl&&briefEl.voltBrief!==briefHtml){briefEl.innerHTML=briefHtml;briefEl.voltBrief=briefHtml;}
 updateHud(x.game,x.ui);
 voltMountPostRoom(x,tab,pcPart(tab));
 const ar=$("agenda-rail"), ag=tab==="agenda"||tab==="settings"||pcDirectory||!voltAgendaRailAllowed(x.game)?"":vdAgendaBadge(x.game);
 if(ar&&ar.voltAgendaMarkup!==ag){ar.innerHTML=ag;ar.voltAgendaMarkup=ag;}

 if(typeof pcDirectory!=="undefined"&&pcDirectory){
  if(briefEl){briefEl.replaceChildren();briefEl.voltBrief="";}$("advisory-rail")?.replaceChildren();$("agency-panel")?.replaceChildren();
  $("post-section-index")?.replaceChildren();if($("post-section-index"))$("post-section-index").voltRaw="";
  if(typeof uiDeskPilot==="function")uiDeskPilot(x.game,x.ui);
  pcShowDirectory($("viewpanel"),x.game);return;
 }
 if($("advisory-rail"))$("advisory-rail").innerHTML=voltShowMarketBrief(tab)&&x.game.consult&&tab!=="advisory"?consultBanner(x.game.consult):"";
 if(typeof uiDeskPilot==="function")uiDeskPilot(x.game,x.ui);
 if(typeof uiCampaignStatus==="function")uiCampaignStatus(x.game);
 if($("vd-desk-context")&&$("vd-campaign-status")?.parentElement!==$("vd-desk-context"))$("vd-desk-context").prepend($("vd-campaign-status"));
 if(typeof crisisAlert==="function")crisisAlert(x.game.energyCrisis);
 const editing=document.activeElement?.closest("#viewpanel input,#viewpanel select,#viewpanel textarea");
 const panel=$("viewpanel"), patchScope=tab+"/"+(pcPart(tab)??"");
 const miningForm=tab==="mining"&&mineTab==="configure";
 const stableOS=uiVisibleShell()&&(!["map","arena","mining"].includes(tab)||miningForm);
 const patchOS=stableOS&&panel.uiPatchScope===patchScope&&(!force||miningForm&&editing);
 panel.uiPatchScope=stableOS?patchScope:null;
 if(tab==="projects"&&!force&&document.activeElement?.matches("[data-dossier-express] button"))return;
 if(tab==="mining"&&mineTab!=="compute"&&!force&&$("viewpanel").firstElementChild?.matches(".mine-page")&&vdBankGestureActive())return;
 if(((editing&&!patchOS)||tab==="connections"&&!patchOS&&document.activeElement?.closest("#line-planner")||cameras.drag||worldContext?.drag||euroGesture||(tab==="mining"&&typeof mineFloorDrag!=="undefined"&&mineFloorDrag))&&!force){
  if(editing&&tab==="mining"&&typeof scadaChartStation==="function")scadaChartStation(panel,x,tab,pcPart(tab));
  return;
 }
 const r={overview:companyDesk,map:atlasDashboard,offshore:lot4OffshoreScreen,upstream:lot4UpstreamScreen,ops:operations,plant:plantView,connections:connectionsDesk,market:bankPortal,powerdesk:contractsRetours,cryptomarket:cryptoRetours,xchmarket:xchMarketScreen,carbon:carbonRegistry,arena:arenaRetours,marketref:marketObservatory,advisory:advisoryScreen,guide:guideView,archive:hubArchive,mining:mineWorkshop,rivals:equityRetours,log:hubJournal,sources:sourcesView,fuels:energyRetours,tenders:(g,u)=>nuclearCampaignPanel(g,u.nuclearCampaign)+tenderBoard(g,u),projects:projectBoard,wiki:wikiView,agenda:vdAgendaDesk,operator:voltOperatorDesk,settings:voltPreferencesDesk};
 if(typeof lot4ConduitePanels==="function"&&tab==="ops"){const original=r.ops;r.ops=(g,u)=>original(g,u)+lot4ConduitePanels(u);}
 if(typeof lot4OffshoreScreen==="function"&&tab==="connections"&&x.ui.offshore?.sites.length){const original=r.connections;r.connections=(g,u)=>card("Raccordement sous-marin",'<p>Consulte la longueur, les pertes et le plafond du câble marin avant d’engager un lot.</p>'+button("view","Planifier un raccordement offshore",'data-v="offshore"',"ghost"))+original(g,u);}
 if(tab==="mining"&&mineTab==="compute"){const render=r.mining;r.mining=(g,u)=>vdCompute7Desk(g,u)+render(g,u);}
 if(tab==="ops"){const render=r.ops;r.ops=(g,u)=>render(g,u)+vdCompute7Desk(g,u);}
 if(tab==="plant"){const render=r.plant;r.plant=(g,u)=>render(g,u)+vdMix7Desk(g,u,"operations");}
 if(typeof privateLinksDesk==="function"&&tab==="connections"){const render=r.connections;r.connections=(g,u)=>privateLinksDesk(g,u)+render(g,u);}
 if(typeof privateLinksDesk==="function"&&tab==="ops"&&x.ui.privateLinks?.links.length){const render=r.ops;r.ops=(g,u)=>render(g,u)+privateLinksDesk(g,u);}
 if(typeof privateLinksAtlas==="function"&&tab==="map"){const render=r.map;r.map=(g,u)=>render(g,u)+privateLinksAtlas(g,u);}
 if(typeof competitionJournal==="function"){
  if(tab==="rivals"){const render=r.rivals;r.rivals=(g,u)=>competitionJournal(g,u,"markets")+render(g,u);}
  if(tab==="map"){const render=r.map;r.map=(g,u)=>render(g,u)+competitionJournal(g,u,"atlas");}
  if(tab==="offshore"){const render=r.offshore;r.offshore=(g,u)=>render(g,u)+competitionJournal(g,u,"atlas");}
 }
 if(typeof crisisPanel==="function"&&["ops","mining","arena","marketref","powerdesk","rivals"].includes(tab)){const render=r[tab];r[tab]=(g,u)=>crisisPanel(g,u,tab)+render(g,u);}
 if(typeof marketPendingPanel==="function"&&["rivals","carbon","cryptomarket","xchmarket","offshore","upstream","connections","ops","mining","map","market"].includes(tab)){
  const render=r[tab];
  r[tab]=(g,u)=>marketPendingPanel(tab)+render(g,u);
 }
 if(typeof adminBrief==="function"&&uiVisibleShell()){
  const brief=adminBrief(tab,pcPart(tab)),render=r[tab];
  if(brief&&render)r[tab]=(g,u)=>brief+render(g,u);
 }
 if(typeof scadaBrief==="function"&&uiVisibleShell()&&tab!=="connections"){
  const brief=scadaBrief(tab,pcPart(tab),x.game),render=r[tab];
  if(brief&&render)r[tab]=(g,u)=>brief+render(g,u);
 }
 stationUpdate(tab,x,zone);
 if(tab==="projects")keepProjectDisclosures($("viewpanel"));
 const benchmarkTarget=tab==="map"&&benchmarkRival!=null?x.ui.competitors?.find(r=>r.i===benchmarkRival&&atlasRivalKind(r)==="base"):null;
 if(tab==="map"&&benchmarkRival!=null){
  benchmarkRival=null;
  if(benchmarkTarget){zone=benchmarkTarget.z;euAssetId=null;euroRivalKey=atlasRivalKey(benchmarkTarget);}
 }
 if(tab==="map"){
  euroReplace($("viewpanel"),r[tab](x.game,x.ui));
  if(typeof atlasVectorRender==="function")atlasVectorRender($("viewpanel"),x);
  if(x.view==="map"&&acquisitionConcessionJump&&mapscope==="local"){
   acquisitionConcessionJump=false;const t=$("atlas-sector-actions");t?.scrollIntoView({block:"start"});t?.querySelector(".atlas-sector-primary button, .atlas-sector-primary input")?.focus({preventScroll:true});
  }
 }
 else if(patchOS){
  uiPatchMarkup(panel,r[tab](x.game,x.ui));
  if(tab==="market")panel.vdBankMarkup=null;
 }
 else if(tab==="market")vdBankReplace($("viewpanel"),r[tab](x.game,x.ui),force);
 else if(tab==="arena"){
  const view=$("viewpanel"),list=view.querySelector(".intel-list"),scroll=list?.scrollTop;
  const focus=list?.contains(document.activeElement)?document.activeElement?.dataset?.k:null;
  view.innerHTML=r[tab](x.game,x.ui);
  const updated=view.querySelector(".intel-list");
  if(updated&&scroll!=null)updated.scrollTop=scroll;
  if(updated&&/^[0-9]+$/.test(focus??""))updated.querySelector('[data-k="'+focus+'"]')?.focus({preventScroll:true});
 }else if(tab==="mining"&&mineTab==="compute")gpuReplacePanel($("viewpanel"),r[tab](x.game,x.ui),force);
 else if(tab==="mining"){
  const panel=$("viewpanel");
  if(!force&&panel.firstElementChild?.matches(".mine-page")&&panel.voltAsicSection===mineTab){
   for(const detail of panel.querySelectorAll("details[data-live-details]")){
    if(detail.open)liveDisclosures.add(detail.dataset.liveDetails);
    else liveDisclosures.delete(detail.dataset.liveDetails);
   }
  }
  asicReplacePanel(panel,r[tab](x.game,x.ui),force,mineTab);
 }
 else if(tab==="ops")pcReplaceOperations($("viewpanel"),r[tab](x.game,x.ui),force);
 else if(tab==="connections"){
  const vp=$("viewpanel"),html=connectionsDesk(x.game,x.ui);
  if(force||!vp.firstElementChild||vp.voltConnections!==html){vp.innerHTML=html;vp.voltConnections=html;}
  if(x.view==="connections"&&acquisitionGridJump){
   acquisitionGridJump=false;const t=$("acquisition-grid-options");t?.scrollIntoView({block:"start"});t?.focus({preventScroll:true});
  }
 }
 else if(tab==="agenda"||tab==="operator"||tab==="settings"){
  const vp=$("viewpanel"),html=r[tab](x.game,x.ui);
  if(!vp.firstElementChild||(force&&tab!=="settings")||vp.voltAgendaMarkup!==html){vp.innerHTML=html;vp.voltAgendaMarkup=html;}
 }
 else $("viewpanel").innerHTML=r[tab](x.game,x.ui);
 if(typeof scadaChartStation==="function")scadaChartStation(panel,x,tab,pcPart(tab));
 voltPostIndex();
 if(tab==="map"&&x.view==="map"&&vdAgendaHeat){
  const key=vdAgendaHeat;vdAgendaHeat=null;
  const q=x.ui.atlasInvest?.prospects?.find(x=>x.key===key);
  if(q){atlasHeatContext=prospectIdentity(q);atlasImplantContext={h:null,point:{pt:[q.lon,q.lat],country:q.country},home:false};modal(atlasHeatDialog(q,x.game.cash,x.ui.atlasInvest.financing));}
 }
 workspaceMoveTarget(tab);
 lineDossierFocus();
 atlasFinanceSync(x);
 if(tab==="mining"&&mineTab==="configure")mineReadinessSync(x.game,x.ui.workshop);
 if(tab==="mining"&&mineJump){mineJump=false;const detail=pcMiningGuide?.target===mineRoomId?$("mine-guided-strategy")??$("mine-room-title"):$(mineTab==="room"?"mine-room-title":"mine-lot-detail");detail?.scrollIntoView({block:"start"});detail?.focus({preventScroll:true});}
 if(tab==="plant"&&opsAssetJump){opsAssetJump=false;$("live-asset-desk")?.scrollIntoView({block:"start"});}
 if(tab==="arena"&&concessionJump&&concessionScroll())concessionJump=false;
 pcFocusAlert(tab);
 pcJumpSection(tab);
 if(tab==="fuels"&&x.view==="fuels")gasAgendaFocus();
 companyFocusPriority(tab);
 refreshCast(tab,x.game);
 if(tab==="map"&&mapscope==="local"&&x.game.hq==="aix")updateCamera();
 if(benchmarkTarget)euroFocus(benchmarkTarget.geo,70);
 vdAgendaBankResolve(tab);
 if(typeof vdAgendaResolveExact==="function")vdAgendaResolveExact(x,tab);
}
async function read(force=false){
 if(!active||snapshot?.game.hq===null&&!force)return;
 if(polling){if(force)read.again=true;return;}
 polling=true;const wanted=tab;
 try{const x=await api("/api/play",{op:"read",view:wanted});
  if(x.status===401){uiConnectionSet("Session à rouvrir");await boot();return;}
 uiConnectionSet(x.ok?"Connecté · relevé reçu":"Relevé indisponible");
 if(x.ok&&wanted===tab){
   if(pcEntryPending){
    pcEntryPending=false;
    const entry=pcEntry(x.game);
    if(entry){
     hubScreen="game";hubView=tab=entry;navigation();
     // Le fragment peut avoir changé pendant la première lecture.
     if(entry!==x.view){read.again=true;return x;}
    }
   }
   show(x,force);
  }else if(!x.ok&&force)toast(x.error);return x;
 }catch{uiConnectionSet("Connexion interrompue · dernier relevé");if(force)toast("Connexion au serveur interrompue.");}
 finally{polling=false;if(read.again){read.again=false;queueMicrotask(()=>void read(true));}}
}
let competitionResumePending=null,vdAgendaBankTarget=null;
function vdAgendaBankResolve(view){
 if(!vdAgendaBankTarget)return;
 if(view!=="market"||vdBankTab!=="credit"){vdAgendaBankTarget=null;return;}
 if(snapshot?.view!=="market")return;
 const t=vdAgendaBankTarget;vdAgendaBankTarget=null;
 if(t.kind==="loan"){openTermSchedule(t.id,t.at);return;}
 const el=$("vd-bank-term-offer-"+t.id);
 if(el){el.scrollIntoView({block:"nearest"});el.focus({preventScroll:true});}
 else toast("L’offre n’est plus disponible.");
}
function competitionResumeMarkup(q,payload){
 const label=payload.op==="shift"?"Activer la veille sans répondre":"Reprendre sans répondre";
 return '<div class="modal-card"><p class=label>CONDUITE / DÉCISION CONCURRENTIELLE</p><h2>Une offensive attend ta réponse</h2>'+
  '<p><strong>'+e(q.title)+' · '+e(q.name)+'</strong></p>'+
  row("Échéance",e(caseMoment(q.at)))+row("Coût de la réponse",money(q.cost))+
  '<p class=warn>Si tu reprends et laisses passer l’échéance sans répondre, la perte sera de <strong>'+money(q.risk)+'</strong>.</p>'+
  '<div class=group>'+button("competition-resume-view","Voir l’offensive",'autofocus',"primary")+
  button("competition-resume-confirm",label,"","danger")+button("close","Rester en pause","","ghost")+'</div></div>';
}
async function command(payload,stationApproved=false){
 if(busy||!active)return;
 if(!stationApproved&&stationReview(payload,snapshot,tab))return;
 busy=true;const v=tab;
 const aa=payload.action, previousLots=aa?.type==="fleetOrder"?new Set(snapshot?.ui?.workshop?.fleet.map(x=>x.id)??[]):null, rebel=aa&&(aa.type==="plantIntegrity"||aa.type==="integrityMandate"||aa.type==="shadowReply"&&aa.k==="accept"||aa.type==="warehouseIntegrity"&&["cash","crypto"].includes(aa.k));
 const current=rebel?document.querySelector("#agency-panel [data-rebel]"):null;
 const charge=current&&["rebel","glam"].includes(current.dataset.rebel);
 if(charge)current.classList.add("station-charging");
 try{const x=await api("/api/play",{...payload,view:v});if(x.status===401){await boot();return;}
 if(payload.op==="action")castReaction(v,x);
 if(x.ok){if(x.msg)toast(x.msg);if(v===tab){
  if(previousLots&&!x.rejected){mineStudy=null;mineSelected=x.ui.workshop?.fleet?.find(l=>!previousLots.has(l.id))?.id??0;mineTab="fleet";mineJump=true;}
  show(x,true);
  if(x.resumeReview){
   competitionResumePending={...payload,competitionAck:x.resumeReview.key};
   modal(competitionResumeMarkup(x.resumeReview,payload));
  }
 }}else{toast(x.error);if(v===tab)refreshCast(v,snapshot?.game);}return x;
 }catch{toast("Commande non confirmée. Réessaie après vérification.");}
 finally{busy=false;current?.classList.remove("station-charging");}
}
let exportBusy=false;
async function ownerExport(){
 try{
  const r=await fetch("/api/admin/export",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}",cache:"no-store",credentials:"same-origin"});
  if(!r.ok){toast("Export indisponible. Vérifie ta session.");return;}
  const saved=await r.json();
  try{await validateCampaignCopy(saved);}catch(err){toast(err instanceof Error?err.message:"Copie illisible.");return;}
  const url=URL.createObjectURL(new Blob([JSON.stringify(saved)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download="Volt-Dominion-copie-sauvegarde.json";
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Copie vérifiée : téléchargement lancé.");
 }catch{toast("Impossible de préparer la copie.");}
}
function euroCurrent(id){
 const u=snapshot?.ui;
 return u?.atlasInvest?.rivals.find(r=>r.i===id)?.european??u?.rivals?.find(r=>r.i===id)?.european??null;
}
function euroCabinetBook(){return snapshot?.ui?.atlasInvest?.structures??snapshot?.ui?.europeanStructures;}
function euroDealDialog(q){
 if(!q)return "";
 let body='<p>'+e(q.country)+' · '+e(q.city??"")+'. Le contrôle est acheté sur fonds propres ; les installations ne changent ni de pays ni de réseau.</p>';
 if(!q.progress.ready){
  const p=q.progress;
  const item=(ok,title,detail,action="")=>'<li><strong>'+(ok?"Validé : ":"À faire : ")+title+'</strong><p>'+detail+'</p>'+action+'</li>';
  const network=button("euro-unlock-route","Ouvrir les raccordements",`data-k="network" data-id="${q.i}"`,"primary");
  const office=button("euro-unlock-route","Gérer le siège",'data-k="office"',"ghost");
  return '<p class=label>CABINET INTERNATIONAL</p><h2>'+e(q.name)+'</h2>'+body+
   '<h3>Palier requis · '+e(p.tier)+'</h3><p>Ces conditions débloquent la négociation à 51 % ou 100 %. Le prix du bloc de 5 % affiché sur la carte n’est pas le prix du rachat.</p><ul>'+
   item(p.rep>=70,"Réputation · "+e(p.rep)+" / 70",p.rep>=70?"Seuil atteint.":"Fais monter ta réputation jusqu’à 70 sur 100.")+
   item(p.sites>=2,"Secteurs raccordés · "+e(p.sites)+" / 2",p.sites>=2?"Seuil atteint.":"Raccorde un deuxième secteur au réseau du groupe. Une concession ou un chantier seul ne suffit pas.",p.sites<2?network:"")+
   item(p.hqReady,"Siège opérationnel",p.hqReady?"Siège actif, loué ou détenu.":"Active un siège dans un bâtiment loué ou détenu. La domiciliation ne suffit pas.",p.hqReady?"":office)+'</ul>'+
   button("close","Fermer","","ghost");
 }
 const declared=q.funds.declared, available=Math.max(0,declared);
 const hasClosingTotal=(q.stage==="accepted"||q.stage==="counter")&&Number.isFinite(q.total);
 const fundsBlocked=hasClosingTotal&&q.reason?.startsWith("Fonds propres insuffisants :");
 const capitalGap=hasClosingTotal?Math.max(0,q.total-declared):0;
 const gapLabel=n=>new Intl.NumberFormat("fr-FR",{maximumFractionDigits:1}).format(n)+" k€";
 const fundingNotice=fundsBlocked?'<p class=warn><strong>Signature bloquée : trésorerie insuffisante.</strong> Aucun paiement effectué.</p>'+
  (declared<0?row("Caisse à rétablir",money(-declared)):"")+
  row("Trésorerie supplémentaire nécessaire",e(gapLabel(capitalGap)))+
  (declared<0?'<p class=meta>Ce montant couvre le déficit actuel et le paiement du rachat. Le déficit de caisse n’est pas un frais de rachat.</p>':""):"";
 const unavailable='<button class="btn danger" type="button" disabled aria-describedby="euro-sign-block">Signer et payer</button>';
 const closing=q.reason?'<div id="euro-sign-block">'+(fundingNotice||'<p class=warn>'+e(q.reason)+'</p>')+
  (Number.isFinite(q.nextClose)?row("Prochaine signature possible",e(caseMoment(q.nextClose))):"")+'</div>'+unavailable+
  (q.financing?button("euro-finance-open","Voir le financement privé",`data-id="${q.i}" data-q="${e(q.token)}"`,"primary"):""):
  button("euro-sign","Signer et payer · "+money(q.total),`data-id="${q.i}" data-q="${e(q.token)}"`,"danger");
 const amounts= q.stage==="available"?"":'<div class=tile><h3>'+({counter:"Contre-offre du vendeur",accepted:"Le vendeur a accepté ton prix",refused:"Le vendeur refuse le prix"}[q.stage]??"Offre")+'</h3>'+
  row("Ton offre initiale",money(q.bid))+row("Capital visé",unit(q.share,"%"))+
  (q.stage==="refused"?'<p>Tu peux revenir avec un prix différent, sans frais.</p>':
   row("Prix des titres",money(q.price))+row("Frais de clôture",money(q.fee))+row("Total à verser",money(q.total))+row("Expiration",e(caseMoment(q.expires)))+
   closing)+'</div>';
 const company=q.company?'<p><strong>'+e(q.company.name)+'</strong> · '+e(q.company.formName)+' · '+e(q.company.countryName)+' · '+e(q.company.regimeName)+'.</p>':
  button("euro-company-open","Mandater un avocat",`data-id="${q.i}"`,"ghost");
 return '<p class=label>CAPITAL / NÉGOCIATION EUROPÉENNE</p><h2>'+e(q.name)+'</h2>'+body+
  '<p>'+e(q.funds.review?"Un contrôle bancaire est en cours. ":"")+'Seule la trésorerie déclarée peut financer le rachat.</p>'+row("Trésorerie déclarée du groupe",money(declared))+row("Disponible pour le rachat",money(available))+
  (q.funds.hasAuxiliary||q.funds.auxiliary>0?row("Compte auxiliaire exclu du financement",money(q.funds.auxiliary)):"")+amounts+
  '<div class=tile><h3>Discuter le prix</h3><label>Capital visé <select id=euro-deal-mode><option value=majority>51 % (majorité)</option><option value=full '+(q.share===100?"selected":"")+'>100 %</option></select></label>'+
  '<label>Proposition en k€ <input id=euro-deal-amount type=number min=1 max=500000 step=1 value="'+(q.bid??q.reference)+'"></label>'+
  '<p class=meta>Le vendeur peut accepter, refuser ou répondre par une contre-offre. La discussion seule ne débite rien.</p>'+
  button("euro-talk","Soumettre une proposition",`data-id="${q.i}"`,"primary")+'</div><h3>Structure juridique</h3>'+company+button("close","Fermer","","ghost");
}
function euroFinanceDialog(q){
 const f=q?.financing;if(!f)return "";
 return '<p class=label>ACQUISITION / DEVIS DE FINANCEMENT</p><h2>'+e(q.name)+'</h2>'+
  '<p>Un seul financement privé pour la première prise de contrôle européenne. Le fonds paie directement sa part du rachat. Aucune écriture avant confirmation.</p>'+
  row("Total de la transaction",money(q.total))+row("Apport prélevé sur ta caisse",money(f.upfront))+
  row("Capital emprunté",money(f.amount))+row("Trésorerie restante",money(f.residual))+
  row("Taux annuel fixe",unit(f.rate*100,"%"))+row("Mensualités",e(String(f.term))+" × "+money(f.payment))+
  (f.nordhavn?'<div class=tile><h3>Accord Nordhavn · 90 jours simulés</h3><p>+35 % sur l’électricité livrée au public, minimum 2 M€ pour chacune des dix périodes. Jusqu’à +30 % de puissance disponible, sans dépasser la puissance nominale. Un rabais par période.</p>'+
  row("Premier prélèvement",e(caseMoment(f.firstDue)))+row("Intérêts du différé ajoutés au capital",money(f.graceInterest))+
  '<p>Renouvellement manuel après 200 jours de carence, 2 maximum sur 365 jours. Aucun report supplémentaire du prêt.</p></div>':"")+
  row("Intérêts estimés sur toute la durée",money(f.interest))+row("Expiration de l’offre",e(caseMoment(q.expires)))+
  (f.residual<1?'<p class=warn>Ce rachat utilise pratiquement toute ta trésorerie disponible.</p>':"")+
  '<p>Le prêt et ses échéances seront visibles dans Banque et Agenda. Le prochain rachat se fait sur fonds propres, après 7 jours simulés.</p>'+
  button("euro-finance-sign","Confirmer le prêt et signer le rachat",`data-id="${q.i}" data-q="${e(q.token)}" data-funding="${e(f.key)}"`,"danger")+
  button("euro-deal-open","Retour sans engagement",`data-id="${q.i}"`,"ghost");
}
function euroCompanyDialog(q,book){
 const options=items=>Object.entries(items).map(([id,v])=>'<option value="'+e(id)+'">'+e(v.name)+'</option>').join("");
 const types=Object.values(book.forms).map(v=>'<li><strong>'+e(v.name)+'</strong> : '+money(v.extra)+' d’honoraires en plus, '+money(v.adminExtra??0)+' par clôture, délai '+unit(v.days??0,'j simulés')+'.</li>').join("");
 const regime=Object.entries(book.regimes).map(([k,v])=>'<li><strong>'+e(v.name)+'</strong> : impôt de base '+unit(v.tax,"%")+' ; '+money(v.admin)+' de frais par mois de jeu ; '+unit(v.payout,"%")+' du résultat distribuable versé au groupe.</li>').join("");
 return '<p class=label>CABINET D’AVOCATS / STRUCTURES INTERNATIONALES</p><h2>Créer ta structure</h2><p>Dossier : '+e(q.name)+'. Fiscalité fictive propre à Volt Dominion.</p>'+
  '<div class=group><label>Nom <input id=euro-company-name minlength=3 maxlength=54 placeholder="Nom de la société ou de la holding"></label><label>Type <select id=euro-company-form>'+options(book.forms)+'</select></label>'+
  '<label>Pays d’immatriculation <select id=euro-company-country>'+options(book.countries)+'</select></label><label>Régime <select id=euro-company-regime>'+options(book.regimes)+'</select></label></div>'+
  '<h3>Comparer les structures</h3><ul>'+types+'</ul><h3>Régimes</h3><ul>'+regime+'</ul><p class=meta>Le véhicule dédié sépare la structure juridique ; le prêt reste une dette du groupe et aucune nouvelle garantie n’est promise. Le pays choisi ne déplace pas la filiale.</p>'+
  (q.funds.hasAuxiliary||q.funds.auxiliary>0?'<p>Compte auxiliaire : '+money(q.funds.auxiliary)+' hors fonds disponibles.</p><label><input type=checkbox id=euro-company-disclose> Déclarer le compte auxiliaire au cabinet</label>':"")+
  '<p id=euro-company-error class=act-error role=status></p>'+
  button("euro-company-review","Voir le devis de l’avocat",`data-id="${q.i}"`,"primary")+button("euro-deal-open","Retour",`data-id="${q.i}"`,"ghost");
}
let euroCabinetPending=null,atlasImplantContext=null,atlasHeatContext=null;
let voltDialogSession=0,voltDialogRoute=0,voltDialogGeneration=0,voltDialogRequest=0;
let voltDialogReturn=null,voltDialogReturnPlace=null,voltDialogIntentOpener=null;
function voltDialogNewSession(){voltDialogSession++;}
function voltInvalidateDialogRoute(){voltDialogRoute++;}
function voltDialogPlace(){return JSON.stringify([hubScreen,tab,pcPart(tab),pcDirectory,location.hash]);}
function voltBeginDialogIntent(opener=document.activeElement){
 const d=$("modal");
 return {session:voltDialogSession,route:voltDialogRoute,place:voltDialogPlace(),generation:voltDialogGeneration,
  request:++voltDialogRequest,panelWasOpen:d.open,opener};
}
function voltDialogSameSession(i){return active&&i.session===voltDialogSession;}
function voltDialogIsCurrent(i){
 return voltDialogSameSession(i)&&i.route===voltDialogRoute&&i.place===voltDialogPlace()&&
  i.generation===voltDialogGeneration&&i.request===voltDialogRequest&&i.panelWasOpen===$("modal").open;
}
function voltUseDialogIntent(i,render){
 if(!voltDialogIsCurrent(i))return false;
 const previous=voltDialogIntentOpener;
 voltDialogIntentOpener=i.opener;
 try{render();return true;}finally{voltDialogIntentOpener=previous;}
}
window.addEventListener("hashchange",voltInvalidateDialogRoute);
function modal(mark){
 const d=$("modal");
 voltDialogGeneration++;
 if(!d.open){voltDialogReturn=voltDialogIntentOpener??document.activeElement;voltDialogReturnPlace=voltDialogSession+":"+voltDialogPlace();}
 if($("volt-notifications")?.parentNode===d)voltNotificationsPlace();
 d.innerHTML=mark;
 if(!d.open)d.showModal();
 if($("volt-notifications"))voltNotificationsPlace(d);
}
function openRotate(){
 rotateSeed=seed();
 modal(`<div class=label>Accès opérateur</div><h2>Renouveler la clé</h2><p>Ajoute cette clé comme <b>nouvelle entrée</b> dans ton authentificateur. Ne supprime l’ancienne qu’après confirmation.</p>${qrMarkup(rotateSeed)}
 <form id="rotate-form">${pinInput}<label>Code de l’ancienne entrée<input name="code" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="off"></label><label>Code de la nouvelle entrée<input name="newCode" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="off"></label><div class=group><button class="btn primary" type="submit">Renouveler et déconnecter les autres sessions</button>${button("close","Annuler",'type="button"',"ghost")}</div><p class=act-error id=rotate-error role=status></p></form>`);
}
$("modal").addEventListener("close",()=>{
 const d=$("modal");
 // Native close events are queued; an older one cannot clear a newly opened panel.
 if(d.open)return;
 voltDialogGeneration++;
 rotateSeed=null;
 const target=voltDialogReturn;
 const samePlace=voltDialogReturnPlace===voltDialogSession+":"+voltDialogPlace();
 voltDialogReturn=null;voltDialogReturnPlace=null;
 if($("volt-notifications")?.parentNode===d)voltNotificationsPlace();
 d.replaceChildren();
 if(samePlace&&target?.isConnected){target.focus({preventScroll:true});return;}
 if(document.activeElement===document.body||document.activeElement===d){
  const fallback=$("terminal-title");
  if(target?.isConnected)target.focus({preventScroll:true});
  else if(fallback?.isConnected){fallback.setAttribute("tabindex","-1");fallback.focus({preventScroll:true});}
 }
});
function openPassword(){
 modal(`<div class=label>Accès opérateur</div><h2>Changer le mot de passe</h2><p>Ta partie et ton authentificateur sont conservés. Utilise un code à 6 chiffres qui n’a pas déjà servi.</p><form id="password-form">${pinInput}${newPass("nextPass","Nouveau mot de passe")}${newPass("again","Confirme le nouveau mot de passe")}${passHelp}${codeInput}<div class=group><button class="btn primary" type="submit">Enregistrer le mot de passe</button>${button("close","Annuler",'type="button"',"ghost")}</div><p class=act-error id=password-error role=status></p></form>`);
}
function openReset(){
 modal(`<div class=label>Partie serveur</div><h2>Options de la partie</h2><p>La campagne solo se joue toujours avec des concurrents IA. Tu peux reprendre le guide sans remettre la partie à zéro.</p><div class=group>${button("hub-replay","Revoir tout le guide",'data-id="0"',"primary")}${button("hub-guide","Revoir une étape","","ghost")+button("hub-wiki","Ouvrir le wiki","","ghost")}</div><hr><h3>Accès</h3><p>Si ta clé d’authentification a été partagée, remplace-la sans effacer la partie.</p><div class=group>${button("password","Changer le mot de passe")}${button("rotate","Renouveler la clé")}</div><hr><h3>Remettre à zéro</h3><p class=warn>Efface cette exploitation serveur, sans effacer l’accès ni le journal de sécurité. Irréversible.</p><form id="reset-form"><label>Tape EFFACER<input name="confirm" required pattern="EFFACER" maxlength="7" autocomplete="off"></label>${codeInput}<div class=group><button class="btn danger" type=submit>Effacer la partie</button>${button("close","Annuler",'type="button"',"ghost")}</div><p class=act-error id="reset-error" role=status></p></form>`);
}
document.addEventListener("submit",async ev=>{
 const form=ev.target;
 if(form.id==="dispatch-policy-form"){
  ev.preventDefault();
  const btn=form.querySelector('button[type=submit]');if(btn.disabled||!form.reportValidity())return;
  const v=new FormData(form), txt=String(v.get("spotCeil")??"").trim();
  const spotCeil=txt===""?null:Number(txt);
  btn.disabled=true;
  try{const x=await command({op:"action",action:{type:"dispatchPolicy",k:String(v.get("profile")??""),spotCeil}});
   if(x?.ok&&(!x.rejected||(x.ui?.spotProtection?.profile===v.get("profile")&&x.ui?.spotProtection?.spotCeil===spotCeil))&&$("modal").open)$("modal").close();
  }finally{btn.disabled=false;}
  return;
 }
 if(form.id==="hub-journal-search"){ev.preventDefault();journalFilter=String(new FormData(form).get("q")??"").slice(0,100);if(snapshot)show(snapshot,true);return;}if(form.id==="wiki-search"){ev.preventDefault();wikiFilter=String(new FormData(form).get("q")??"").slice(0,100);wikiFocus="all";if(snapshot)show(snapshot,true);return;}if(!["credentials","reset-form","rotate-form","password-form"].includes(form.id))return;ev.preventDefault();
 const b=form.querySelector('button[type="submit"],button[type=submit]');if(b.disabled)return;b.disabled=true;
 const data=Object.fromEntries(new FormData(form)); const auth=form.id==="credentials",rotate=form.id==="rotate-form",changing=form.id==="password-form";
 const err=$(auth?"auth-error":rotate?"rotate-error":changing?"password-error":"reset-error");
 try{
  if((auth&&form.dataset.setup==="true"&&data.pin!==data.again)||(changing&&data.nextPass!==data.again)){err.textContent="Les deux mots de passe ne correspondent pas.";return;}
  const path=auth?(form.dataset.setup==="true"?"/api/setup":"/api/login"):rotate?"/api/rotate":changing?"/api/password":"/api/reset";
  const x=await api(path,auth?{pin:data.pin,code:data.code,seed:setupSeed}:rotate?{pin:data.pin,code:data.code,newCode:data.newCode,seed:rotateSeed}:changing?{pin:data.pin,code:data.code,nextPass:data.nextPass}:{confirm:data.confirm,code:data.code,rule:data.rule});
  if(!x.ok){err.textContent=x.error;return;}
 form.reset();if(!auth)voltDialogNewSession();if(auth){setupSeed=null;await boot();}else{$("modal").close();toast(rotate?"Nouvelle clé activée. L’ancienne ne fonctionne plus.":changing?"Mot de passe changé. Les autres sessions sont déconnectées.":"Partie remise à zéro. Accès sécurisé conservé.");tab="map";mapscope="europe";if(!rotate&&!changing)hubScreen="home";await read(true);}
 }catch{err.textContent="La demande n’a pas pu être confirmée.";}finally{b.disabled=false;}
});
document.addEventListener("toggle",ev=>{const menu=ev.target;if(menu.isConnected&&menu.dataset?.liveDetails){if(menu.open)liveDisclosures.add(menu.dataset.liveDetails);else liveDisclosures.delete(menu.dataset.liveDetails);}if(menu.isConnected&&menu.dataset?.cityDetail){const id=Number(menu.dataset.cityDetail);if(menu.open)openCityChats.add(id);else openCityChats.delete(id);}if(menu.isConnected&&menu.matches?.("details.mine-legacy"))mineLegacyOpen=menu.open;},true);
document.addEventListener("input",ev=>{
 if(ev.target?.dataset?.mdCustom==="rigs")madridDraft.rigs=ev.target.value;
 if(ev.target?.id==="crypto-collateral-amount")$("modal").querySelector(".vd-collateral-quote")?.remove();
 if(ev.target?.id==="mine-resize-rigs"){
  const confirm=$("modal").querySelector('[data-a="mine-resize-confirm"]');
  if(confirm)confirm.disabled=Number(ev.target.value)!==Number(confirm.dataset.rigs);
 }
});
document.addEventListener("input",ev=>{if(ev.target?.id==="vd-repay-amount")updateTermRepay();if(ev.target?.dataset?.rdAxis!=null)mineRdBenchUpdate(snapshot?.ui?.workshop);if(ev.target?.hasAttribute?.("data-mine-assignment"))mineAllocationUpdate(snapshot?.ui?.workshop);});
document.addEventListener("change",ev=>{
 const md=ev.target?.dataset?.mdCustom;
 if(["site","machine","asset","cooling","rigs"].includes(md)){madridDraft[md]=ev.target.value;if(md==="machine"&&snapshot)show(snapshot,true);return;}
 const el=ev.target;
 if(el.id==="live-asset"){opsAssetId=Number(el.value)||null;if(opsAssetId)workspaceInspect("asset",opsAssetId);if(snapshot)show(snapshot,true);return;}
 if(el.dataset.batteryDraft){
  const panel=el.closest("[data-battery-id]"),id=Number(panel.dataset.batteryId), curr=snapshot?.ui.batteries?.find(b=>b.id===id);
  if(!curr)return;const source=Number(panel.querySelector('[data-battery-draft="source"]').value),policy=panel.querySelector('[data-battery-draft="policy"]').value;
  batteryDraft.set(id,{source,policy});panel.querySelector('[data-a="battery-priority"]').disabled=source===curr.source&&policy===curr.policy;return;
 }
 const sk=ev.target.dataset.setupField;if(sk&&Object.hasOwn(startPick,sk)){startPick[sk]=ev.target.value;if(snapshot)show(snapshot,true);return;}const wk=ev.target.dataset.warehouse;if(wk&&Object.hasOwn(warehousePick,wk)){warehousePick[wk]=ev.target.value;if(wk==="region")warehousePick.site="0";if(snapshot?.ui.workshop)show(snapshot,true);return;}const mk=ev.target.dataset.mine;
 if(mk==="asset"&&ev.target.value==="XCH"&&snapshot?.ui?.workshop?.chia?.offers?.length){
  mineConfigureChia=true;show(snapshot,true);$("viewpanel")?.querySelector('[data-mine="asset"]')?.focus({preventScroll:true});return;
 }
 if(mk&&Object.hasOwn(minePick,mk)){
  if(mk==="asset")mineConfigureChia=false;
  minePick[mk]=ev.target.value;if(snapshot?.ui.workshop)show(snapshot,true);return;
 }
 const cx=ev.target.dataset.chiaDraft;
 if(cx&&Object.hasOwn(mineChiaDraft,cx)){
  mineChiaDraft[cx]=ev.target.value;if(snapshot?.ui?.workshop?.chia){show(snapshot,true);$("viewpanel")?.querySelector('[data-chia-draft="'+cx+'"]')?.focus({preventScroll:true});}return;
 }
 if(ev.target.id==="target"){zone=Number(ev.target.value);if(snapshot)show(snapshot,true);}});
document.addEventListener("click",async ev=>{
 const b=ev.target.closest("[data-a]");if(!b||b.disabled)return;
 const a=b.dataset, type=a.a;
 if(type==="nuclear-campaign-review"){
  const item=snapshot?.ui?.nuclearCampaign?.steps.find(q=>q.k===a.k);
  if(!item||item.reason)return;
  const q=item.k==="cancel"?snapshot.ui.nuclearCampaign.cancel:null;
  const settlement=q?`<dl>${row("Aides à restituer",money(q.aidToReturn))}${row("Frais de rupture",money(q.fee))}${row("Total débité",money(q.total))}${row("Travaux restant à payer annulés",money(q.remainingCost))}${row("Aides futures annulées",money(q.aidCancelled))}</dl>
   <p>${q.legacy?"Contrat antérieur payé à la signature : pas de remboursement rétroactif ni de nouveau versement.":"Les frais et travaux déjà payés ne sont pas remboursés."} ${q.asset!=null?"Le pilote est définitivement retiré du parc.":""}</p>
   ${q.cashAfter<0?'<p class="warn">La trésorerie resterait négative après l’abandon : '+money(q.cashAfter)+'.</p>':""}`:"";
  const attrs='data-k="'+e(item.k)+'"'+(q?' data-quote="'+e(q.key)+'"':"");
  modal(`<section class="tile"><div class="label">CONFIRMATION · EFFET SUR TA CAMPAGNE</div><h2>${e(item.label)}</h2><p>${e(item.detail)}</p>${settlement}<p class="group">${button("nuclear-campaign-confirm",q?"Confirmer l’abandon":"Confirmer dans ma partie",attrs,q?"danger":"primary")}${button("close",q?"Garder le dossier":"Annuler","", "ghost")}</p></section>`);
  return;
 }
 if(type==="nuclear-campaign-confirm"){
  const item=snapshot?.ui?.nuclearCampaign?.steps.find(q=>q.k===a.k);
  if(!item||item.reason||item.k==="cancel"&&item.quote!==a.quote){$("modal").close();toast("Le dossier a changé. Vérifie le nouvel état.");return;}
  b.disabled=true;
  try{const x=await command({op:"action",action:{type:"nuclearCampaign",k:item.k,...(item.k==="cancel"?{quote:a.quote}:{})}},true);if(x?.ok&&!x.rejected&&$("modal").open)$("modal").close();}
  finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(type==="workspace-pole"){workspaceChoose(a.k);return;}
 if(type==="workspace-section"){workspaceChoose(a.pole,a.k);return;}
 if(type==="post-room-section"){
  const rows=voltPostHeadings($("viewpanel")), hit=rows.find(r=>r.label===a.name);
  if(hit){hit.heading.classList.add("volt-post-target");hit.heading.tabIndex=-1;hit.heading.focus({preventScroll:true});hit.heading.scrollIntoView({block:"start"});}
  return;
 }
 if(type==="post-room-route"&&Object.hasOwn(views,a.v)){
  const routePart=pcPart(tab);
  if(a.v!==tab)voltPostReturn={from:tab,part:routePart,to:a.v,label:views[tab]};
  const kind=["project","lot"].includes(a.kind)?a.kind:null;
  if(a.v===tab&&(!a.k||a.k===routePart)&&!kind){$("viewpanel")?.scrollIntoView({block:"start"});return;}
  workspaceGoto(a.v,a.k||null,kind,a.id||null);return;
 }
 if(type==="post-room-back"&&voltPostReturn?.to===tab){
  const back=voltPostReturn;voltPostReturn=null;workspaceGoto(back.from,back.part);return;
 }
 if(type==="operator-open"){
  if($("modal")?.open)$("modal").close();
  const legacy=$("volt-system-menu");if(legacy?.open)legacy.open=false;
  workspaceGoto("operator");return;
 }
 if(type==="operator-refresh"){
  if(voltOperatorCheckBusy)return;
  voltOperatorCheckBusy=true;voltOperatorCheck="Vérification de la session…";b.disabled=true;
  if($("volt-operator-check"))$("volt-operator-check").textContent=voltOperatorCheck;
  try{
   const r=await api("/api/status");
   voltOperatorCheck=r?.ok&&r.authenticated?"Session opérateur confirmée · "+when(Date.now()):r?.ok?"Session non authentifiée. Reconnecte-toi.":"Le serveur n’a pas confirmé la connexion.";
  }catch{voltOperatorCheck="La vérification n’a pas abouti. Réessaie après reconnexion.";}
  finally{
   voltOperatorCheckBusy=false;
   if(tab==="operator"&&$("volt-operator-check"))$("volt-operator-check").textContent=voltOperatorCheck;
   if(b.isConnected)b.disabled=false;
  }
  return;
 }
 if(type==="operator-checkpoint"){await command({op:"checkpoint"});return;}
 if(type==="command-menu"){voltOpenCommandMenu(b);$("modal")?.querySelector(".volt-command-card")?.focus({preventScroll:true});return;}
 if(type==="command-pole"){
  if(workspacePoles.some(p=>p.id===a.k)){voltCommandPole=a.k;voltOpenCommandMenu();$("modal")?.querySelector('[data-a="command-pole"][aria-pressed="true"]')?.focus({preventScroll:true});}
  return;
 }
 if(type==="command-route"){
  if(Object.hasOwn(views,a.v)){
   $("modal").close();workspaceGoto(a.v,a.k||null);
  }
  return;
 }
 if(type==="command-tool"){
  const dialog=$("modal"),key=a.k;
  dialog.addEventListener("close",()=>{
   if(key==="search")workspaceSpotlightOpen();
   else if(key==="settings")openVoltAppearance();
   else if(key==="help")modal(pcShortcutsHelp());
   else if(key==="saves")workspaceGoto("archive","saves");
  },{once:true});dialog.close();return;
 }
 if(["agenda-week","agenda-day","agenda-type","agenda-priority","agenda-read-filter"].includes(type)){
  if(type==="agenda-week"){vdAgendaWeek=a.k==="today"?0:Math.max(-8,Math.min(24,vdAgendaWeek+(a.k==="prev"?-1:1)));vdAgendaDay=null;}
  if(type==="agenda-day"){const day=Number(a.id);vdAgendaDay=vdAgendaDay===day?null:day;}
  if(type==="agenda-type")vdAgendaType=a.k;
  if(type==="agenda-priority")vdAgendaUrgency=a.k;
  if(type==="agenda-read-filter")vdAgendaSeen=!vdAgendaSeen;
  if(snapshot)show(snapshot,true);return;
 }
 if(["agenda-detail","agenda-seen","agenda-follow"].includes(type)){
  const q=vdAgendaFind(snapshot?.game,snapshot?.ui,a.key)??(type==="agenda-follow"&&vdAgendaSelection?.key===a.key&&vdAgendaSelection.target.kind==="fuel"?vdAgendaSelection:null);if(!q){toast("Le rappel a changé. Consulte l’Agenda.");return;}
  if(type==="agenda-detail"){vdAgendaSelection=q;modal(vdAgendaDetail(q,snapshot.game.t));return;}
  if(type==="agenda-seen"){if(q.markable&&!q.seen){const x=await command({op:"action",action:{type:"agendaSeen",key:q.key}});if(x?.ok&&!x.rejected&&$("modal")?.open)$("modal").close();}return;}
  const t=q.target;if($("modal").open)$("modal").close();
  if(["loan","credit-offer"].includes(t.kind)&&Number.isSafeInteger(t.id)&&t.id>0){
   vdAgendaBankTarget={...t};workspaceGoto("market","credit");return;
  }
  if(typeof vdAgendaFollowExact==="function"&&vdAgendaFollowExact(t))return;
  if(t.kind==="heat"){
   const prospect=snapshot?.ui?.atlasInvest?.prospects?.find(x=>x.key===t.ref);
   if(prospect){atlasHeatContext=prospectIdentity(prospect);atlasImplantContext={h:null,point:{pt:[prospect.lon,prospect.lat],country:prospect.country},home:false};modal(atlasHeatDialog(prospect,snapshot.game.cash,snapshot.ui.atlasInvest.financing));}
   else{vdAgendaHeat=t.ref;workspaceGoto("map","europe");}
   return;
  }
  if(t.kind==="line"){lineDossierOpen(t.z,t.at);return;}
  if(t.kind==="plant"&&Number.isSafeInteger(t.id)&&t.id>0){workspaceGoto("plant",null,"asset",t.id,{inspection:true});return;}
  if(t.kind==="fuel"){gasAgendaOpen(q);return;}
  if(t.kind==="territory"){warehousePick.region=t.hub;warehousePick.site=String(t.z);workspaceGoto("mining","sites");return;}
  if(t.kind==="madrid"){euroInspect="madrid";euroGeoPicked=null;mapscope="europe";workspaceGoto("map","europe");return;}
  const routes={rescue:["market","rescue"],compute:["mining","compute"],powerdesk:["powerdesk"],lot:["mining","room","lot",t.id],project:["projects","files","project",t.id],connections:["connections"],map:["map","local"],mining:["mining","sites"],ops:["ops"],plant:["plant"],credit:["market","credit"],statement:["market","statement"],tenders:["tenders"]};
  if(Object.hasOwn(routes,t.kind))workspaceGoto(...routes[t.kind]);return;
 }
 if(type==="workspace-target"){workspaceGoto(a.v,a.k);return;}
 if(type==="workspace-metric"){workspaceMetric(a.k);return;}
 if(type==="workspace-sidebar"){workspaceSidebarOpen=!workspaceSidebarOpen;workspaceApplyPanels();return;}
 if(type==="workspace-spotlight"){workspaceSpotlightOpen();return;}
 if(type==="workspace-inspect"){workspaceInspect(a.k,a.id);return;}
 if(type==="term-repay-review"){openTermRepay();return;}
 if(type==="term-repay-max"){
  $("vd-repay-amount").value=termRepayLimits(snapshot?.game,snapshot?.ui).prudent||"";updateTermRepay();return;
 }
 if(type==="term-repay-confirm"){
  const amount=updateTermRepay();if(!amount)return;
  b.disabled=true;
  try{const result=await command({op:"action",action:{type:"repay",amount}});if(result?.ok&&!result.rejected)$("modal").close();else updateTermRepay();}
  finally{if($("modal").open)updateTermRepay();}return;
 }
 if(type==="term-schedule"){openTermSchedule(Number(a.id));return;}
 if(type==="workspace-inspector-quote"){const q=document.querySelector(".mine-full-cost");q?.scrollIntoView({block:"start"});if(q){q.tabIndex=-1;q.focus({preventScroll:true});}return;}
 if(type==="workspace-inspector-close"){workspaceCloseInspector();return;}
 if(type==="workspace-inspector-toggle"){if(!workspaceCloseInspector()&&!workspaceReopenInspector())workspaceSpotlightOpen();return;}
 if(type==="workspace-inspector-route"){workspaceGoto(a.v,a.k,a.kind,a.id);return;}
 if(type==="asset-live"){
  opsAssetId=Number(a.id)||null;opsAssetJump=true;
  if(tab==="plant"&&snapshot?.view==="plant")show(snapshot,true);else pcGo("plant");return;
 }
 if(type==="battery-priority"){
  const id=Number(a.id),d=batteryDraft.get(id);if(!d)return;
  const r=await command({op:"action",action:{type:"storageSource",id,source:d.source,k:d.policy}});
  if(r?.ok&&!r.rejected)batteryDraft.delete(id);return;
 }
 if(type==="fullscreen"){await toggleFullDisplay();return;}
 if(type==="text-settings"){openVoltTextSettings();return;}
 if(type==="display-settings"){openVoltAppearance();return;}
 if(type==="mining-power-source"||type==="mining-power-resolve"){
  const item=snapshot?.game.miningPowerAlerts?.find(x=>x.id===Number(a.id));
  if(!item){toast("Ce blocage n’est plus actif. Vérifie le dernier relevé.");return;}
  if(type==="mining-power-resolve"&&["no-build","reduce-loss"].includes(item.guide?.kind)){
   pcMiningGuide={source:item.id,target:item.guide.lot,item};mineRoomId=mineSelected=item.guide.lot;mineJump=true;mineTab="room";
   if(!pcDirectory&&hubScreen==="game"&&tab==="mining"&&snapshot?.view==="mining")show(snapshot,true);else pcGo("mining");
   return;
  }
  pcMiningGuide=type==="mining-power-resolve"?{source:item.id,group:item.group,item}:null;
  gasFocus=item.fuel;gasTerritory=item.zone;pcGoPart("fuels","depot");return;
 }
 if(type==="madrid-vent-review"){
  const q=snapshot?.ui?.madrid?.ventilation?.find(v=>v.site===a.site)?.offers?.find(o=>o.key===a.k);
  if(!q||!q.available){toast("Ce devis n’est plus disponible. Actualise le site.");return;}
  modal(`<section class=tile><p class=label>TRAVAUX DU BÂTIMENT · CONFIRMATION</p><h2>${e(q.name)} · ${e(q.tech)}</h2>
  ${row("Site",e(q.place))}${row("Débit à la commande",money(q.price))}${row("Travaux et essais",unit(q.hours,"h simulées",0))}
  ${row("Chaleur admissible",unit(q.capIT*1000,"kW",0))}${row("PUE cible",unit(q.pue,"",3))}
  <p>Aucune machine n’est achetée. Le nouveau refroidissement sera disponible après la réception des travaux ; le plafond du réseau ne change pas.</p>
  ${button("madrid-vent-confirm","Confirmer les travaux · "+money(q.price),'data-site="'+e(q.site)+'" data-k="'+e(q.key)+'" data-q="'+e(q.token)+'"',"primary")}
  ${button("close","Annuler","", "ghost")}</section>`);return;
 }
 if(type==="madrid-vent-confirm"){
  b.disabled=true;
  try{const x=await command({op:"action",action:{type:"madridVentBuild",k:a.k,site:a.site,quote:a.q}},true);if(x?.ok&&!x.rejected&&$("modal").open)$("modal").close();}
  finally{if(b.isConnected)b.disabled=false;}return;
 }
 if(type==="madrid-custom-quote"){
  const quote={...madridDraft,rigs:Number(madridDraft.rigs)};b.disabled=true;
  try{const x=await api("/api/play",{op:"madridCustomQuote",view:"mining",quote});
   if(x?.ok&&x.ui?.madridCustomQuote)madridCustomReview(x.ui.madridCustomQuote);
   else toast(x?.msg??x?.error??"Devis indisponible.");
  }finally{b.disabled=false;}return;
 }
 if(type==="madrid-custom-confirm"){
  b.disabled=true;try{const x=await command({op:"action",action:{type:"madridCustomOrder",machine:a.k,asset:a.asset,site:a.site,cooling:a.cooling,rigs:Number(a.rigs),quote:a.q}});
   if(x?.ok&&!x.rejected)$("modal").close();}finally{b.disabled=false;}return;
 }
 if(type==="gpu-jump"){
  if(tab==="mining"&&mineTab==="compute"&&["gpu-installed","gpu-client-market","gpu-results"].includes(a.target)){
   const section=$(a.target);section?.scrollIntoView({block:"start"});section?.focus({preventScroll:true});
  }
  return;
 }
 if(type==="gpu-client-review"){await gpuIssueUi(a,b);return;}
 if(type==="gpu-client-confirm"){await gpuConfirmUi(b);return;}
 if(type==="gpu-status"){await gpuStatusUi(a.quote,b);return;}
 if(type==="gpu-order-review"){await hardwareIssueUi({type:"gpuRack",k:a.k,count:Number(a.count),deal:a.deal},b);return;}
 if(type==="hardware-confirm"){await hardwareConfirmUi(b);return;}
 if(type==="hardware-status"){await hardwareStatusUi(a.quote,b);return;}
 if(type==="gpu-power-review"){gpuReview(snapshot?.game,snapshot?.ui?.workshop?.compute,type,a);return;}
 if(["gpu-power-confirm","gpu-commission"].includes(type)){
  const id=Number(a.id),action=type==="gpu-power-confirm"?{type:"gpuPower",id,k:a.k}:{type:"gpuCommission",id};
  b.disabled=true;try{const r=await command({op:"action",action});if(r?.ok&&!r.rejected&&$("modal").open)$("modal").close();}
  finally{if(b.isConnected)b.disabled=false;}return;
 }
 if(type==="mine-allocation-open"){mineAllocationOpen(snapshot?.ui?.workshop,Number(a.id));return;}
 if(type==="mine-allocation-pause"){
  const id=Number(a.id),lot=snapshot?.ui?.workshop?.fleet.find(x=>x.id===id);
  if(!lot||lot.paused)return;
  b.disabled=true;
  try {const r=await command({op:"action",action:{type:"fleetPause",id}});if(r?.ok&&!r.rejected)mineAllocationOpen(snapshot?.ui?.workshop,id);}
  finally{b.disabled=false;}return;
 }
 if(type==="mine-allocation-confirm"){
  const action=mineAllocationUpdate(snapshot?.ui?.workshop);if(!action)return;
  b.disabled=true;try{const x=await command({op:"action",action});if(x?.ok&&!x.rejected)$("modal").close();}
  finally{if($("modal").open)mineAllocationUpdate(snapshot?.ui?.workshop);}return;
 }
 if(type==="mine-solo-review"){mineSoloReview(snapshot?.ui?.workshop,a);return;}
 if(type==="mine-solo-confirm"){
  b.disabled=true;try{const x=await command({op:"action",action:{type:"fleetRewardMode",id:Number(a.id),k:a.k,terms:a.k==="solo"?a.terms:null}});if(x?.ok&&!x.rejected)$("modal").close();}finally{b.disabled=false;}return;
 }
 if(type==="warehouse-madrid-title"){
  const target=$("madrid-site");if(!target){toast("Le dossier espagnol n’est pas disponible sur ce relevé.");return;}
  target.scrollIntoView({block:"start"});$("madrid-heading")?.focus({preventScroll:true});return;
 }
 if(type==="mine-madrid-expand"){
  if($("modal").open)$("modal").close();
  pcGoPart("mining","sites");
  const section=$("madrid-power-up");
  section?.scrollIntoView({block:"start"});
  section?.querySelector("h3")?.focus({preventScroll:true});return;
 }
 if(type==="madrid-guide-jump"){
  if(!["offers","orders"].includes(a.k))return;
  const target=$("madrid-guide-"+a.k);target?.scrollIntoView({block:"start"});
  const focus=target?.querySelector("h3");
  if(focus){focus.tabIndex=-1;focus.focus({preventScroll:true});}return;
 }
 if(type==="madrid-review"){madridReview(snapshot?.ui?.madrid,a);return;}
 if(type==="madrid-confirm"){
  const action=madridCommand(snapshot?.ui?.madrid,a);
  if(action){b.disabled=true;try{const result=await command({op:"action",action});if(result?.ok&&!result.rejected)$("modal").close();}finally{b.disabled=false;}}
  return;
 }
 if(type==="concession-review"){concessionReview(snapshot?.game,snapshot?.ui,a);return;}
 if(type==="concession-confirm"){
  const action=concessionAction(snapshot?.ui,a);
  if(action){b.disabled=true;try{const x=await command({op:"action",action});if(x?.ok&&!x.rejected)$("modal").close();}finally{b.disabled=false;}}
  return;
 }
 if(type==="concession-registry"){
  concessionJump=true;
  if(tab==="arena"&&snapshot?.view==="arena"&&concessionScroll())concessionJump=false;else pcGo("arena");
  return;
 }
 if(type==="company-priority"){companyOpenPriority(a.k);return;}
 if(type==="pc-back"){pcBack();return;}
 if(type==="pc-group"){pcSelectGroup(a.k);return;}
 if(type==="pc-part"){pcGoPart(a.v,a.k);return;}
 if(type==="clock-policy"){await command({op:"clockPolicy",policy:a.k});return;}
 if(marketReferenceCommand(type,a)||stationCommand(type,b))return;
 if(type==="hub-home"||type==="hub-guide"||type==="hub-wiki"||type==="hub-institution"){
  if($("modal").open)$("modal").close();
  if(hubScreen==="game"&&snapshot?.game?.speed&&!snapshot.game.shift)await command({op:"speed",speed:0});
  pcDirectory=null;hubScreen=type==="hub-home"?"home":type==="hub-guide"?"guide":type==="hub-wiki"?"wiki":"credits";
  if(snapshot)show(snapshot,true);return;
 }
 if(type==="hub-menu"){
  if(hubScreen==="game"&&snapshot?.game?.hq){if(!$("modal").open)modal(hubPause(snapshot.game));}
  else if(hubScreen!=="home"&&snapshot){hubScreen="home";show(snapshot,true);}
  return;
 }
 if(type==="hub-roadmap"){
  if(hubScreen==="game"&&snapshot?.game?.hq&&$("modal").open){
   modal(hubRoadmap());$("vd-roadmap-title")?.focus();
  }
  return;
 }
 if(type==="hub-roadmap-back"){
  if(snapshot?.game?.hq&&$("vd-roadmap")){
   modal(hubPause(snapshot.game));$("modal").querySelector('[data-a="hub-roadmap"]')?.focus();
  }
  return;
 }
 if(type==="hub-config"){hubScreen="configure";if(snapshot)show(snapshot,true);return;}
 if(type==="hub-play"||type==="hub-load"||type==="hub-route"||type==="hub-replay"){
  if(!snapshot?.game?.hq)return;
  if($("modal").open)$("modal").close();
  if(hubScreen==="game")hubView=tab;
  const requested=type==="hub-route"?a.v:type==="hub-replay"?"guide":hubView;
  if(!Object.hasOwn(views,requested))return;
  pcDirectory=null;hubScreen="game";tab=requested;navigation();
  $("viewpanel")?.replaceChildren();
  if(type==="hub-replay")await command({op:"guideReplay",step:Number(a.id)});
  else{const x=await read(true);if(type==="hub-load"&&x?.ok)toast("Dernier état enregistré chargé.");}
  return;
 }
 if(type==="hub-speed"){
  const speed=Number(a.k);if(speed)lastSpeed=speed;
  const x=await command({op:"speed",speed});if($("modal").open&&snapshot&&!x?.resumeReview)modal(hubPause(snapshot.game));return;
 }
 if(type==="owner-export"&&active){if(exportBusy)return;exportBusy=true;try{await ownerExport();}finally{exportBusy=false;}return;}
 if(type==="hub-save"){await command({op:"checkpoint"});if($("modal").open&&snapshot)modal(hubPause(snapshot.game));return;}
 if(type==="hub-lesson"){const n=Number(a.id);if(hubLessons[n]){hubGuide=n;if(snapshot)show(snapshot,true);}return;}
 if(type==="hub-journal"){journalMode=a.k;if(snapshot)show(snapshot,true);return;}
 if(type==="setup-scope"){startPick.scope=a.k;if(a.k==="france"&&snapshot?.ui.hubs.find(x=>x.id===startPick.hub)?.country!=="France")startPick.hub="aix";if(snapshot)show(snapshot,true);return;}
 if(type==="setup-hub"||type==="setup-level"||type==="setup-business"){startPick[type==="setup-hub"?"hub":type==="setup-level"?"level":"business"]=a.k;show(snapshot,true);return;}
 if(type==="setup-property"){startPick.property=a.k;if(snapshot)show(snapshot,true);return;}
 if(type==="setup-launch"){pcDirectory=null;tab="overview";hubView="overview";mapscope="europe";hubScreen="game";const x=await command({op:"hq",hub:startPick.hub,level:startPick.level,business:startPick.business,property:startPick.property,capital:startPick.level==="realistic"?"equity":startPick.capital,bank:startPick.bank,scenario:startPick.scenario,worldSeed:document.getElementById("world-seed")?.value.trim()??startPick.worldSeed,guide:startPick.guide==="on"});if(!x?.ok)hubScreen="configure";return;}
 if(type==="world-zoom"){worldZoom(a.k==="in"?.80:1.24);return;}
 if(type==="world-reset"){if(worldContext){worldContext.frame=[...worldContext.base];repaintWorld();}return;}
 if(type==="atlas-zoom"){zoomAtlas(a.k==="in"?.80:1.24);return;}
 if(type==="atlas-reset"){cameras.frame=[...A.frame];updateCamera();return;}
 if(type==="atlas-center"){focusAtlas(zone,true);return;}
 if(type==="atlas-layer"){cameras.layer=a.k;if(snapshot)show(snapshot,true);return;}
 if(type==="bank-supply-receipt"){await vdBankSupplyReceipt(a.id,a.ref,b);return;}
 if(type==="bank-line-receipt"){await vdBankLineReceipt(a.id,a.ref,b);return;}
 if(type==="bank-delivery-receipt"){await vdBankDeliveryReceipt(a.id,a.ref,b);return;}
 if(type==="bank-lease-receipt"){await vdBankLeaseReceipt(a.id,a.ref,b);return;}
 if(type==="bank-gpu-receipt"){await vdBankGpuReceipt(a.id,a.ref,b);return;}
 if(type==="bank-hedge-receipt"){await vdBankHedgeReceipt(a.id,a.ref,b);return;}
 if(type==="bank-hardware-receipt"){await vdBankHardwareReceipt(a.id,a.ref,b);return;}
 if(type==="bank-fuel-sale-receipt"){await vdBankFuelSaleReceipt(a.id,a.ref,b);return;}
 if(type==="bank-statement-filter"){if(["all","income","expense"].includes(a.k)){vdStatementKind=a.k;vdStatementPage=0;vdStatementDetail=null;show(snapshot,true);}return;}
 if(type==="bank-statement-page"){vdStatementPage=Math.max(0,vdStatementPage+(a.k==="next"?1:-1));vdStatementDetail=null;show(snapshot,true);return;}
 if(type==="bank-statement-detail"){
  const id=Number(a.id);if(!Number.isSafeInteger(id))return;
  const opening=vdStatementDetail!==id;vdStatementDetail=opening?id:null;
  show(snapshot,true);
  if(uiVisibleShell()){
   if(opening)$("vd-bank-operation-title")?.focus({preventScroll:true});
   else Array.from(document.querySelectorAll('button[data-a="bank-statement-detail"]')).find(x=>x.dataset.id===a.id)?.focus({preventScroll:true});
  }
  return;
 }
 if(type==="dispatch-edit"){dispatchPolicyDialog(snapshot?.ui?.spotProtection);return;}
 if(type==="diagnostic-open"){await vdOpenDiagnostic(tab);return;}
 if(type==="spot-calibration"){vdOpenSpotCalibration(snapshot?.ui?.spotProtection);return;}
 if(type==="spot-calibration-apply"){vdSpotOpenRecap(a.k);return;}
 if(type==="spot-recap-confirm"){vdSpotRecapConfirm(a.k);return;}
 if(type==="spot-recap-cancel"){vdSpotCloseRecap();return;}
 if(type==="spot-calibration-retry"){await vdApplyCalibratedSpot(a.k,true);return;}
 if(type==="hq-contract-deferred"){await command({op:"action",action:{type:"hqContract",k:a.k,mode:"deferred"}});return;}
 if(type==="hr-audit-review"||type==="hr-audit-confirm"||type==="hr-vat-review"||type==="hr-vat-confirm"){
  const s=snapshot?.ui?.hrTax?.sites.find(s=>s.id===a.site), price=c=>vdStatementMoney(c/100000);
  if(!s)return;
  if(type.startsWith("hr-audit-")){
   const q=s.audit;
   if(!q||type==="hr-audit-confirm"&&q.ref!==a.quote){toast("Relis le nouveau devis TTC.");return;}
   if(type==="hr-audit-review"){
    modal(`<section class="tile"><h2>Audit de financement · ${e(s.label)}</h2><p>Le rapport analyse le financement du groupe. Seul cet établissement porte la facture.</p>
     ${row("Honoraires hors taxe",price(q.net))}${row("TVA déductible après déclaration",price(q.vat))}${row("Débit aujourd’hui",price(q.total))}
     <div class="group">${button("hr-audit-confirm","Payer et commander",'data-site="'+e(s.id)+'" data-quote="'+e(q.ref)+'"',"primary")}${button("close","Annuler","","ghost")}</div></section>`);return;
   }
   b.disabled=true;
   try{const x=await command({op:"action",action:{type:"hrTaxAudit",site:s.id,quote:q.ref}},true);if(x?.ok&&!x.rejected&&$("modal").open){$("modal").close();if(typeof bankPortalSelect==="function"&&bankPortalSelect("people")&&snapshot)show(snapshot,true);}}
   finally{if(b.isConnected)b.disabled=false;}
   return;
  }
  const v=s.vatPast.find(x=>x.period===Number(a.id)&&!x.declaration);
  if(!v)return;
  if(type==="hr-vat-review"){
   modal(`<section class="tile"><h2>Déclaration TVA · ${e(s.label)}</h2>
    ${row("Mois de jeu",v.period+1)}${row("TVA collectée",price(v.collected))}${row("TVA déductible",price(v.deductible))}
    ${row(v.balance<0?"Crédit":"Solde à reverser",price(Math.abs(v.balance)))}<p>Le règlement aura lieu à l’échéance, sans mouvement immédiat.</p>
    <div class="group">${button("hr-vat-confirm","Déposer la déclaration",'data-site="'+e(s.id)+'" data-id="'+v.period+'"',"primary")}${button("close","Annuler","","ghost")}</div></section>`);return;
  }
  b.disabled=true;
  try{const x=await command({op:"action",action:{type:"hrVatFile",site:s.id,id:v.period}},true);if(x?.ok&&!x.rejected&&$("modal").open)$("modal").close();}
  finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(type==="hr-departure-review"||type==="hr-departure-confirm"){
  const x=snapshot?.ui?.hrTax?.employees.find(x=>x.id===Number(a.id)), q=x?.departure;
  if(!q||type==="hr-departure-confirm"&&q.ref!==a.quote){toast("Relis le nouveau délai de préavis.");return;}
  if(type==="hr-departure-review"){
   modal(`<section class="tile"><h2>Fin de contrat · ${e(x.name)}</h2><p>Le préavis du pays d’emploi reste rémunéré. Fin de contrat le ${caseMoment(q.end)}. Aucun débit immédiat.</p>
    <div class="group">${button("hr-departure-confirm","Notifier le préavis",'data-id="'+x.id+'" data-quote="'+e(q.ref)+'"',"primary")}${button("close","Annuler","","ghost")}</div></section>`);return;
  }
  b.disabled=true;
  try{const x=await command({op:"action",action:{type:"hrDeparture",id:q.id,quote:q.ref}},true);if(x?.ok&&!x.rejected&&$("modal").open)$("modal").close();}
  finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(type==="hr-review"||type==="hr-confirm"){
  const q=snapshot?.ui?.hrTax?.sites.find(s=>s.id===a.site)?.recruit.find(q=>q.role===a.k);
  if(!q||type==="hr-confirm"&&q.ref!==a.quote){toast("Relis le nouveau devis de recrutement.");return;}
  if(type==="hr-review"){
   const price=c=>vdStatementMoney(c/100000);
   modal(`<section class="tile"><p class="label">RESSOURCES HUMAINES · ENGAGEMENT MENSUEL</p><h2>${e(q.name)} · ${e(q.label)}</h2>
    ${row("Site et régime",e(a.site)+" · "+e(q.country))}
    ${row("Salaire brut mensuel",price(q.gross))}${row("Retenues sur brut",price(q.withholding))}
    ${row("Salaire net",price(q.net))}${row("Charges patronales",price(q.employerCharges))}
    ${row("Coût total mensuel",price(q.total))}
    <p>Engagement récurrent. Aucun débit immédiat. La première paie est proratisée, puis réglée à chaque fin de mois simulé.</p>
    <div class="group">${button("hr-confirm","Signer le contrat",'data-k="'+e(q.role)+'" data-site="'+e(q.site)+'" data-quote="'+e(q.ref)+'"',"primary")}${button("close","Annuler","","ghost")}</div></section>`);return;
  }
  b.disabled=true;
  try{const x=await command({op:"action",action:{type:"hrHire",k:q.role,site:q.site,quote:q.ref}},true);if(x?.ok&&!x.rejected&&$("modal").open)$("modal").close();}
  finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(type==="bank-transfer-review"){
  const next=snapshot?.ui.bankBook?.find(q=>q.id===a.k);
  if(!next||!snapshot.ui.bankSwitch||next.id===snapshot.ui.bankActive)return;
  modal('<section class=tile><div class=label>TRANSFERT DE COMPTE</div><h2>'+e(next.name)+'</h2><p>Le transfert coûte 35 k€. Il ne délivre aucun nouveau prêt et ne reprend pas les prêts à échéances déjà signés.</p><div class=group>'+button("bank-transfer-confirm","Confirmer le transfert · 35 k€",'data-k="'+e(next.id)+'"',"primary")+button("close","Annuler","","ghost")+'</div></section>');return;
 }
 if(type==="bank-transfer-confirm"){
  const next=snapshot?.ui.bankBook?.find(q=>q.id===a.k);
  if(!next||!snapshot.ui.bankSwitch||next.id===snapshot.ui.bankActive){$("modal").close();return;}
  const result=await command({op:"action",action:{type:"bankSelect",k:next.id}});
  if(result?.ok&&!result.rejected&&$("modal").open)$("modal").close();
  return;
 }
 if(type==="bank-tab"){if(bankPortalSelect(a.k)&&snapshot)show(snapshot,true);return;}
 if(type==="consult"){
  if(tab!=="advisory"){tab="advisory";navigation();$("viewpanel")?.replaceChildren();}
  await command({op:"action",action:{type,k:a.k,z:zone}});if(!snapshot?.ui.consulting&&!polling)await read(true);return;}
 if(type==="dossier-phase"){chooseProjectPhase(Number(a.id),a.k);if(snapshot)show(snapshot,true);return;}
 if(type==="project-catalogue-jump"){
  const dest=$(a.k==="park"?"project-park":"project-catalogue");
  dest?.scrollIntoView({block:"start"});dest?.focus({preventScroll:true});return;
 }
 if(type==="project-catalogue-filter"){
  if(a.k==="all"||snapshot?.ui.catalog?.some(x=>x.k===a.k)){
   catalogueFamily=a.k;if(snapshot)show(snapshot,true);
   const selected=$("project-catalogue")?.querySelector('[data-a="project-catalogue-filter"][aria-pressed=true]');
   selected?.focus({preventScroll:true});
  }return;
 }
 if(type==="project-opportunity"){
  const x=snapshot?.ui?.projectOpportunities?.find(o=>o.id===a.k&&o.status==="open");
  if(!x||snapshot.game.t>=x.expires){toast("Cette proposition n’est plus ouverte.");return;}
  openProjectBudget(x.k,x.z,snapshot.game,snapshot.ui,x.model,x);return;
 }
 if(type==="project-aid-check"){if(projectAidDeskSelect(snapshot))show(snapshot,true);return;}
 if(type==="project-aid-budget"){openProjectAidDeskBudget(snapshot);return;}
 if(type==="project-budget"){openProjectBudget(a.k,Number(a.z),snapshot?.game,snapshot?.ui,a.model??"");return;}
 if(type==="project-budget-confirm"){
  if(busy)return;
  const z=Number(a.z), model=a.model??"", offer=a.opportunity??"", intent=projectDepositIntent(a.quote,offer);
  if(!intent||intent.unavailable||intent.ambiguous){toast("Vérifie le dossier dans Projets avant tout nouvel acompte.");return;}
  const pending=intent.pending;
  const actual=(!offer?projectAidDeskQuote(snapshot?.ui?.projectAidDesk,a.k,model,z):null)??snapshot?.ui?.catalog?.find(x=>catalogueKey(x,a.k,model))?.quotes?.[z];
  if(!pending&&(!actual||actual.allowed===false)){toast(actual?.reason??"Le devis n’est plus disponible. Rouvre le catalogue.");return;}
  if(!pending&&a.quote!==actual.materials?.token){toast("La cotation a changé. Annule puis rouvre le devis ; aucun nouvel acompte.");return;}
  const dialog=$("modal");
  const aid=pending?(pending.aid??[]):[...dialog.querySelectorAll('input[name="project-aid"]:checked')].map(x=>x.value);
  const finance=pending?(pending.finance??"cash"):(dialog.querySelector('input[name="project-finance"]:checked')?.value??"cash");
  const nordhavnApport=pending?.nordhavnApport??Number(dialog.querySelector('input[name="project-nordhavn-apport"]')?.value??0);
  if(!pending&&finance!=="nordhavn"&&snapshot.game.cash<actual.deposit){toast("Trésorerie insuffisante pour l’acompte.");return;}
  if(!pending&&finance==="nordhavn"&&(!actual.nordhavn||!Number.isSafeInteger(nordhavnApport)||nordhavnApport<0||nordhavnApport>actual.nordhavn.maxOwn)){toast("Apport ou financement Nordhavn à vérifier. Aucun dépôt signé.");return;}
  const ref=pending?.requestRef??crypto.randomUUID(), quote=pending?.quote??a.quote;
  const raw=JSON.stringify({requestRef:ref,quote,aid,finance,...(finance==="nordhavn"?{nordhavnApport}:{})});
  try{
   localStorage.setItem(intent.key,raw);
   if(intent.migratedKey&&localStorage.getItem(intent.migratedKey)===ref)localStorage.removeItem(intent.migratedKey);
  }catch{toast("Impossible de garder la référence du dépôt. Aucun nouvel acompte.");return;}
  const r=await command({op:"action",action:{type:"build",k:a.k,...(model?{model:a.model}:{}),z,aid,finance,quote,requestRef:ref,...(finance==="nordhavn"?{nordhavnApport}:{}),...(offer?{opportunity:offer}:{})}},true);
  const acknowledged=r?.ok&&(!r.rejected||r.msg?.startsWith("Ce dépôt a déjà été enregistré"));
  const expired=r?.ok&&r.rejected&&r.msg?.startsWith("Le devis acier/cuivre a changé.");
  if(acknowledged||expired){
   try{if(localStorage.getItem(intent.key)===raw)localStorage.removeItem(intent.key);}catch{}
   if(dialog.open)dialog.close();
  }return;}
 if(type==="crypto-sweep-toggle"){await command({op:"action",action:{type:"cryptoSweep",k:a.k}});return;}
 if(type==="crypto-collateral-jump"){pcGoPart("market","collateral");return;}
 if(type==="crypto-collateral-open"){openCryptoCollateral(a.k);return;}
 if(type==="crypto-collateral-max"){
  const input=$("crypto-collateral-amount");
  if(input){input.value=a.max;$("modal").querySelector(".vd-collateral-quote")?.remove();}
  return;
 }
 if(type==="crypto-collateral-estimate"){
  const input=$("crypto-collateral-amount"),amount=Number(input?.value);
  if(!input?.reportValidity())return;
  b.disabled=true;
  try{const x=await api("/api/play",{op:"cryptoCollateralQuote",view:"market",quote:{k:a.k,amount}});
   if(x.ok&&$("modal").open&&$("crypto-collateral-amount"))openCryptoCollateral(a.k,x.ui.cryptoCollateralQuote,amount);
   else if(!x.ok)toast(x.error);
  }catch{toast("Devis non reçu.");}finally{b.disabled=false;}return;
 }
 if(type==="crypto-collateral-pay-review"){openCryptoCollateralPayoff(Number(a.id));return;}
 if(type==="crypto-collateral-pay"||type==="crypto-collateral-sign"){
  const act=type==="crypto-collateral-pay"?{type:"cryptoCollateralRepay",id:Number(a.id),max:Number(a.max)}:{type:"cryptoCollateralSign",k:a.k,amount:Number(a.amount),quote:a.q};
  b.disabled=true;
  try{const r=await command({op:"action",action:act});if(r?.ok&&!r.rejected&&$("modal").open)$("modal").close();}
  finally{b.disabled=false;}return;
 }
 if(type==="bank-compare-amount"){const a1=Number(a.amount);if([0,500,2000,5000].includes(a1)){vdBankCompareAmount=a1;show(snapshot,true);}return;}
 if(type==="multi-credit-review"){openMultiCredit(a.k,Number(a.amount));return;}
 if(type==="bank-refi-review"){openBankRefinance(a.k,Number(a.term));return;}
 if(type==="bank-refi-sign"){
  b.disabled=true;try{const r=await command({op:"action",action:{type:"bankRefinance",k:a.k,term:Number(a.term),quote:a.q}},true);
   if(r?.ok&&!r.rejected&&$("modal").open)$("modal").close();
  }finally{b.disabled=false;}return;
 }
 if(type==="term-review"){openTermReview(Number(a.id));return;}
 if(type==="term-sign"){
  const r=await command({op:"action",action:{type:"termAccept",id:Number(a.id)}});
  if(r?.ok&&!r.rejected&&$("modal").open)$("modal").close();return;
 }
 if(type==="consult"){
  const r=await command({op:"action",action:{type,k:a.k,z:zone}},true);
  if(r?.ok&&!r.rejected&&tab!=="advisory")pcGo("advisory");
  return;
 }
 if(type==="audit-fix-review"){
  openAuditFix(snapshot?.ui?.consulting?.reports.find(q=>q.id===Number(a.id)),a.k);return;
 }
 if(type==="audit-fix-confirm"){
  const r=await command({op:"action",action:{type:"auditFix",id:Number(a.id),k:a.k,token:a.token}},true);
  if(r?.ok&&!r.rejected&&$("modal").open)$("modal").close();return;
 }
 if(type==="integrity-mandate-review"){openIntegrityMandate(snapshot);return;}
 if(type==="integrity-mandate-confirm"){
  const r=await command({op:"action",action:{type:"integrityMandate"}},true);
  if(r?.ok&&!r.rejected&&$("modal").open)$("modal").close();return;
 }
 if(type==="rival-report-review"){
  const lead=(snapshot?.ui?.benchmark?.integrity??snapshot?.ui?.integrity)?.leads?.find(x=>x.id===Number(a.id)&&x.key===a.k);
  openRivalReport(lead);return;
 }
 if(type==="rival-report-confirm"){
  const r=await command({op:"action",action:{type:"rivalReport",id:Number(a.id),k:a.k}},true);
  if(r?.ok&&!r.rejected&&$("modal").open)$("modal").close();return;
 }
 if(type==="project-cancel-review"){
  openProjectCancel(snapshot?.ui?.projects?.find(p=>p.seq===Number(a.id)));return;
 }
 if(type==="project-cancel-confirm"){
  const r=await command({op:"action",action:{type:"projectCancel",id:Number(a.id),quote:a.k}},true);
  if(r?.ok&&!r.rejected&&$("modal").open)$("modal").close();
  else if(r?.ok&&r.rejected&&$("modal").open){
   const p=snapshot?.ui?.projects?.find(p=>p.seq===Number(a.id));
   if(p?.cancelOffer)openProjectCancel(p);else $("modal").close();
  }
  return;
 }
 if(type==="project-aid-jump"){const dest=$("project-aid-"+Number(a.id));dest?.scrollIntoView({block:"start"});dest?.focus({preventScroll:true});return;}
 if(type==="project-aid-priority-review"){
  openProjectAidPriority(snapshot?.ui?.projects?.find(p=>p.seq===Number(a.id)),a.k,snapshot?.game);return;
 }
 if(type==="project-aid-priority-confirm"){
  const r=await command({op:"action",action:{type:"projectAidPriority",id:Number(a.id),k:a.k,amount:Number(a.fee)}},true);
  if(r?.ok&&!r.rejected&&$("modal").open)$("modal").close();return;
 }
 if(type==="project-finance-budget"||type==="project-finance-review"){
  const p=snapshot?.ui?.projects?.find(p=>p.seq===Number(a.id));
  if(type==="project-finance-budget")openProjectFinanceBudget(p);else openProjectFinanceReview(p);return;
 }
 if(type==="project-bank-open"){bankPortalSelect("credit");pcGo("market");return;}
 if(type==="project-finance-confirm"){
  const r=await command({op:"action",action:{type:"projectResume",id:Number(a.id)}},true);
  if(r?.ok&&!r.rejected&&$("modal").open)$("modal").close();return;
 }
 if(type==="project-credit-open"){openProjectCredit(snapshot?.ui?.projects?.find(p=>p.seq===Number(a.id)));return;}
 if(type==="project-credit-confirm"){
  const amount=Number($("project-credit-amount")?.value);if(!Number.isInteger(amount)||amount<100){toast("Saisis au moins 100 k€.");return;}
  const r=await command({op:"action",action:{type:"projectCreditDraw",id:Number(a.id),amount}},true);
  if(r?.ok&&!r.rejected&&$("modal").open)$("modal").close();return;}
 if(type==="dossier-plant"){zone=Number(a.z);tab="plant";navigation();$("viewpanel").replaceChildren();await read(true);return;}
 if(type==="watch-stock"){
  if(snapshot?.ui?.benchmark?.rivals.some(r=>r.i===Number(a.id))&&vdMarketsFocus("stock",String(a.id)))pcGo("rivals");
  return;
 }
 if(type==="arena-zone"){arenaZone=a.k;if(snapshot)show(snapshot,true);return;}
 if(type==="carbon-tab"){carbonTab=a.k;if(snapshot)show(snapshot,true);return;}
 if(type==="plant-inspection"){
  const x=snapshot?.ui.plants?.find(p=>p.id===Number(a.id)),q=x?.inspection;if(!q||q.attempted)return;
  modal(`<p class=label>EXPLOITATION / AVIS DE CONTRÔLE</p><h2>${e(x.name)}</h2><p>${e(q.authority)} · ${e(q.reason)}. Le contrôle est déjà facturé ; aucun choix ne rembourse ces frais.</p><div class=tiles><section class=tile><h3>Suivre le contrôle</h3><p>Redémarrage manuel à l’échéance. Aucun surcoût.</p>${button("close","Attendre la fin du contrôle","","primary")}</section><section class="tile inspection-note"><h3>Faveur clandestine</h3>${row("Dépense non récupérable",money(q.shortcut))}${row("Chance de lever la suspension",unit(q.success*100,"%",0))}${row("Risque d’audit ultérieur",unit(q.risk*100,"%",0))}${row("En cas de condamnation",money(q.fine)+" + suspension")}${button("plant-integrity-confirm","Prendre le risque",`data-id="${x.id}" ${q.shortcut>snapshot.game.cash?"disabled":""}`,"danger")}</section></div>`);return;
 }
 if(type==="plant-integrity-confirm"){
  $("modal").close();
  await command({op:"action",action:{type:"plantIntegrity",id:Number(a.id)}});return;
 }
 if(type==="plant-maintenance"){
  const x=snapshot?.ui.plants?.find(p=>p.id===Number(a.id));if(!x?.maintenance)return;
  modal(`<section class=maintenance-wide><p class=label>MAINTENANCE / COMPARATIF DES DEVIS</p><h2>${e(x.name)}</h2><p>Usure actuelle : ${unit(x.wear,"%",1)}.${x.wear<.25?" Aucune intervention n’est nécessaire à ce niveau.":""} La production est interrompue pendant la réparation.</p><div class=maintenance-options>${x.maintenance.map(q=>`<div class=tile><h3>${e(q.name)}</h3><p>${e(q.note)}</p>${row("Prix tout compris",money(q.fee))}${row("Arrêt prévu",unit(q.hours,"h simulées",0))}${row("Usure après intervention",unit(q.residual,"%",2))}${button("plant-maintenance-confirm","Confier l’intervention",`data-k="${q.k}" data-id="${x.id}" ${!q.enabled||x.wear<.25||q.fee>(snapshot?.game.cash??0)?"disabled":""}`,"primary")}</div>`).join("")}</div><div class=group>${button("close","Annuler","","ghost")}</div></section>`);return;
 }
 if(type==="plant-maintenance-confirm"){
  const x=await command({op:"action",action:{type:"repair",k:a.k,id:Number(a.id)}});if(x?.ok&&!x.rejected&&$("modal").open)$("modal").close();return;
 }
 if(type==="rescue-request-review"){
  const d=snapshot?.ui.restructuring,k=b.dataset.k;
  if(k==="request"&&!d?.request?.allowed||k==="withdraw"&&!d?.record?.voluntary||!["request","withdraw"].includes(k))return;
  const body=k==="request"?"L’horloge sera mise en pause pour comparer les scénarios. Aucune dette, part, installation ou somme en caisse ne sera modifiée. Tu pourras retirer la demande avant de signer.":"La demande sera retirée sans frais et la simulation restera en pause.";
  modal('<div class=label>REDRESSEMENT · CONFIRMATION</div><h2>'+(k==="request"?"Ouvrir une audience volontaire":"Retirer la demande")+'</h2><p>'+body+'</p><div class=group>'+
   button("rescue-request-confirm",k==="request"?"Ouvrir l’audience":"Confirmer le retrait",'data-k="'+k+'"',"primary")+button("close","Annuler","","ghost")+'</div>');return;
 }
 if(type==="rescue-request-confirm"){
  const k=b.dataset.k;if(!["request","withdraw"].includes(k))return;
  b.disabled=true;
  try{const x=await command({op:"action",action:{type:k==="request"?"rescueRequest":"rescueWithdraw"}},true);
   if(x?.ok&&!x.rejected&&$("modal").open)$("modal").close();
  }finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(["capital-review","capital-confirm","capital-quote","capital-show-draft","capital-sign"].includes(type)){
  const c=snapshot?.ui?.restructuring?.recovery;
  if(!c)return;
  if(type==="capital-review"){
   const mandate=a.k==="mandate";if(mandate?!c.canMandate:!c.canRestore)return;
   modal('<p class=label>REDRESSEMENT</p><h2>'+ (mandate?"Pacte de relance":"Réexamen de la gestion")+'</h2><p>'+
    (mandate?"Le principal actionnaire t’attribue une première tranche de 5 %. Aucun financement, aucun droit supplémentaire et aucun rachat ne sont déclenchés.":"Tu reprends la gestion courante, sans changement de capital. L’État conserve son veto stratégique tant que tu n’as pas retrouvé la majorité selon l’accord.")+'</p>'+
    button("capital-confirm","Confirmer",`data-k="${a.k}"`,"primary")+button("close","Annuler","","ghost"));return;
  }
  if(type==="capital-show-draft"){if(c.draft)modal(vdCapitalQuoteDialog(c));return;}
  if(type==="capital-quote"){
   const q=c.choices.find(x=>x.id===a.k);if(!q||q.reason||busy)return;
   const x=await command({op:"action",action:{type:"capitalQuote",k:q.id}});
   const out=x?.ui?.restructuring?.recovery;
   if(x?.ok&&!x.rejected&&out?.draft&&tab==="market")modal(vdCapitalQuoteDialog(out));return;
  }
  const act=type==="capital-sign"?{type:"capitalSign",quote:a.quote}:{type:a.k==="mandate"?"capitalMandate":"capitalRestore"};
  if(type==="capital-sign"&&(!c.draft||c.draft.token!==a.quote||c.draft.reason)||busy)return;
  const x=await command({op:"action",action:act});
  if(x?.ok&&!x.rejected){if($("modal").open)$("modal").close();$("vd-capital-recovery")?.scrollIntoView({block:"start"});}return;
 }
 if(type==="rescue-review"){
  const q=snapshot?.ui.restructuring?.offers?.find(o=>o.id===b.dataset.k);if(!q)return;
  const body=q.kind==="public"?"L’État reçoit les parts et peut refuser les nouveaux projets stratégiques.":q.kind==="equity"?"L’investisseur reçoit des parts et une préférence sur les dividendes effectivement distribuables.":"L’actif #"+q.securityId+" garantit le prêt. Le capital et les intérêts sont dus à J+180.";
  modal(`<div class=label>RESTRUCTURATION</div><h2>${e(vdRescueLabel(q))}</h2>${vdRescueOrderTerms(snapshot.game,q)}<p>${e(body)}</p><div class=group>${button("rescue-sign",q.shareBps===10000?"Signer la cession intégrale":"Signer l’accord",`data-k="${e(q.id)}"`,q.shareBps===10000?"danger":"primary")}${button("close","Annuler","","ghost")}</div>`);return;
 }
 if(type==="rescue-sign"){
  const x=await command({op:"action",action:{type:"rescueAccept",quote:b.dataset.k}});
  if(x?.ok&&!x.rejected){if($("modal").open)$("modal").close();$("vd-rescue-followup")?.scrollIntoView({block:"start"});}
  return;
 }
 if(type==="rescue-hearing-review"){
  const d=snapshot?.ui.restructuring,k=b.dataset.k;
  if(!d||!["rescueSupervise","rescueRestart"].includes(k))return;
  const q=k==="rescueSupervise"?d.takeovers?.find(o=>o.key===b.dataset.quote):null;
  if(k==="rescueSupervise"&&!q||k==="rescueRestart"&&d.phase!=="hearing")return;
  const heading=q?q.label:"Ouvrir une nouvelle campagne";
  const details=q?row("Dette avant accord",money(q.debtEUR/1000))+row("Dette rachetée et effacée",money(q.waivedEUR/1000))+
   row("Dette laissée à l’entreprise",money(q.remainingEUR/1000))+row("Apport en fonds propres",money(q.cashEUR/1000))+
   row("Ton capital après accord",unit(q.founderBps/100,"%",2))+row("Capital de l’État après accord",unit(q.shareBps/100,"%",2))+
   (q.privateBps?row("Investisseurs privés",unit(q.privateBps/100,"%",2)):"")+
   '<p>'+e(vdTakeoverRights[q.governance])+'</p>':'<p>L’ancienne partie sera conservée en archive téléchargeable. La nouvelle démarre sans ses actifs, progressions ni dettes.</p>';
  const attrs='data-k="'+k+'" data-id="'+d.record.openedAt+'"'+(q?' data-quote="'+e(q.key)+'"':"");
  modal('<div class=label>AUDIENCE</div><h2>'+e(heading)+'</h2>'+details+'<div class=group>'+button("rescue-hearing-confirm",q?"Signer ce décompte":"Créer la nouvelle partie",attrs,"primary")+button("close","Revenir aux options","","ghost")+'</div>');return;
 }
 if(type==="rescue-hearing-confirm"){
  const k=b.dataset.k;if(!["rescueSupervise","rescueRestart"].includes(k))return;
  const action={type:k,id:Number(b.dataset.id)};
  if(k==="rescueSupervise")action.quote=b.dataset.quote;
  const x=await command({op:"action",action});if(x?.ok&&!x.rejected&&$("modal").open)$("modal").close();return;
 }
 if(type==="rescue-archive"){
  try{
   const r=await fetch("/api/campaign/archive",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:Number(b.dataset.id)}),cache:"no-store",credentials:"same-origin"});
   if(!r.ok)throw new Error("Archive indisponible.");
   const saved=await r.json();await validateCampaignCopy(saved);
   const url=URL.createObjectURL(new Blob([JSON.stringify(saved)],{type:"application/json"})),a=document.createElement("a");
   a.href=url;a.download="Volt-Dominion-ancienne-campagne-"+b.dataset.id+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(error){toast(error?.message||"Archive indisponible.");}return;
 }
 if(type==="plant-disposal"){
  const a=snapshot?.ui.plants?.find(p=>p.id===Number(b.dataset.id));if(!a?.retire)return;
  const battery=a.k==="battery"?snapshot.ui.batteries?.find(x=>x.id===a.id):null;
  if(a.k==="battery"&&!battery){toast("Mesure indisponible : actualise le parc avant de céder.");return;}
  const reserve=battery?.stored??0, hasReserve=reserve>1e-6, active=battery&&(battery.effective!=="stop"||a.on);
  const note=battery?(active?"<p>La confirmation arrête et cède uniquement cette batterie, sans modifier les autres consignes.</p>":"")+
   (hasReserve?`<p>Les <strong>${unit(reserve,"MWh",3)}</strong> restants, réserve de sécurité comprise, sont cédés avec la batterie sans supplément. Tu n’as pas à les décharger.</p>`:""):"";
  const confirm=active?"Arrêter et céder":hasReserve?"Confirmer la cession avec réserve":"Confirmer la cession";
  const sale=`data-k="plantSell" data-id="${a.id}"`+(battery?` data-stored-mwh="${reserve}" data-stop-battery="1" data-resale-k="${a.retire.resale}"`:"");
  modal(`<p class=label>SORTIE DU PARC</p><h2>${e(a.name)}${battery?" nº "+a.id:""}</h2><p>L’opération retire définitivement cet ouvrage du parc. Le raccordement du secteur et les autres installations restent en place.</p>${note}<div class=group>${button("plant-disposal-confirm",confirm+" · +"+money(a.retire.resale),sale,"primary")}${button("plant-disposal-confirm","Démanteler · "+money(a.retire.retireFee),`data-k="plantRetire" data-id="${a.id}" ${active||hasReserve?"disabled":""}`,"danger")}${button("close","Annuler","","ghost")}</div>`);return;}
 if(type==="plant-disposal-confirm"){
  const t=b.dataset.k;if(t!=="plantSell"&&t!=="plantRetire")return;
  const action={type:t,id:Number(b.dataset.id)};
  if(t==="plantSell"&&b.dataset.storedMwh!==undefined)action.storedMWh=Number(b.dataset.storedMwh);
  if(t==="plantSell"&&b.dataset.stopBattery==="1"){action.stopBattery=true;action.resaleK=Number(b.dataset.resaleK);}
  const x=await command({op:"action",action});if(x?.ok&&!x.rejected&&$("modal").open)$("modal").close();return;}
 if(type==="eo-mode"){eoToggle();return;}
 if(type==="eo-refresh"){void eoLoad();return;}
 if(type==="eu-wide"){euWide=!euWide;if(snapshot)show(snapshot,true);return;}
 if(type==="eu-probe-short"&&(hubScreen!=="game"||!snapshot?.game.hq))return;
 if(type==="benchmark-map"){
  benchmarkRival=a.id!==undefined&&Number.isInteger(Number(a.id))?Number(a.id):null;
  mapscope="local";euroLayer="rivals";euroRivalKey=null;euAssetId=null;
  pcGo("map");return;
 }
 if(type==="euro-close-selection"){closeEuroSelection();return;}
 if(type==="eu-asset"){
  if(!b.closest("#euro-selection"))rememberEuroOrigin(b);
  zone=Number(a.z);euAssetId=Number(a.id);euroRivalKey=null;
  const target=snapshot?.ui.zones?.find(x=>x.z===zone);
  const zoom=mapscope!=="local";mapscope="local";if(snapshot)show(snapshot,true);if(zoom&&target)euroFocus(target.geo,70);if(a.scrollMap==="1")$("euro-selection")?.scrollIntoView({block:"nearest"});focusEuroSelection();return;
 }
 if(type==="eu-study"){euStudyKind=a.k;if(snapshot)show(snapshot,true);return;}
 if(type==="eo-probe"||type==="eu-probe-short"){euAssetId=null;euroRivalKey=null;eoPointArmed=!eoPointArmed;if(snapshot)show(snapshot,true);return;}
 if(type==="eo-clear"){eoPoint=null;eoCampaignPoint=null;if(eoMode)void eoLoad();else if(snapshot)show(snapshot,true);return;}
 if(type==="eu-layer"){euroLayer=a.k;if(snapshot)show(snapshot,true);return;}
 if(type==="eu-basemap"){if(euroSetBackground(a.k)&&snapshot)show(snapshot,true);return;}
 if(type==="eu-zoom"){euroZoom(a.k==="in"?.8:1.25);return;}
 if(type==="eu-reset"){euroReset();return;}
 if(type==="eu-focus"){
  const bank=snapshot?.ui.hubs, city=snapshot?.game.hq===null?startPick.hub:euroInspect??snapshot?.game.hq;
  const target=euroActive?.local?snapshot?.ui.zones?.find(z=>z.z===zone):bank?.find(h=>h.id===city);if(target)euroFocus(target.geo,euroActive?.local?64:190);if(a.scrollMap==="1")$("euro-stage")?.scrollIntoView({block:"nearest"});return;
 }
 if(type==="eu-pick"){
  if(eoPointArmed&&snapshot?.game?.hq){
   const hit=a.z!==undefined?snapshot.ui.zones?.find(x=>x.z===Number(a.z)):snapshot.ui.hubs?.find(x=>x.id===a.k);
   if(hit){eoTakePoint(hit.geo,$("euro-stage"));return;}
  }
  euAssetId=null;euroRivalKey=null;euroGeoPicked=null;if(snapshot?.game.hq===null)startPick.hub=a.k;else if(a.z!==undefined)zone=Number(a.z);else euroInspect=a.k;if(snapshot)show(snapshot,true);if(a.center==="1"){const point=snapshot?.ui?.zones?.find(z=>z.z===zone);if(point)euroFocus(point.geo,70);}if(eoMode&&!euroActive?.local)void eoLoad();return;}
 if(type==="eu-compare"){
  if(euroCompare.includes(a.k))euroCompare=euroCompare.filter(k=>k!==a.k);
  else if(euroCompare.length<3)euroCompare.push(a.k);
  else{toast("Retire un site pour en épingler un autre.");return;}
  if(snapshot)show(snapshot,true);return;
 }
 if(type==="eu-local"){mapscope="local";if(snapshot)show(snapshot,true);if(eoMode)void eoLoad();return;}
 if(type==="atlas-rival-event"){
  const note=snapshot?.ui?.atlasCompetition?.announcements.find(x=>x.i===Number(a.id)&&x.point?.z===Number(a.z));
  const place=snapshot?.ui?.zones?.find(x=>x.z===note?.point?.z);
  if(!place)return;
  const pins=(snapshot.ui.competitors??[]).filter(x=>x.i===note.i);
  const pin=pins.find(x=>x.z===place.z)??pins.find(x=>atlasRivalKind(x)==="base");
  mapscope="local";zone=place.z;euAssetId=null;euroLayer="rivals";euroRivalKey=pin?atlasRivalKey(pin):null;
  euroReturnTo=null;show(snapshot,true);euroFocus(place.geo,70);focusEuroSelection();return;
 }
 if(type==="eu-rival"){
  const r=snapshot?.ui.competitors?.find(x=>x.i===Number(a.id)&&atlasRivalKind(x)===(a.k??"base")&&(a.z===undefined||x.z===Number(a.z)));
  if(!r)return;
  if(!b.closest("#euro-selection"))rememberEuroOrigin(b);
  euroRivalKey=atlasRivalKey(r);euAssetId=null;euroLayer="rivals";
  if(mapscope==="local")zone=r.z;else euroInspect=snapshot.game.hq;
  show(snapshot,true);euroFocus(r.geo,mapscope==="local"?70:160);focusEuroSelection();return;
 }
 if(type==="eu-mine"){
  const sector=Number(a.z);if(!snapshot?.ui?.zones?.some(x=>x.z===sector&&x.owned))return;
  zone=sector;minePick.site=warehousePick.site=String(sector);warehousePick.region=snapshot.game.hq;
  pcGoPart("mining","sites");return;
 }
 if(type==="atlas-implant-open"){
  const pt=a.k==="point"?euroGeoPicked:null;
  const h=a.k==="hub"?snapshot?.ui?.hubs?.find(x=>x.id===a.region):null;
  if((pt&&!pt.hub)||h){atlasImplantContext={h,point:pt,home:h?.id===snapshot.game.hq};modal(atlasImplantDialog(h,pt,atlasImplantContext.home));}return;
 }
 if(type==="atlas-implant-select"||type==="atlas-implant-save"){
  const ctx=atlasImplantContext,point=ctx&&atlasStudyPoint(ctx.h,ctx.point);
  if(!point||!atlasSectorEstimate(point,a.k))return;
  const saved=type==="atlas-implant-save"?atlasSaveProspect(ctx,a.k):null;
  modal(atlasMarketStudyDialog(ctx,a.k,snapshot?.ui?.atlasInvest,snapshot?.game?.cash,saved));return;
 }
 if(type==="atlas-implant-back"){
  if(atlasImplantContext){const ctx=atlasImplantContext;modal(atlasImplantDialog(ctx.h,ctx.point,ctx.home));}return;
 }
 if(type==="atlas-implant-notebook"){
  modal(atlasProspectNotebook(snapshot?.ui?.hubs??[],snapshot?.ui?.atlasInvest?.prospects??[]));return;
 }
 if(["atlas-prospect-heat","atlas-prospect-resume","atlas-prospect-review","atlas-prospect-act","atlas-prospect-back","atlas-heat-open","atlas-heat-work-open","atlas-heat-work-review","atlas-heat-confirm"].includes(type)){
  const market=snapshot?.ui?.atlasInvest;
  if(type==="atlas-prospect-resume"||type==="atlas-heat-open"){
   const q=(market?.prospects??snapshot?.ui?.heatNetworks)?.find(x=>x.key===a.k);if(!q)return;
   atlasHeatContext=prospectIdentity(q);atlasImplantContext={h:null,point:{pt:[q.lon,q.lat],country:q.country},home:false};
  }
  if(type==="atlas-prospect-heat"){
   const p=atlasImplantContext&&atlasStudyPoint(atlasImplantContext.h,atlasImplantContext.point);
   atlasHeatContext=p&&prospectIdentity({k:"heat",country:p.country,lon:p.pt[0],lat:p.pt[1]});
  }
  if(type==="atlas-prospect-back"){
   if(atlasImplantContext)modal(atlasMarketStudyDialog(atlasImplantContext,"heat",market,snapshot?.game?.cash));return;
  }
  const base=atlasHeatContext;if(!base)return;
  const q=(market?.prospects??snapshot?.ui?.heatNetworks)?.find(x=>x.key===base.key)??prospectView(snapshot.game,base);
  if(type==="atlas-heat-confirm"){
   const step=a.step,cost=Number(a.cost),turn=Number(a.turn),v=tab;
   if(!q?.infrastructure?.next||busy||q.turn!==turn||q.infrastructure.next.id!==step||q.infrastructure.next.cost!==cost){toast("Le devis a changé. Rouvre le dossier.");return;}
   b.disabled=true;
   try{
    const x=await command({op:"action",action:{...base,type:"heatWork",step,cost,turn}});
    const u=x?.ui,updated=(u?.atlasInvest?.prospects??u?.heatNetworks)?.find(p=>p.key===base.key);
    if(updated&&tab===v&&$("modal")?.open)modal(atlasHeatDialog(updated,x.game.cash,u.atlasInvest?.financing));
   }finally{if(b.isConnected)b.disabled=false;}
   return;
  }
  if(type==="atlas-prospect-act"){
   const actionType={talk:"prospectTalk",intent:"prospectIntent",study:"prospectStudy"}[a.k];
   if(!actionType||busy)return;
   b.disabled=true;
   try{
    const x=await command({op:"action",action:{...base,type:actionType,turn:q.turn,choice:a.choice,...(a.k==="study"?{cost:q.fee}:{})}});
    const updated=x?.ui?.atlasInvest?.prospects?.find(p=>p.key===base.key);
    if(updated&&tab==="map"&&$("modal")?.open)modal(atlasHeatDialog(updated,x.game.cash,x.ui.atlasInvest.financing));
   }finally{if(b.isConnected)b.disabled=false;}
   return;
  }
  modal(atlasHeatDialog(q,snapshot.game.cash,market?.financing,type==="atlas-heat-work-review"?"work":type==="atlas-prospect-review"));return;
 }
 if(type==="atlas-implant-resume"){
  const study=atlasSavedProspects()[Number(a.id)];if(!study)return;
  const h=snapshot?.ui?.hubs?.find(x=>x.id===study.hub)??null;
  atlasImplantContext={h,point:study.point,home:h?.id===snapshot?.game?.hq};
  modal(atlasMarketStudyDialog(atlasImplantContext,study.k,snapshot?.ui?.atlasInvest,snapshot?.game?.cash));return;
 }
 if(type==="atlas-finance-close"){atlasFinanceRemember(null);atlasFinanceJump=false;if(snapshot)show(snapshot,true);return;}
 if(type==="atlas-finance-back"){
  const q=atlasFinanceRead(snapshot?.game?.hq);
  if(q?.id!==a.study){toast("Cette étude n’est plus ouverte.");return;}
  atlasFinanceReturn=q;atlasFinanceRemember(null);workspaceGoto("map","europe");return;
 }
 if(type==="atlas-implant-next"){
  if(a.k==="finance"){
   const draft=a.study?atlasFinanceStudy(atlasImplantContext,a.sector,snapshot?.game?.hq):null;
   if(a.study&&(!draft||draft.id!==a.study)){toast("L’étude a changé. Rouvre son dossier.");return;}
   atlasFinanceRemember(draft);atlasFinanceJump=!!draft;$("modal").close();workspaceGoto("market","credit");return;
  }
  if(a.k==="local"){$("modal").close();mapscope="local";if(snapshot)show(snapshot,true);return;}
  const hub=a.k==="mining"?snapshot?.ui?.hubs?.find(x=>x.id===a.region):null;
  if(hub&&hub.id!==snapshot.game.hq){$("modal").close();warehousePick.region=hub.id;warehousePick.site="0";pcGoPart("mining","sites");}return;
 }
 if(type==="territory-from-atlas"){
  const hub=snapshot?.ui?.hubs?.find(x=>x.id===a.region);
  if(!hub||hub.id===snapshot.game.hq)return;
  warehousePick.region=hub.id;warehousePick.site=/^[0-3]$/.test(a.z??"")?a.z:"0";
  pcGoPart("mining","sites");return;
 }
 if(type==="territory-review"||type==="territory-confirm"){
  const v=snapshot?.ui?.workshop?.propertyRegions?.find(x=>x.id===a.region)?.sectors?.find(x=>x.id===a.z)?.territory,q=v?.order;
  if(!q||q.reason)return;
  if(type==="territory-review"){
   modal(`<p class=label>IMPLANTATION / CONFIRMATION</p><h2>${e(q.title)}</h2><p>${e(v.place)} · ${money(q.price)} débités · ${unit(q.hours,"h simulées",0)}.</p><div class=group>${button("territory-confirm","Confirmer · "+money(q.price),`data-region="${e(v.hub)}" data-z="${v.z}" data-q="${e(q.token)}"`,"primary")}${button("close","Annuler")}</div>`);
   return;
  }
  if(a.q!==q.token){$("modal").close();toast("Le devis a changé. Vérifie le nouvel échéancier.");return;}
  b.disabled=true;
  try{const r=await command({op:"action",action:{type:"territoryStep",hub:v.hub,z:v.z,k:q.key,quote:q.token}});if(r?.ok&&!r.rejected)$("modal").close();}
  finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(type==="warehouse-atlas"){
  if(a.region===snapshot?.game?.hq){mapscope="local";zone=Number(a.z);}
  else{mapscope="europe";euroInspect=a.region;}
  pcGo("map");return;
 }
 if(type==="eu-build"){zone=Number(a.z);tab="plant";navigation();$("viewpanel")?.replaceChildren();if(!polling)await read(true);return;}
 if(type==="atlas-scope"){
  if(!["europe","france","local"].includes(a.k))return;
  if(mapscope===a.k&&!euroGeoPicked)return;
  euroGeoPicked=null;mapscope=a.k;
  const x=snapshot,panel=$("viewpanel");
  if(x?.view==="map"&&tab==="map"&&hubScreen==="game"&&!pcDirectory&&panel?.querySelector(".eum-layout")&&
   !acquisitionConcessionJump&&benchmarkRival==null&&!vdAgendaHeat){
   // This is navigation on the current projection, not a new snapshot.
   pcRouteSync("map");workspaceUpdate(x.game,"map");navigation();
   workspaceInspectorUpdate(x);voltMountPostRoom(x,"map",pcPart("map"));
   atlasScopePatch(panel,x);atlasVectorRender(panel,x);
   voltPostIndex();
   voltLastMenuScope=null;
  }else if(x)show(x,true);
  if(eoMode)void eoLoad();return;
 }
 if(type==="map-ign"){useIgn=!useIgn;if(snapshot)show(snapshot,true);return;}
 if(type==="map-rival"){const r=snapshot?.ui.competitors?.find(x=>x.i===Number(a.id));if(!r)return;
  if(mapscope==="local"){zone=r.z;if(snapshot)show(snapshot,true);if(snapshot.game.hq==="aix"&&!useIgn)focusAtlas(zone,true);}
  if(document.getElementById("world-svg")&&worldContext){const [x,y]=wpos(r.geo),[,,w,h]=worldContext.frame;worldContext.frame=[x-w*.5,y-h*.5,w,h];repaintWorld();}
  return;}
 if(type==="atlas-city"){const h=snapshot?.ui.hubs.find(x=>x.id===a.k);if(h){const p=wpos(h.geo),[x,y,w,hh]=worldContext.frame;worldContext.frame=[p[0]-w*.5,p[1]-hh*.5,w,hh];repaintWorld();toast(h.name+(h.id===snapshot.game.hq?" · Ton siège":" · Siège possible en nouvelle partie."));}return;}
 if(type==="wiki-topic"){wikiFocus=a.k;wikiFilter="";if(snapshot)show(snapshot,true);return;}
 if(type==="wiki-guide"){wikiFocus=a.k;wikiFilter="";tab="wiki";navigation();await read(true);return;}
 if(type==="guide-replay"){if($("modal").open)$("modal").close();await command({op:"guideReplay",step:Number(a.id)});return;}
 if(type==="guide-next"){await command({op:"guideNext"});return;}
 if(type==="tutorial"){await command({op:"tutorial",enabled:a.k!=="off",restart:a.k==="restart"});if($("modal").open)$("modal").close();return;}
 if(type==="euro-deal-open"){
  const q=euroCurrent(Number(a.id));if(q)modal(euroDealDialog(q));return;
 }
 if(type==="euro-unlock-route"){
  if(a.k==="network"){if(a.id!==undefined){acquisitionGridName=euroCurrent(Number(a.id))?.name??null;acquisitionGridJump=true;}$("modal").close();workspaceGoto("connections");}
  else if(a.k==="office"){$("modal").close();workspaceGoto("market","property");}
  return;
 }
 if(type==="acquisition-concession"){
  const target=snapshot?.ui?.sectors?.find(x=>x.z===Number(a.z)&&x.z>0&&!x.owned);
  if(!target)return;
  zone=target.z;mapscope="local";euAssetId=null;euroRivalKey=null;acquisitionConcessionJump=true;workspaceGoto("map","local");return;
 }
 if(type==="euro-talk"){
  const q=euroCurrent(Number(a.id)), amount=Number($("euro-deal-amount")?.value), k=$("euro-deal-mode")?.value;
  if(!q||!Number.isInteger(amount)||amount<1||amount>500000){toast("Choisis un montant entier entre 1 et 500 000 k€.");return;}
  const x=await command({op:"action",action:{type:"euroTalk",id:q.i,k,amount}});
  if(x?.ok&&!x.rejected&&euroCurrent(q.i))modal(euroDealDialog(euroCurrent(q.i)));return;
 }
 if(type==="euro-boost-renew-review"||type==="euro-boost-renew"){
  const q=snapshot?.game?.nordhavnAccord;
  if(!q?.eligible||String(q.end)!==a.q){toast("Renouvellement indisponible. Actualise Conduite.");return;}
  if(type==="euro-boost-renew-review"){
   modal('<h2>Renouveler l’accord Nordhavn</h2><p>Nouvelle fenêtre de 90 jours simulés. Le montant et l’échéancier du prêt ne changent pas.</p>'+
    button("euro-boost-renew","Confirmer le renouvellement",`data-q="${e(String(q.end))}"`,"primary")+button("close","Annuler","","ghost"));return;
  }
  const x=await command({op:"action",action:{type:"euroBoostRenew",quote:a.q}});
  if(x?.ok&&!x.rejected)$("modal").close();return;
 }
 if(type==="euro-finance-open"||type==="euro-finance-sign"){
  const q=euroCurrent(Number(a.id));
  if(!q?.financing||q.token!==a.q){toast("Le financement n’est plus disponible. Rouvre la négociation.");return;}
  if(type==="euro-finance-open"){modal(euroFinanceDialog(q));return;}
  if(q.financing.key!==a.funding){toast("Le devis a changé. Vérifie les nouveaux montants.");modal(euroFinanceDialog(q));return;}
  const x=await command({op:"action",action:{type:"euroSign",id:q.i,quote:q.token,funding:a.funding}});
  if(x?.ok&&!x.rejected)$("modal").close();
  return;
 }
 if(type==="euro-sign"){
  const q=euroCurrent(Number(a.id));if(!q||q.reason||q.token!==a.q)return;
  const x=await command({op:"action",action:{type:"euroSign",id:q.i,quote:q.token}});
  if(x?.ok&&!x.rejected)$("modal").close();return;
 }
 if(type==="euro-company-open"){
  const q=euroCurrent(Number(a.id)),book=euroCabinetBook();
  if(q?.progress.ready&&book&&!q.company)modal(euroCompanyDialog(q,book));return;
 }
 if(type==="euro-company-review"){
  const q=euroCurrent(Number(a.id)),b=euroCabinetBook(),name=$("euro-company-name")?.value.trim(),country=$("euro-company-country")?.value,
   form=$("euro-company-form")?.value,regime=$("euro-company-regime")?.value,disclose=$("euro-company-disclose")?.checked===true;
  if(!q||!name||name.length<3||name.length>54||!b?.countries[country]||!b?.forms[form]||!b?.regimes[regime]){const m=$("euro-company-error");if(m)m.textContent="Choisis un nom entre 3 et 54 caractères et les trois options.";return;}
  const c=b.countries[country],f0=b.forms[form],t=b.regimes[regime],cost=c.legal+f0.extra;
  euroCabinetPending={type:"euroCompany",id:q.i,name,country,form,regime,disclose,cost};
  const reason=q.funds.auxiliary>0&&!disclose?"Le compte auxiliaire doit être déclaré. Ses fonds restent séparés.":q.funds.declared<cost?"Trésorerie déclarée insuffisante.":"";
  modal('<p class=label>DEVIS · CABINET INTERNATIONAL</p><h2>'+e(name)+'</h2><p>'+e(f0.name)+' · '+e(c.name)+' · '+e(t.name)+'</p>'+
   row("Honoraires à payer",money(cost))+row("Impôt fictif",unit(t.tax+c.delta,"%"))+row("Frais par clôture",money(t.admin+(f0.adminExtra??0)))+row("Immatriculation",unit(f0.days??0,"j simulés"))+row("Part distribuable versée au groupe",unit(t.payout,"%"))+
   (reason?'<p class=warn>'+e(reason)+'</p>':button("euro-company-confirm","Payer l’avocat · "+money(cost),"","danger"))+
   button("euro-company-open","Modifier",`data-id="${q.i}"`,"ghost")+button("close","Annuler","","ghost"));return;
 }
 if(type==="euro-company-confirm"){
  const action=euroCabinetPending;if(!action)return;
  b.disabled=true;try{const x=await command({op:"action",action});if(x?.ok&&!x.rejected){euroCabinetPending=null;const q=euroCurrent(action.id);if(q)modal(euroDealDialog(q));}}
  finally{if(b.isConnected)b.disabled=false;}return;
 }
 if(type==="atlas-stock"||type==="atlas-opa-review"){
  const r=snapshot?.ui?.atlasInvest?.rivals.find(x=>x.i===Number(a.id));if(!r)return;
  if(type==="atlas-stock"){if(vdMarketsFocus("stock",String(r.i))){if($("modal").open)$("modal").close();pcGo("rivals");}}
  else if(!r.reason&&r.floor+350<=snapshot.game.cash)openOpa(r);
  return;
 }
 if(type==="open-opa"){const rival=snapshot?.ui.rivals.find(x=>x.i===Number(a.id));if(rival)openOpa(rival);return;}
 if(type==="opa"){const val=Number($("opa-amount")?.value);if(!Number.isInteger(val)||val<1000){toast("Saisis une offre valide au-dessus de 1 000 k€.");return;}$("modal").close();await command({op:"action",action:{type,id:Number(a.id),amount:val}});return;}
 if(type==="open-safety"||type==="view"&&b.closest("#briefpanel .safety-alert")){
  pcOpenAlert(a.v);return;
 }
 if(type==="defend"){
  const g=snapshot?.game,h=snapshot?.ui?.threat;
  if(tab!=="ops"||snapshot?.view!=="ops"||!h||h.defended||h.at<=g.t)return;
  const result=await command({op:"action",action:{type:"defend"}});
  if(result?.ok&&!result.rejected&&tab==="ops"){pcAlertFocus="ops";pcFocusAlert(tab);}
  return;
 }
 if(type==="view"){
  if(a.v==="arena"&&/^\d+$/.test(a.atlasRival??"")&&["local","europe","world"].includes(a.scope)){
   vdArenaMode="intelligence";vdArenaScope=a.scope;vdArenaRival=a.atlasRival;
  }
  pcGo(a.v);return;
 }
 if(type==="zone"){zone=Number(a.z);if(snapshot)show(snapshot,true);return;}
 if(type==="warehouseFile"){
  if(a.region!==snapshot?.game?.hq)return;
  b.disabled=true;
  try{await command({op:"action",action:{type,k:a.kind,z:Number(a.z),deal:a.deal,quote:a.q}});}
  finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(type==="warehouseReply"){await command({op:"action",action:{type,id:Number(a.id),choice:Number(a.choice)}});return;}
 if(type==="tender-route-review"){
  const activeTender=snapshot?.view==="tenders"?snapshot.ui.active:null;
  const mark=tenderRouteReview(snapshot?.game,activeTender,a.k);
  if(mark)modal(mark);
  return;
 }
 if(type==="tender-route-confirm"){
  b.disabled=true;
  try{const result=await command({op:"action",action:{type:"tenderRoute",k:a.k,quote:a.q}});
   if(result?.ok&&!result.rejected)$("modal").close();
   else {
    const updated=tenderRouteReview(snapshot?.game,snapshot?.ui?.active,a.k);
    if(updated)modal(updated);else $("modal").close();
   }
  }finally{b.disabled=false;}return;
 }
 if(type==="mine-rd-bench-open"){mineRdBenchOpen(snapshot?.ui?.workshop,a.id,a.k);return;}
 if(type==="mine-rd-review"){
  mineResearchReview(snapshot?.game,snapshot?.ui?.workshop,a);return;
 }
 if(type==="mine-rd-confirm"){
  const action=mineResearchAction(snapshot?.game,snapshot?.ui?.workshop,a);
  if(action){
   b.disabled=true;
   try{const result=await command({op:"action",action});if(result?.ok&&!result.rejected)$("modal").close();else mineResearchReview(snapshot?.game,snapshot?.ui?.workshop,a);}
   finally{b.disabled=false;}
  }return;
 }
 if(type==="chia-inline-quote"){
  const form=b.closest("#chia-inline-form");if(!form)return;
  const selected=k=>form.querySelector('[data-chia-draft="'+k+'"]').value;
  const hw=form.querySelector('[data-chia-draft="cpu"]')?{cpu:selected("cpu"),ram:Number(selected("ram")),cooling:selected("cooling"),media:selected("media")}:null;
  await hardwareIssueUi({type:"chiaOrder",k:selected("kit"),site:Number(selected("site")),settle:selected("settle"),...(hw?{hardware:hw}:{})},b);return;
 }
 if(type==="chia-order"){await hardwareIssueUi({type:"chiaOrder",k:a.k,site:Number(a.z)},b);return;}
 if(type==="mine-power-open"||type==="mine-power-cancel-review"){
  const site=snapshot?.ui?.workshop?.powerContracts?.find(x=>x.z===Number(a.z));
  if(!site)return;
  const close=button("close","Retour",'type="button"',"ghost");
  if(type==="mine-power-cancel-review"){
   if(!site.contract)return;
   modal('<section class="tile"><h2>Résilier la capacité · '+e(site.label)+'</h2><p>Le mois commencé n’est pas remboursé. Le renouvellement et le droit d’import lié à l’abonnement prennent fin.</p>'+
    button("mine-power-commit","Confirmer la résiliation",'type="button" data-z="'+site.z+'" data-ref="'+e(site.contract.token)+'" data-cancel="1"',"primary")+" "+close+'</section>');return;
  }
  if(!site.limits)return;
  const dflt=Object.keys(site.limits).find(k=>site.limits[k].maxKW>0);
  if(!dflt){toast("Pas de capacité de raccordement à réserver.");return;}
  modal('<section class="tile" id="mine-power-form"><h2>Dimensionner · '+e(site.label)+'</h2><label>Collectivité <select name="authority">'+Object.entries(site.limits).map(([k,x])=>'<option value="'+k+'"'+(x.maxKW<1?' disabled':'')+'>'+e(x.label)+' · max. '+x.maxKW+' kW</option>').join("")+
   '</select></label><label> Pilotage <select name="mode"><option value="manual">Manuel</option><option value="auto">Auto (+30 %)</option></select></label><p><label>Plafond d’import <input type="range" name="kw" min="1" max="'+site.limits[dflt].maxKW+'" value="1"> <output>1 kW</output></label></p>'+
   '<p>La puissance commandée est un plafond, pas une fourniture garantie. Pour augmenter physiquement la capacité, passe par Raccordements.</p>'+
   button("mine-power-quote-ui","Voir le devis",'type="button" data-z="'+site.z+'"',"primary")+" "+close+'</section>');
  const form=$("mine-power-form"), auth=form.querySelector('[name=authority]'),slider=form.querySelector('[name=kw]'),out=form.querySelector("output");
  const render=()=>{slider.max=site.limits[auth.value].maxKW;out.value=slider.value+" kW";};
  auth.value=dflt;auth.addEventListener("change",render);slider.addEventListener("input",render);render();return;
 }
 if(type==="mine-power-quote-ui"){
  const form=$("mine-power-form");if(!form||busy||b.disabled)return;
  const intent=voltBeginDialogIntent(b);
  const f=name=>form.querySelector('[name="'+name+'"]').value, quote={z:Number(a.z),authority:f("authority"),mode:f("mode"),kw:Number(f("kw"))};
  b.disabled=true;
  try{
   const r=await command({op:"minePowerQuote",quote}),q=r?.ui?.minePowerQuote;
   if(!voltDialogIsCurrent(intent))return;
   if(!q){if(r?.ok&&!r.rejected)toast("Capacité indisponible, aucun débit.");return;}
   const site=r.ui?.workshop?.powerContracts?.find(x=>x.z===q.z);
   const deficit=minePowerDeficit(Number.isFinite(q.priorityShortageMW)?q:site,r.game);
   modal('<section class="tile"><h2>Devis de puissance · '+(q.authority==="region"?"Région":"Commune")+'</h2>'+
    (site?row("Secteur",e(site.label)):"")+row("Plafond d’import",unit(q.kw,"kW",0))+row("À la signature puis tous les 30 jours simulés",unit(q.monthly*1000,"€",2))+
    '<p>Électricité consommée en supplément. Le réseau alimente d’abord les clients. '+(q.spotCeiling!==null?'En Auto, l’import des fermes est coupé au-dessus de '+q.spotCeiling+' €/MWh.':'En manuel, aucun plafond de prix pour l’électricité importée.')+'</p>'+
    (!deficit&&q.priorityShortageMW===0?row("Déficit réseau au relevé",unit(0,"MW",0)):"")+
    (deficit||button("mine-power-commit","Signer et payer le premier mois",'type="button" data-z="'+q.z+'" data-authority="'+q.authority+'" data-mode="'+q.mode+'" data-kw="'+q.kw+'" data-ref="'+e(q.token)+'"',"primary"))+" "+button("close","Annuler",'type="button"',"ghost")+'</section>');
  }finally{if(b.isConnected)b.disabled=false;}return;
 }
 if(type==="mine-power-commit"){
  if(busy||b.disabled)return;
  const intent=voltBeginDialogIntent(b);
  const action={type:a.cancel?"minePowerCancel":"minePowerSign",z:Number(a.z),quote:a.ref,...(a.cancel?{}:{authority:a.authority,mode:a.mode,kw:Number(a.kw)})};
  b.disabled=true;
  try{const r=await command({op:"action",action});if(r?.ok&&!r.rejected&&voltDialogIsCurrent(intent))$("modal").close();}
  finally{if(b.isConnected)b.disabled=false;}return;
 }
 if(type==="chia-service-review"){
  const f=snapshot?.ui?.workshop?.chia?.farms.find(x=>x.id===Number(a.id)),q=f?.clientOffer;if(!q)return;
  modal('<section class=tile><h2>Préparer des plots pour un client</h2>'+row("Ferme",e(f.siteName)+" · nº "+f.id)+row("Quantité",q.plots+" plots")+row("À la livraison",unit(q.payEUR,"€",2))+row("Délai maximal",unit(q.windowHours,"h simulées",0))+
   '<p>L’atelier prépare les fichiers du client à la place de tes nouveaux plots. Le farming de tes disques existants peut continuer. Aucune somme versée si le délai est dépassé.</p><div class=group>'+
   button("chia-service-confirm","Accepter la mission",'type="button" data-id="'+f.id+'" data-q="'+e(q.token)+'"',"primary")+button("close","Annuler",'type="button"',"ghost")+'</div></section>');return;
 }
 if(type==="chia-service-confirm"){
  if(busy||b.disabled||!a.q)return;
  const intent=voltBeginDialogIntent(b);b.disabled=true;try{const result=await command({op:"action",action:{type:"chiaPlotService",id:Number(a.id),quote:a.q}});if(result?.ok&&!result.rejected&&voltDialogIsCurrent(intent))$("modal").close();}finally{if(b.isConnected)b.disabled=false;}return;
 }
 if(type==="chia-control"){
  b.disabled=true;
  try{await command({op:"action",action:{type:"chiaControl",k:a.k,id:Number(a.id)}});}finally{b.disabled=false;}return;
 }
 if(type==="fleet-pool"||type==="fleet-solo-cadence"){
  const id=Number(a.id);b.disabled=true;
  try{await command({op:"action",action:{type:type==="fleet-pool"?"fleetPool":"fleetSoloCadence",id,k:a.k}});}finally{b.disabled=false;}return;
 }
 if(type==="mine-technical"){mineProfileDialog(Number(a.id));return;}
 if(type==="fleet-profile-apply"||type==="fleet-profile-pause"){
  const id=Number(a.id),lot=snapshot?.ui?.workshop?.fleet.find(x=>x.id===id);
  if(type==="fleet-profile-pause"&&(!lot||lot.paused))return;
  b.disabled=true;
  try{const result=await command({op:"action",action:{type:type==="fleet-profile-pause"?"fleetPause":"fleetProfile",id,k:a.k}});
   if(result?.ok&&!result.rejected)mineProfileDialog(id);
  }finally{b.disabled=false;}return;
 }
 if(type==="mine-floor-choice"){mineFloorReview(Number(a.id),Number(a.group),Number(a.cell));return;}
 if(type==="mine-rd-resume"||type==="mine-rd-replacement"){
  const id=Number(a.id),w=snapshot?.ui.workshop,lot=w?.fleet.find(l=>l.id===id),research=w?.research?.lots.find(l=>l.id===id);
  if(!lot||research?.project?.stage!=="installed")return;
  if(type==="mine-rd-resume"){
   if(lot.paused){b.disabled=true;try{await command({op:"action",action:{type:"fleetPause",id}});}finally{b.disabled=false;}}return;
  }
  mineMarketFilter("asset",lot.asset,w);mineMarketFilter("vendor","",w);pcGoPart("mining","market");
  $("mm-models-heading")?.scrollIntoView({block:"start"});return;
 }
 if(type==="mine-resize-cap"){
  const n=Number(a.max),input=$("mine-resize-rigs");if(input&&Number.isInteger(n)&&n>=1&&n<=Number(input.max)){input.value=n;input.focus();}return;
 }
 if(type==="mine-resize-new-hangar"){
  const w=snapshot?.ui.workshop;
  if(!w?.sites.some(x=>x.id===a.z)||!w.buildingBook.some(x=>x.id===a.k)||!["buy","rent"].includes(a.deal))return;
  Object.assign(warehousePick,{site:a.z,region:snapshot.game.hq,kind:a.k,deal:a.deal});
  $("modal").close();pcGoPart("mining","sites");$("wm-title")?.scrollIntoView({block:"start"});return;
 }
 if(type==="mine-resize-open"){mineResizeDialog(Number(a.id));return;}
 if(type==="mine-resize-estimate"){
  const id=Number(a.id), input=$("mine-resize-rigs"), rigs=Number(input?.value);
  if(!input?.reportValidity()||!Number.isInteger(rigs))return;
  b.disabled=true;
  try{const out=await api("/api/play",{op:"fleetResizeQuote",resize:{id,rigs},view:"mining"});
   if(out?.ok&&out.ui.fleetResizeQuote)mineResizeDialog(id,out.ui.fleetResizeQuote);
   else toast(out?.msg||out?.error||"Devis indisponible.");
  }catch{toast("Le devis n’a pas pu être chargé.");}finally{b.disabled=false;}
  return;
 }
 if(type==="mine-market-rd-review"){mineMarketRdReview(snapshot?.game,snapshot?.ui?.workshop,a);return;}
 if(type==="mine-market-rd-confirm"){
  b.disabled=true;
  try{const result=await command({op:"action",action:{type:"fleetMarketRd",id:Number(a.id),k:a.k,quote:a.q}});
   if(result?.ok&&!result.rejected)$("modal").close();
  }finally{b.disabled=false;}return;
 }
 if(type==="mine-service-review"){mineServiceReview(snapshot?.game,snapshot?.ui?.workshop,a);return;}
 if(type==="mine-service-confirm"){
  b.disabled=true;
  try{const result=await command({op:"action",action:{type:"fleetMaintenance",id:Number(a.id),k:a.k,quote:a.q}});
   if(result?.ok&&!result.rejected)$("modal").close();
  }finally{b.disabled=false;}return;
 }
 if(type==="mine-resize-confirm"||type==="mine-floor-confirm"){
  b.disabled=true;
  try{
   const action=type==="mine-resize-confirm"?{type:"fleetResize",id:Number(a.id),rigs:Number(a.rigs),quote:a.q}:{type:"fleetMoveGroup",id:Number(a.id),group:Number(a.group),from:Number(a.from),cell:Number(a.cell)};
   const result=await command({op:"action",action});
   if(result?.ok&&!result.rejected)$("modal").close();
   else if(type==="mine-resize-confirm")mineResizeDialog(Number(a.id),null,result?.msg??result?.error);
   else $("modal").close();
  }finally{b.disabled=false;}return;
 }
 if(type==="mine-starter"){
  Object.assign(minePick,{asset:"ORV",machine:"nano6",host:"starter",term:"short",plan:"margin",deal:"lease",settle:"sell",site:"0",source:"grid",building:"0",rigs:"4",cooling:"air",profile:"normal"});
  mineStockPick=null;mineStudy=null;if(snapshot)show(snapshot,true);return;
 }
 if(type==="mine-stock-clear"){mineStockPick=null;mineStudy=null;if(snapshot)show(snapshot,true);return;}
 if(type==="mine-stock-open"){
  const w=snapshot?.ui?.workshop,o=w?.stockMarket?.offers.find(x=>x.id===a.k),m=w?.machines.find(x=>x.id===o?.machine);
  if(!o?.remaining||!m)return;
  const current=w.hosts.find(h=>h.id===minePick.host&&h.id!=="local"&&h.cooling.some(k=>m.cooling.includes(k))&&h.min<=o.remaining);
  const h=current??w.hosts.find(h=>h.id==="sla"&&h.cooling.some(k=>m.cooling.includes(k))&&h.min<=o.remaining);
  if(!h)return;
  Object.assign(minePick,{asset:o.asset,machine:o.machine,host:h.id,source:"grid",deal:"buy",term:"medium",rigs:String(Math.min(50,o.remaining)),profile:"normal",cooling:h.cooling.find(k=>m.cooling.includes(k))});
  mineStockPick=o.id;mineStudy=null;mineTab="configure";show(snapshot,true);$("viewpanel")?.querySelector(".mine-stock-selection")?.scrollIntoView({block:"center"});return;
 }
 if(type==="mine-market-model"||type==="mine-market-host"||type==="mine-diversify"){
  const w=snapshot?.ui?.workshop;if(!w)return;
  if(type==="mine-market-model"){
   const m=w.machines.find(x=>x.id===a.k);if(!m)return;
   const existing=a.id?w.fleet.find(x=>x.id===Number(a.id)):null;
   if(a.id&&!existing)return;
   const coin=w.assets.find(x=>x.id===(a.asset??existing?.asset??minePick.asset)&&x.algo===m.algo)??(!a.asset&&!existing?w.assets.find(x=>x.algo===m.algo):null);
   if(!coin||existing&&existing.asset!==coin.id)return;
   if(existing){
    const building=w.buildings.find(x=>x.id===existing.building);
    Object.assign(minePick,{host:existing.host,site:String(building?.z??0),building:String(building?.id??0),source:existing.source??"grid",term:existing.term,settle:existing.settle,rigs:String(existing.rigs),cooling:existing.cooling,profile:"normal"});
   }
   if(m.id!==minePick.machine||!b.closest(".mine-cooling-alternatives"))mineStockPick=null;
   minePick.machine=m.id;minePick.asset=coin.id;minePick.deal="buy";
  }else if(type==="mine-market-host"){
   const h=w.hosts.find(x=>x.id===a.k);if(!h)return;minePick.host=h.id;
   minePick.rigs=String(Math.max(h.min??1,Number(minePick.rigs)));
   if((h.minDays??0)>Number(w.terms.find(x=>x.id===minePick.term)?.days??0))minePick.term=w.terms.find(x=>x.days>=h.minDays)?.id??"long";
  }else{
   mineStockPick=null;
   const lot=w.fleet.find(x=>x.id===Number(a.id));if(!lot)return;
   const bld=w.buildings.find(x=>x.id===lot.building);
   Object.assign(minePick,{host:lot.host,site:String(bld?.z??0),building:String(bld?.id??0),source:lot.source,term:lot.term,deal:lot.deal,settle:lot.settle});
   const other=w.assets.find(x=>x.id!==lot.asset&&x.algo!==w.assets.find(y=>y.id===lot.asset)?.algo);
   if(other)minePick.asset=other.id;
  }
  mineStudy=null;mineTab="configure";show(snapshot,true);
  $("viewpanel")?.querySelector(".mine-form-sections")?.scrollIntoView({block:"start"});return;
 }
 if(type==="mine-project-nav"||type==="mine-open-room"){
  pcMiningGuide=null;
  const id=Number(a.id);if(!Number.isSafeInteger(id)||id<1)return;
  if(b.closest(".mine-project-archive"))liveDisclosures.delete("mining-archives");
  mineRoomId=id;mineSelected=id;mineTab="room";mineJump=true;
  if(!pcDirectory&&hubScreen==="game"&&tab==="mining"&&snapshot?.view==="mining")show(snapshot,true);else pcGo("mining");
  return;
 }
 if(type==="mine-select-lot"){
  mineSelected=Number(a.id);mineTab="fleet";workspaceInspect("lot",mineSelected);
  if(snapshot){show(snapshot,true);document.querySelector('[data-a="mine-select-lot"][data-id="'+mineSelected+'"]')?.focus({preventScroll:true});}
  return;
 }
 if(type==="mine-tab"&&["configure","fleet","sites","market","wallet","networks","chia","compute","history"].includes(a.k)){mineTab=a.k;if(snapshot)show(snapshot,true);return;}
 if(type==="mine-reuse"){
  const plan=snapshot?.ui.workshop?.savedPlans?.find(q=>q.id===Number(a.id));if(!plan)return;
  mineStockPick=null;
  for(const k of ["asset","machine","host","term","plan","deal","settle","source","cooling","profile","rigs"])if(plan[k]!=null)minePick[k]=String(plan[k]);
  mineStudy=null;mineTab="configure";show(snapshot,true);return;
 }
 if(type==="hosted-auto-review"||type==="hosted-auto-confirm"){
  const lot=snapshot?.ui.workshop?.fleet?.find(x=>x.id===Number(a.id)),d=lot?.hostedAuto;
  if(!d||d.enabled||lot.bridge?.active||mineEnded(lot,snapshot.game))return;
  if(type==="hosted-auto-review"){
   modal('<section class=tile><div class=label>ATELIER DE MINAGE · SERVICE FACTURÉ</div><h2>Activer Auto hébergeur · Lot '+lot.id+'</h2><p>'+unit(d.rate,"€/MWh",2)+' réellement consommé en production. Aucun abonnement ni frais à l’activation. La consigne manuelle sera rétablie si tu désactives le service.</p><div class=group>'+button("hosted-auto-confirm","Activer le service",'data-id="'+lot.id+'"',"primary")+button("close","Annuler","","ghost")+'</div></section>');return;
  }
  b.disabled=true;
  try{const x=await command({op:"action",action:{type:"fleetHostedAuto",k:"on",id:lot.id}},true);if(x?.ok&&!x.rejected&&$("modal").open)$("modal").close();}
  finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(type==="mine-policy"){await command({op:"action",action:{type:"fleetPlan",id:Number(a.id),k:a.k}});return;}
 if(type==="mine-exit-review"){
  const x=snapshot?.ui.workshop?.fleet?.find(q=>q.id===Number(a.id));if(!x)return;
  const expired=mineEnded(x,snapshot.game);
  if(!expired&&x.resale==null)return;
  modal('<div class=label>ATELIER DE MINAGE</div><h2>'+ (expired?"Archiver":"Revendre")+' le lot '+x.id+'</h2><p>'+
   (expired?"Le lot disparaîtra de l’exploitation. Les actifs déjà produits restent en portefeuille.":"Le lot est retiré du parc et la trésorerie reçoit "+money(x.resale)+". Les gains déjà conservés ne sont pas vendus.")+
   '</p><div class=group>'+button("mine-exit-confirm",expired?"Confirmer l’archivage":"Confirmer la revente",'data-id="'+x.id+'"',"primary")+button("close","Annuler","","ghost")+'</div>');return;
 }
 if(type==="mine-exit-confirm"){
  const r=await command({op:"action",action:{type:"fleetExit",id:Number(a.id)}});if(r?.ok&&!r.rejected)$("modal").close();return;
 }
 if(type.startsWith("mine-readiness-")){
  const plan=mineReadinessMemo?.plan,w=snapshot?.ui.workshop;
  if(!plan||!w||mineReadinessMemo?.key!==mineReadinessKey(snapshot.game,w)||mineTab!=="configure")return;
  if(type==="mine-readiness-use"&&Number(a.id)===plan.hangar.alternative){
   minePick.building=String(plan.hangar.alternative);mineStudy=null;show(snapshot,true);return;
  }
  if(type==="mine-readiness-warehouse"){
   const o=plan.hangar.options.find(o=>o.kind===a.k&&o.deal===a.deal);
   if(!o)return;
   Object.assign(warehousePick,{site:String(plan.site),region:snapshot.game.hq,kind:o.kind,deal:o.deal});
   pcGoPart("mining","sites");$("wm-title")?.scrollIntoView({block:"start"});return;
  }
  if(type==="mine-readiness-follow"&&Number(a.id)===plan.hangar.pending?.id){
   pcGoPart("mining","sites");const dst=$("mine-hangar-"+a.id);dst?.scrollIntoView({block:"start"});dst?.focus({preventScroll:true});return;
  }
  if(type==="mine-readiness-network"){zone=plan.site;pcGo("connections");return;}
  if(type==="mine-readiness-fuel"&&["gas","oil"].includes(plan.power.fuel)){
   gasFocus=plan.power.fuel;gasTerritory=plan.site;pcGoPart("fuels","depot");return;
  }
  return;
 }
 if(type==="fleetQuote"||type==="fleetMax"){
  if(busy)return;
  const intent=voltBeginDialogIntent(b),quote=minePayload(),maximum=type==="fleetMax",before=JSON.stringify(quote);
  busy=true;
  try{const x=await api("/api/play",{op:"fleetQuote",view:"mining",quote,...(maximum?{maximum:true}:{})});if(x.status===401){if(voltDialogSameSession(intent))await boot();return;}
   if(!voltDialogIsCurrent(intent)||tab!=="mining"||mineTab!=="configure"||JSON.stringify(minePayload())!==before)return;
   if(maximum){
    const m=x.ui?.miningMax;
    if(x.ok&&!x.rejected&&m?.rigs>0){minePick.rigs=String(m.rigs);mineStudy=null;show(x,true);$("mine-rigs")?.focus({preventScroll:true});}
    else toast(m?.reason??x.msg??x.error??"Maximum non disponible.");
    return;
   }
   if(x.ok&&x.ui.miningQuote){mineStudy={key:JSON.stringify(quote),result:x.ui.miningQuote};if(tab==="mining"){show(x,true);if(mineTab==="configure"&&x.ui.miningQuote.main?.fullCost)workspaceInspect("quote","active");}}
   else toast(x.error??"Devis indisponible.");
  }catch{if(voltDialogIsCurrent(intent))toast("Le calcul n’a pas abouti.");}finally{busy=false;}return;
 }
 if(type==="fleetOrder"){
  const order=minePayload(), study=mineStudy?.key===JSON.stringify(order)?mineStudy.result?.main:null;
  if(!study?.canOrder||study.cost>snapshot.game.cash)return;
  await hardwareIssueUi({type,...order},b);return;
 }
 if(type.startsWith("line-")&&lineHandle(type,a,ev))return;
 if(type==="connection-auto-review"){connectionAutoReview(Number(a.id),snapshot?.game,snapshot?.ui);return;}
 if(type==="contract-review"){openContractReview(a.k,snapshot?.game,snapshot?.ui);return;}
 if(type==="hedge-confirm"||type==="hedge-status"){await hedgeReceiptAction(a.id,type==="hedge-confirm");return;}
 if(type==="supply-confirm"||type==="supply-status"){await supplyReceiptAction(a.id,type==="supply-confirm");return;}
 if(type==="mkt-stock-focus"||type==="mkt-coin-focus"){if(vdMarketsFocus(type==="mkt-stock-focus"?"stock":"coin",a.k)&&snapshot)show(snapshot,true);return;}
 if(type==="crisis-review"){crisisReview(b,a);return;}
 if(type==="competition-jump"){ev.preventDefault();document.querySelector("[data-competition-journal]")?.scrollIntoView({block:"start"});return;}
 if(type==="competition-offer-review"){if(typeof competitionOfferReview==="function")await competitionOfferReview(b,a);return;}
 if(type==="private-atlas-jump"){ev.preventDefault();$("vd-atlas-private-links")?.scrollIntoView({block:"start"});return;}
 if(type==="private-link-quote"){await privateLinkQuoteUi(b,a);return;}
 if(type==="lot4-sea-scope"){if(["europe","france","coast"].includes(a.k)){lot4MaritimeScope=a.k;show(snapshot,true);}return;}
 if(type==="lot4-site"){if(snapshot?.ui?.offshore?.sites.some(s=>s.id===a.site)){lot4MaritimeSite=a.site;if(tab==="offshore")show(snapshot,true);else pcGo("offshore");}return;}
 if(type==="lot4-quote"){await lot4QuoteUi(b,a);return;}
 if(type==="xch-open-market"||type==="xch-farm"){
  const id=Number(a.id);
  if(id>0&&!snapshot?.ui?.xchMarket?.farms?.some(f=>f.farmId===id))return;
  xchSelectedFarm=id>0?id:null;
  if(tab==="xchmarket")show(snapshot,true);else pcGo("xchmarket");
  return;
 }
 if(type==="xch-quote"){await xchQuoteUi(b);return;}
 if(type==="xch-receipt"){xchDetail(a.ref,snapshot?.ui);return;}
 if(type==="xch-plan-review"){
  const request=xchTicket();if(!request)return;
  modal('<div class=label>MARCHÉS / VENTE PROGRAMMÉE</div><h2>Programmer · ferme nº '+request.id+'</h2>'+
   row("Plafond par clôture",e(xchDisplay(request.xchAtoms)))+row("Cours limite",e(request.limitPriceCents?xchEUR(request.limitPriceCents)+" / XCH":"Au marché"))+
   '<p>Une tentative à chaque clôture du pool. Le solde versé et la profondeur sont vérifiés par le moteur. Si le carnet ne peut pas exécuter le volume au cours demandé, aucun XCH n’est vendu.</p>'+
   button("xch-plan-confirm","Confirmer la consigne",'data-id="'+request.id+'" data-atoms="'+request.xchAtoms+'" data-limit="'+request.limitPriceCents+'"',"primary")+button("close","Annuler","","ghost"));
  return;
 }
 if(type==="xch-plan-confirm"||type==="xch-plan-off"){
  if(busy||b.disabled)return;
  const off=type==="xch-plan-off",intent=voltBeginDialogIntent(b);b.disabled=true;
  try{
   const result=await command({op:"action",action:{type:"xchSchedule",id:Number(a.id),mode:off?"off":"daily",xchAtoms:Number(a.atoms),limitPriceCents:Number(a.limit)}});
   if(result?.ok&&!result.rejected&&voltDialogIsCurrent(intent)&&$("modal").open)$("modal").close();
  }finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(type==="crypto-trade-review"){vdCryptoTradeReview(a.k,a.side,Number(a.size));return;}
 if(type==="crypto-trade-confirm"){await marketOrderUi("confirm",b,a);return;}
 if(["block","blockSell","carbonBuy","carbonSell"].includes(type)){
  if(!busy&&!marketOrderBusy)marketReviewDirect(type,Number(a.id));
  return;
 }
 if(["market-order-confirm","market-order-retry","market-order-status"].includes(type)){
  await marketOrderUi(type.slice("market-order-".length),b,a);return;
 }
 if(type==="cryptoBuy"){vdCryptoTradeReview(a.k,"buy",Number(a.amount));return;}
 if(type==="fleetSeed"){await command({op:"action",action:{type,k:minePick.seed}});return;}
 if(type==="competition-resume-view"){
  competitionResumePending=null;$("modal").close();pcAlertFocus="ops";pcGo("ops");return;
 }
 if(type==="competition-resume-confirm"){
  const pending=competitionResumePending;competitionResumePending=null;
  $("modal").close();if(pending)await command(pending);return;
 }
 if(type==="close"){competitionResumePending=null;$("modal").close();return;}
 if(type==="copy-seed"){const selected=rotateSeed??setupSeed;if(selected){try{await navigator.clipboard.writeText(selected);toast("Clé copiée. Colle-la dans ton authentificateur, pas dans un message.");}catch{toast("Copie manuelle : retire les espaces.");}}return;}
 if(type==="logout"){try{const x=await api("/api/logout",{});if(x.ok){closeSpotifyPanel();marketReferenceReset();stationReset();mineSelected=0;mineRoomId=null;mineStudy=null;mineTab="fleet";if(typeof lineReset==="function")lineReset();active=false;snapshot=null;workspaceLastInspection=null;workspaceCloseInspector();authentication(false);}else toast(x.error);}catch{toast("Déconnexion non confirmée.");}return;}
 if(type==="new"){openReset();return;}
 if(type==="rotate"){openRotate();return;}
 if(type==="password"){openPassword();return;}
 if(type==="help"){modal(pcShortcutsHelp());return;}
 if(type==="shift-choose"){shiftChoice=Number(a.k);if(snapshot)show(snapshot,true);return;}
 if(type==="shift"){await command({op:"shift",enabled:a.k==="on",...(a.hours?{hours:Number(a.hours)}:{})});return;}
 if(type==="shift-clear"){await command({op:"releve"});return;}
 if(type==="speed"){const n=Number(a.k);if(n)lastSpeed=n;await command({op:"speed",speed:n});return;}
 if(type==="rule"){if($("modal").open)$("modal").close();await command({op:"rule",rule:a.k});return;}
 await command({op:"action",action:{type,k:a.k,z:Number(a.z),id:Number(a.id),amount:Number($("bidamount")?.value)}});
});
document.addEventListener("keydown",ev=>{
 if(!active||ev.repeat||ev.defaultPrevented)return;
 if(uiShellKeyboard(ev)||voltCommandKeyboard(ev)||workspaceKeyboard(ev)||pcHandleKey(ev))return;
 if(ev.key==="Escape"){
  if($("modal").open&&$("vd-roadmap")&&snapshot?.game?.hq){
   ev.preventDefault();modal(hubPause(snapshot.game));$("modal").querySelector('[data-a="hub-roadmap"]')?.focus();return;
  }
  if(euWide&&document.querySelector(".eu-wide")){euWide=false;show(snapshot,true);ev.preventDefault();return;}
  if(fullDisplay()||$("modal").open)return; // Keep the native <dialog> cancellation behavior.
  if(!snapshot)return;
  ev.preventDefault();
  if(hubScreen==="game"&&snapshot.game.hq)modal(hubPause(snapshot.game));
  else if(hubScreen!=="home"){hubScreen="home";show(snapshot,true);}
  return;
 }
 if(hubScreen==="game"&&ev.code==="Space"&&!$("modal").open&&!ev.target.closest("button,input,select,textarea,a,[contenteditable],summary")){
  ev.preventDefault();void command({op:"speed",speed:snapshot?.game.speed||snapshot?.game.shift?0:lastSpeed});
 }
});
let voltPresenceAt=0;
function voltPresence(background){
 voltPresenceAt=Date.now();
 void api("/api/play",{op:"presence",background},{keepalive:true}).catch(()=>{});
}
vdBankBindGestures(document,window);
uiShellInit();
osInit();
voltMountMenuContinuity(document,window);
document.addEventListener("visibilitychange",()=>{
 if(!active)return;
 if(document.hidden){if(snapshot?.game.speed&&!snapshot?.game.shift)voltPresence(true);}
 else{voltPresence(false);if(!busy)void read();}
});
setInterval(()=>{
 if(!active||busy)return;
 if(!document.hidden)void read();
 else if(snapshot?.game.speed&&!snapshot?.game.shift&&Date.now()-voltPresenceAt>22000)voltPresence(true);
},1700);
mountSpotifyPanel();
voltReleaseStamp();
void boot();
