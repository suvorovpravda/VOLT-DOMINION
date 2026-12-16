let startPick={hub:"aix",level:"medium",business:"producer",scope:"europe",property:"domiciliation",capital:"standard",bank:"meridienne",scenario:"winter",guide:"on",worldSeed:""}, mapscope="europe";
let worldContext=null, useIgn=true;
function wpos(pair){return [(pair[0]+13)*23,(65-pair[1])*30];}
const countryText=[["FRANCE",[2,46.6]],["ESPAGNE",[-4,39.3]],["ALLEMAGNE",[10.2,51.5]],["ITALIE",[12.8,42.5]],["ROYAUME-UNI",[-1.8,54.3]],["POLOGNE",[18.6,52.1]],["OCÉAN ATLANTIQUE",[-9,46.8]]];
function localBounds(items){
 const cc=items.map(z=>wpos(z.geo)),xs=cc.map(p=>p[0]),ys=cc.map(p=>p[1]);
 const x0=Math.min(...xs)-6,y0=Math.min(...ys)-4.5, h=Math.max(16,Math.max(...ys)-y0+5),w=Math.max(h*1.57,Math.max(...xs)-x0+8);
 return [x0,y0,w,h];
}
function selectWorld(key,base,pins){
 if(worldContext?.key!==key){worldContext={key,frame:[...base],base:[...base],pins,drag:null};}
 else worldContext.pins=pins;
}
function pctWorld(p){const [x,y,w,h]=worldContext.frame;return [(p[0]-x)/w*100,(p[1]-y)/h*100];}
function repaintWorld(){
 const svg=document.getElementById("world-svg");if(!svg||!worldContext)return;
 svg.setAttribute("viewBox",worldContext.frame.join(" "));
 document.querySelectorAll("[data-world-pin]").forEach(b=>{
  const q=worldContext.pins[Number(b.dataset.worldPin)];if(!q)return;
  const [x,y]=pctWorld(wpos(q.geo));b.style.left=x+"%";b.style.top=y+"%";b.hidden=x<1||x>99||y<1||y>99;
 });
}
function worldZoom(factor,fx=.5,fy=.5){
 const W=worldContext;if(!W)return;
 const b=W.base,[x,y,w,h]=W.frame,a=min(w*factor,b[2]/3.6,b[2]*1.25),n=h*a/w;
 W.frame=[min(x+(w-a)*fx,-16,1050-a),min(y+(h-n)*fy,1,1000-n),a,n];repaintWorld();
}
document.addEventListener("wheel",ev=>{
 if(!ev.target.closest?.("#world-stage"))return;ev.preventDefault();const rr=document.getElementById("world-stage").getBoundingClientRect();
 worldZoom(Math.exp(Math.max(-125,Math.min(125,ev.deltaY))*.0027),(ev.clientX-rr.left)/rr.width,(ev.clientY-rr.top)/rr.height);
},{passive:false});
document.addEventListener("pointerdown",ev=>{
 const box=ev.target.closest?.("#world-stage");if(!box||ev.button!==0||ev.target.closest("button,a")||!worldContext)return;
 const r=box.getBoundingClientRect();worldContext.drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,base:[...worldContext.frame],w:r.width,h:r.height};box.setPointerCapture(ev.pointerId);
});
document.addEventListener("pointermove",ev=>{
 const q=worldContext?.drag;if(!q||q.id!==ev.pointerId)return;
 const [x,y,w,h]=q.base;
 worldContext.frame=[min(x-(ev.clientX-q.x)*w/q.w,-20,1040-w),min(y-(ev.clientY-q.y)*h/q.h,0,990-h),w,h];repaintWorld();
});
for(const n of ["pointerup","pointercancel"])document.addEventListener(n,ev=>{if(worldContext?.drag?.id===ev.pointerId)worldContext.drag=null;});
document.addEventListener("keydown",ev=>{
 if(ev.target?.id!=="world-stage"||!worldContext)return;const k=ev.key,[x,y,w,h]=worldContext.frame;
 if(k==="+"||k==="="||k==="-"){ev.preventDefault();worldZoom(k==="-"?1.2:.82);return;}
 if(k==="Home"){ev.preventDefault();worldContext.frame=[...worldContext.base];repaintWorld();return;}
 const off={ArrowLeft:[-w*.08,0],ArrowRight:[w*.08,0],ArrowUp:[0,-h*.08],ArrowDown:[0,h*.08]}[k];if(!off)return;ev.preventDefault();worldContext.frame=[min(x+off[0],-20,1040-w),min(y+off[1],0,990-h),w,h];repaintWorld();
});
function worldMarkup(scope,list,selected,act,settings={}){
 const local=scope==="sector", base=local?localBounds(list):scope==="france"?A.hex:A.whole, key=settings.key??scope;
 selectWorld(key,base,list);
 const layer=settings.ign&&IGN_BOUNDS[settings.ign], rivals=settings.rivals??[], locks=settings.locks??[];
 const ign=layer?(()=>{const [west,south,east,north]=layer,[x,y]=wpos([west,north]),[right,bottom]=wpos([east,south]);return `<image class=ign-image href="/assets/ign/${settings.ign}.webp" x="${x}" y="${y}" width="${right-x}" height="${bottom-y}" preserveAspectRatio="none"/>`;})():"";
 const markers=rivals.map(r=>{const [x,y]=wpos(r.geo);return `<circle class=ai-marker cx="${x+.75+r.i*.35}" cy="${y-.9-r.i*.58}" r="${local?.38:1.35}" vector-effect="non-scaling-stroke"><title>${e(r.name)} · ${e(r.kind)}</title></circle>`;}).join("");
 const b=worldContext.frame, detail=scope!=="europe";
 const lines=local?[[2,0],[1,0],[0,3]].map(([i,j])=>{const a=wpos(list[i].geo),z=wpos(list[j].geo);const lock=locks.find(l=>l.z===(i||j));return `<path d="M${a.join(" ")}L${z.join(" ")}" class="${lock?"storage-busy":list[i].linked&&list[j].linked?"route-live flow":"route-plan"}" vector-effect="non-scaling-stroke">${lock?`<title>Stockage : ${unit(lock.mw,"MW",2)} réservés</title>`:""}</path>`;}).join(""):"";
 const pins=list.map((h,i)=>{const [x,y]=pctWorld(wpos(h.geo));const chosen=local?h.z===selected:h.id===selected;return `<button type="button" class="hq-pin ${chosen?"chosen":""}" data-world-pin="${i}" data-a="${act}" ${local?`data-z="${h.z}"`:`data-k="${h.id}"`} aria-pressed="${chosen}" aria-label="${e(h.name)}" style="left:${x}%;top:${y}%" ${x<1||x>99||y<1||y>99?"hidden":""}>${e(h.name)}${local&&h.linked?" · "+unit(h.output,"MW"):""}</button>`;}).join("");
 const captions=layer?"© IGN · Plan IGN v2 · Repères fictifs":local?"Emplacements de jeu · contours IGN / Natural Earth":detail?"France · limites IGN / Etalab":"Europe · contours Natural Earth";
 return `<div class="world-stage ${local?"local-world":""} ${ign?"ign-mode":""}" id="world-stage" tabindex="0" aria-label="Carte interactive : molette ou plus et moins pour zoomer, flèches pour déplacer"><svg id="world-svg" viewBox="${b.join(" ")}" preserveAspectRatio="none" aria-hidden="true"><path class=world-grid d="M0 250h1150M0 350h1150M0 450h1150M0 550h1150M0 650h1150M100 0v1000M200 0v1000M300 0v1000M400 0v1000M500 0v1000M600 0v1000M700 0v1000M800 0v1000M900 0v1000"/><g class=world-land>${A.world.map(x=>`<path d="${x}"/>`).join("")}</g>${detail?`<g class=world-admin>${A.france.map(x=>`<path d="${x}"/>`).join("")}</g>`:""}${ign}${!local&&!ign?countryText.map(([a,p])=>{const [x,y]=wpos(p);return `<text x="${x}" y="${y}" fill="#a7c1c5" font-size="${detail?6:9}" font-family="monospace" letter-spacing="1" text-anchor="middle">${a}</text>`;}).join(""):""}<g class=atlas-links>${lines}</g><g class=ai-markers>${markers}</g></svg>
 <div class="atlas-controls"><span></span><div class=atlas-zoom>${button("world-zoom","+","data-k=in aria-label='Zoom avant'")}${button("world-zoom","−","data-k=out aria-label='Zoom arrière'")}${button("world-reset","Vue entière","")}</div></div>${pins}<span class=world-caption>${captions}</span></div>`;
}
function campaignView(x){return opening(x);}
function euroComparePanel(all,base,selection,scope=mapscope){
 if(!base)return "";
 const reference={...base,mark:all.some(x=>x.key===base.key)?"Référence de ton groupe":"Référence hors périmètre"};
 const selected=selection&&selection.key!==base.key?{...selection,mark:"Site affiché"}:null;
 const chosen=[reference,...(selected?[selected]:[])];
 const offScope=euroCompare.filter(k=>!all.some(x=>x.key===k)).length;
 for(const k of euroCompare){
  const item=all.find(x=>x.key===k);if(item&&!chosen.some(q=>q.key===item.key)&&chosen.length<4)chosen.push({...item,mark:"Épinglé"});
 }
 if(chosen.length===1&&!selected&&!offScope)return card("Comparatif d’implantation",
  "<p>Choisis un autre "+(scope==="local"?"secteur":"pôle")+" pour le comparer à la référence. Aucun autre site n’est sélectionné.</p>","ATLAS · COMPARER");
 const labels=[...new Set(chosen.flatMap(c=>c.rows.map(([l])=>l)))];
 const cell=(c,l)=>e(c.rows.find(([k])=>k===l)?.[1]??"—");
 return card("Comparatif d’implantation",`<p class=meta>Le site affiché entre dans le tableau sans être épinglé. Les épingles sont conservées quand tu changes de vue.</p>${offScope?`<p class=meta>${offScope} site${offScope>1?"s":""} épinglé${offScope>1?"s":""} hors périmètre, non affiché${offScope>1?"s":""} dans ce tableau.</p>`:""}<div class=atlas-comparison-scroll tabindex="0" role="region" aria-label="Tableau de comparaison défilant"><table class=atlas-comparison><thead><tr><th scope=col>Indicateur</th>${chosen.map(c=>`<th scope=col><small>${e(c.mark)}</small>${e(c.name)}</th>`).join("")}</tr></thead><tbody>${labels.map(l=>`<tr><th scope=row>${e(l)}</th>${chosen.map(c=>`<td>${cell(c,l)}</td>`).join("")}</tr>`).join("")}</tbody><tfoot><tr><td></td>${chosen.map(c=>`<td>${c.mark==="Épinglé"?button("eu-compare","Retirer",`data-k="${c.key}"`,"ghost"):""}</td>`).join("")}</tr></tfoot></table></div>`,"ATLAS · COMPARER");
}
function euroHubDetail(h){
 const cl=h.climate??{};
 return {key:"hub-"+h.id,group:h.country,name:h.name,rows:[["Vent 2025",unit(cl.wind,"m/s",1)],["Soleil 2025",unit(cl.sun,"kWh/m²/j",1)],["Terrain du siège",h.terrain],["Demande",unit(h.localDemand,"MW",0)],["Prix de référence",unit(h.referencePrice,"€/MWh",1)]],};
}
function euroZoneDetail(z){
 return {key:"sector-"+z.z,group:"Secteur",name:z.name,rows:[["Demande",unit(z.localDemand,"MW",0)],["Vent actuel",unit(z.weather?.wind,"m/s",1)],["Lumière au sol",unit(z.weather?.ghi,"W/m²",0)],["Accès",z.terrain??"—"],["Surcoût éolien",z.windLogistics==null?"—":money(z.windLogistics)]]};
}
const atlasStudyLabels={wind:"Éolien terrestre",solar:"Solaire",hydro:"Hydraulique",gas:"Turbine gaz",oil:"Centrale fioul",battery:"Stockage"};
const atlasStudyHints={
 wind:"Vent utile au moyeu et coupures en cas de rafales. Un vent fort ne garantit pas la production.",
 solar:"Ensoleillement et heure de la journée. Compare les moyennes avant d’investir, pas un seul instant.",
 hydro:"L’indice de débit du rejeu varie avec la pluie. Il ne mesure pas le débit réel de la rivière.",
 gas:"La turbine consomme du gaz acheté et des quotas. Cette carte n’indique pas de gisement.",
 oil:"La centrale consomme du fioul acheté et des quotas. Cette carte n’indique pas de gisement.",
 battery:"Le stockage fait circuler des flux sur le réseau. Une liaison peut être réservée pendant une décharge."
};
function atlasStudy(q,home){
 if(!q.study)return "";
 const k=euStudyKind,v=q.study[k]??q.study.wind;
 const w=q.weather??{};
 const weather=k==="wind"?row("Vent et rafales (jeu)",unit(w.wind,"m/s",1)+" / "+unit(w.gust,"m/s",1)):
 k==="solar"?row("Irradiance (jeu)",unit(w.ghi,"W/m²",0)):k==="hydro"?row("Pluie (jeu)",unit(w.rain,"mm/h",1))+row("Indice de débit (jeu)",unit(Number.isFinite(w.flow)?w.flow*100:null,"%",0)):"";
 return card("Étude d’implantation",`<div class="group atlas-study-menu">${Object.entries(atlasStudyLabels).map(([key,n])=>button("eu-study",n,`data-k="${key}" aria-pressed="${key===k}"`,key===k?"primary":"ghost")).join("")}</div>`
  +row("Coordonnées du secteur",euCoordLabel(q.geo))+row("Distance à vol d’oiseau",unit(euKm(home.geo,q.geo),"km",1))+row("Accès chantier estimé",unit(v.km,"km",1))+row("Transport inclus",money(v.transport))+row("Budget du chantier",money(v.cost))+row("Raccordement du secteur",q.linked?"Déjà raccordé":money(q.cost))+weather
  +`<p class=meta>${atlasStudyHints[k]}</p><p class=meta>Les mesures réelles ont leur propre horloge. Les concessions disponibles sont indiquées par les repères. Les projets maritimes simulés s’ouvrent dans Concessions maritimes. Les gisements du scénario se gèrent dans Conduite → Amont.</p>`,"Réseau, ressources et coûts");
}
function atlasAssets(g,u,q){
 const list=(u.mapAssets??[]).filter(a=>a.k!=="chia"&&a.z===q.z).sort((a,b)=>Number(b.id===euAssetId)-Number(a.id===euAssetId));
 return list.length?card("Ouvrages du secteur",`<div class=atlas-asset-list>${list.map(a=>{
  const catalog=typeof voltModels!=="undefined"&&Object.hasOwn(voltModels.catalog,a.k);
  const art=catalog?`<img alt="" loading="lazy" decoding="async" width="72" height="52" src="/assets/installations/${a.k}.webp?v=${VOLT_CLIENT_VERSION}">`:`<i class="state-${a.ready}" aria-hidden=true>${assetMapSymbol[a.k]??"■"}</i>`;
  return `<button type="button" class="atlas-asset-row vd-atlas-thumb ${a.id===euAssetId?"selected":""}" data-a="eu-asset" data-id="${a.id}" data-z="${q.z}" data-scroll-map="1" aria-pressed="${a.id===euAssetId}">${art}<span><b>${e(a.title)}</b><small>${e(assetMapState[a.ready]??"État non renseigné")}${a.ready==="on"&&Number.isFinite(a.out)?" · "+e(unit(a.out,"MW",1)):""}</small></span><span class=vd-atlas-thumb-arrow aria-hidden=true>›</span></button>`;
 }).join("")}</div><p class=meta>Les raccordements rejoignent le réseau du secteur. Les lignes vertes indiquent la disponibilité de la liaison, pas une vente entre deux ouvrages.</p>`+button("dossier-plant","Gérer les installations",`data-z="${q.z}"`),"Parc raccordé et travaux"):"";
}
function atlasRivalPanel(g,rivals){
 const selected=rivals.find(r=>atlasRivalKey(r)===euroRivalKey);
 const detail=selected?`<div class=eu-rival-detail><span class=chip>${e(atlasRivalType[atlasRivalKind(selected)].name)}</span><h3>${e(selected.name)}</h3><p>${e(selected.kind??atlasRivalType[atlasRivalKind(selected)].name)} · ${e(selected.place)}</p>
 ${atlasRivalKind(selected)==="base"&&Number.isFinite(selected.capacity)?row("Puissance nominale du groupe",unit(selected.capacity,"MW",0)):""}
 ${Number.isFinite(selected.at)&&selected.at>g.t?row(atlasRivalKind(selected)==="project"?"Échéance annoncée":"Concession jusqu’à",remain(selected.at,g.t)):""}
 <small>Position indicative à l’échelle du secteur. Les données d’exploitation internes ne sont pas publiques.</small></div>`:"";
 const groups=Array.from(Map.groupBy(rivals,r=>r.i).values()).map(group=>`<div class=eu-rival-org><h3>${e(group[0].name)}</h3>${group.map(r=>`<button type=button class="eu-rival-list" data-a="eu-rival" ${atlasRivalData(r)} aria-pressed="${atlasRivalKey(r)===euroRivalKey}"><i class="eu-owner-${atlasRivalKind(r)}" aria-hidden=true>${atlasRivalType[atlasRivalKind(r)].glyph}</i><span><b>${e(atlasRivalType[atlasRivalKind(r)].name)}</b><small>${e(r.place)}</small></span><span aria-hidden=true>↗</span></button>`).join("")}</div>`).join("");
 return card("Implantations des rivaux",detail+(groups||"<p>Aucune présence rivale recensée sur cette carte.</p>")+button("view","Comparer les entreprises",'data-v="arena"',"ghost"),"Veille concurrentielle");
}
function atlasOwnedPanel(u){
 const entries=u.zones.map(z=>{
  const assets=(u.mapAssets??[]).filter(a=>a.k!=="chia"&&a.z===z.z);
  const lots=(u.mineSites??[]).filter(l=>l.z===z.z);
  if(!assets.length&&!lots.length)return "";
  const status=assets.filter(a=>a.ready==="on").length;
  return `<div class=eu-own-sector><h3>${e(z.name)}</h3><p>${assets.length} ouvrage${assets.length>1?"s":""} · ${status} en exploitation</p>
  ${assets.length?button("eu-asset","Détail du parc",`data-z="${z.z}" data-id="${assets[0].id}"`,"ghost"):""}
  ${lots.map(l=>button("mine-project-nav","Lot "+l.id+" · "+e(l.asset),`data-id="${l.id}"`,"ghost")).join("")}</div>`;
 }).join("");
 return card("Actifs de ton groupe",entries||"<p>Aucun ouvrage ni lot local recensé ici.</p>","Par secteur · minage hébergé non cartographié");
}
function atlasCompetitionDesk(g,u){
 const a=u.atlasCompetition;if(!a)return "";
 const relevant=x=>mapscope==="local"?x.scope==="local":mapscope==="france"?x.country==="France":true;
 const feed=a.announcements.filter(x=>x.at<=g.t&&relevant(x)).slice(0,5), counts=a.counts?.[mapscope]??a;
 const h=a.threat&&a.threat.at>g.t&&(mapscope!=="france"||!u.home||u.home.country==="France")?a.threat:null;
 const label={investissement:"Chantier annoncé",production:"Mise en service",concurrence:"Opération concurrente",concession:"Concession","marché public":"Marché public","conformité":"Conformité"};
 const events=feed.map(x=>`<li><div class=intel-event-time>${e(caseMoment(x.at))}<small>${e(label[x.kind]??"Annonce")}</small></div><div><strong>${e(x.name)}</strong><p>${e(x.text)}</p><div class=group>
  ${x.point?button("atlas-rival-event","Localiser · "+e(x.point.name),`data-id="${x.i}" data-z="${x.point.z}"`,"ghost"):""}
  ${button("view","Ouvrir le dossier",`data-v="arena" data-atlas-rival="${x.i}" data-scope="${e(x.scope)}" aria-label="Dossier de ${e(x.name)}"`,"ghost")}</div></div></li>`).join("");
 const urgent=h?`<div class=intel-notice><strong>${e(h.title)} · ${e(h.name)}</strong><p>${e(caseMoment(h.at))} · répondre : ${money(h.cost)} · risque sans réponse : ${money(h.risk)}.</p>${button("view","Ouvrir l’offensive",'data-v="ops"',"primary")}</div>`:"";
 return card("Activité des concurrents",urgent+`<p><strong>${counts.operators} opérateurs suivis</strong> · ${counts.projects} ${counts.projects===1?"chantier annoncé":"chantiers annoncés"} en cours</p>`+
 (events?'<ol class=intel-live-items data-atlas-activity>'+events+'</ol>':"<p>Aucun mouvement publié dans ce périmètre sur les 10 derniers jours de jeu.</p>")+
 '<p class=meta>Actions publiques de la campagne, pas de données privées ni de mouvements inventés. Les événements sans lieu établi restent dans le fil.</p>',"ATLAS · VEILLE DE CAMPAGNE");
}
const atlasSectorAuthority=q=>{
 if(q.owned&&q.linked)return {label:"Exploitable",detail:"Secteur tenu et raccordé. Les projets gardent leurs propres conditions de permis, financement et raccordement."};
 if(q.owned&&q.link)return {label:"Raccordement en cours",detail:"Le secteur est tenu. Attends la fin de la liaison avant d’exploiter."};
 if(q.owned)return {label:"À raccorder",detail:"Secteur tenu, mais pas encore disponible pour l’exploitation sur le réseau."};
 if(q.bid)return {label:"Offre en instruction",detail:"L’enchère ne donne aucun droit d’exploitation tant que la concession n’est pas attribuée."};
 return {label:"Non exploitable par ton groupe",detail:q.auction?"Concession tenue temporairement par un rival. Aucun chantier de ton groupe ne peut y être engagé.":"Le secteur reste consultable. Il faut d’abord obtenir la concession."};
};
function atlasScopeGuide(scope,g,observation=false){
 const label=scope==="local"?"Exploitation":scope==="france"?"Pôles du jeu en France":"Prospection";
 const copy=scope==="local"?"Lis l’état de tes secteurs, du parc et des liaisons. Pour exploiter, il faut un secteur raccordé et les autorisations du dossier.":
  scope==="france"?"Compare les pôles français modélisés. Un repère ou une mesure ne donne ni concession ni droit de construire.":
  "Compare les pôles européens et prépare une étude. Un clic sur le terrain n’est ni un devis à la parcelle ni une autorisation.";
 const clock=Number.isInteger(g.t)?caseMoment(g.t):"Non consignée";
 const source=observation?"Horodatage propre aux sources · consultatif":"Rejeu de campagne · aucun relevé externe affiché";
 return '<div class=atlas-scope-guide data-atlas-scope="'+scope+'"><p><strong>'+e(label)+'</strong> · '+e(copy)+'</p>'+
  '<dl><div><dt>Horloge simulée</dt><dd>'+e(clock)+'</dd></div>'+
  '<div><dt>Observatoire externe</dt><dd>'+e(source)+'</dd></div></dl></div>';
}
function atlasChiaSector(u,q){
 const farms=(u.mapAssets??[]).filter(a=>atlasIsChia(a)&&a.z===q.z);
 if(!farms.length)return "";
 return card("Fermes Chia du secteur",'<ul class=atlas-chia-list>'+farms.map(a=>{
  const load=Number.isFinite(a.loadMW)?unit(a.loadMW*1e6,"W",1):"Non renseignée";
  return '<li><strong>Ferme n° '+e(a.id)+'</strong><span>'+e(load)+' · charge soutirée au relevé</span></li>';
 }).join("")+'</ul><p class=meta>Charge électrique du farming sur ce secteur, pas une production de centrale.</p>'+
  button("workspace-target","Ouvrir les fermes Chia",'data-v="mining" data-k="chia"',"ghost"),"MINAGE · XCH");
}
function atlasSectorActions(g,q,assets,mineSites,rivals,state,pinned){
 const group=assets.filter(a=>a.z===q.z), mines=mineSites.filter(a=>a.z===q.z),authority=atlasSectorAuthority(q);
 const rivalGroups=[...new Map(rivals.filter(x=>x.z===q.z).map(x=>[x.i,x])).values()];
 const badge=(Number.isFinite(q.localDemand)?unit(q.localDemand,"MW",1)+" de demande · ":"")+group.length+" ouvrage(s) du groupe";
 const buttons=button("eu-focus","Centrer sur ce secteur",'data-scroll-map="1"',"ghost")+
  button("eu-compare",pinned?"Retirer du comparatif":"Épingler ce secteur au comparatif",`data-k="sector-${q.z}"`,"ghost")+
  (group.length?button("eu-asset","Voir les ouvrages",`data-z="${q.z}" data-id="-1" data-scroll-map="1"`,"ghost"):"")+
  (mines.length?button("eu-asset","Voir le minage local",`data-z="${q.z}" data-id="0" data-scroll-map="1"`,"ghost"):"")+
  button("view","Ouvrir les appels d’offres",'data-v="tenders"',"ghost");
 return '<section id=atlas-sector-actions class=card aria-labelledby=atlas-sector-actions-title><div class=label>OPTIONS DU SECTEUR</div><h2 id=atlas-sector-actions-title>Options du secteur · '+e(q.name)+'</h2><p><strong>'+e(q.status)+'</strong> · '+e(badge)+'</p><p class=atlas-authority><strong>'+e(authority.label)+'</strong> · '+e(authority.detail)+'</p>'+
  '<div class=atlas-sector-primary>'+state+'</div><div class=group>'+buttons+'</div>'+
  (rivalGroups.length?'<h3>Concurrents présents</h3><div class=group>'+rivalGroups.map(x=>button("view","Dossier de "+e(x.name),`data-v="arena" data-atlas-rival="${x.i}" data-scope="local"`,"ghost")).join("")+'</div>':
   '<p class=meta>Aucune implantation rivale recensée dans ce secteur.</p>')+'</section>';
}
const atlasSectorsBook={
 solar:["Parc solaire",360,3,"Vérifier l’ensoleillement, le terrain et la capacité du poste."],
 wind:["Éolien terrestre",560,5,"Mesurer le vent et vérifier les servitudes."],
 hydro:["Petite hydraulique",640,7,"Confirmer la présence d’un cours d’eau et le débit exploitable."],
 battery:["Stockage électrique",290,2,"Vérifier la puissance de charge et les débouchés."],
 heat:["Récupération de chaleur",410,4,"Trouver un client chaleur et chiffrer le réseau."],
 mining:["Minage / calcul",220,3,"Confirmer le prix de l’électricité et le refroidissement."],
 offshore:["Éolien en mer",1800,12,"Vérifier le zonage marin, la profondeur et le raccordement côtier."],
 floating:["Solaire flottant",950,9,"Trouver une zone abritée ; aucune autorisation n’est présumée."],
 marine:["Étude de raccordement côtier",180,6,"Identifier le port, le poste à terre et le trajet du câble."]
};
function atlasCountryName(code){
 if(!code||!/^[A-Z]{2}$/.test(code))return "Zone maritime";
 return new Intl.DisplayNames(["fr"],{type:"region",fallback:"none"}).of(code)??"Zone non cartographiée";
}
function atlasProspectSeed([lon,lat],country){
 const key=[country??"MER",Math.floor(lon*6),Math.floor(lat*6)].join(":");
 return Array.from(key).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
}
function atlasSectorKeys(country){return country?["solar","wind","hydro","battery","heat","mining"]:["offshore","floating","marine"];}
function atlasSectorEstimate(point,k){
 const keys=atlasSectorKeys(point.country),i=keys.indexOf(k);
 if(i<0)return null;
 const [title,base,weeks,risk]=atlasSectorsBook[k], tilt=(atlasProspectSeed(point.pt,point.country)>>>i*4)%12;
 const low=Math.round(base*(.84+tilt*.035)/10)*10;
 return {title,low,high:Math.round(low*1.35/10)*10,weeks:weeks+tilt%3,risk};
}
function atlasSectorStudyCards(point,all=false){
 const keys=atlasSectorKeys(point.country),seed=atlasProspectSeed(point.pt,point.country);
 const order=all||!point.country?keys:Array.from({length:3},(_,i)=>keys[(seed%keys.length+i)%keys.length]);
 return order.map(k=>{
  const f=atlasSectorEstimate(point,k);
  return all?'<article class=tile><strong>'+e(f.title)+'</strong><p>'+money(f.low)+' à '+money(f.high)+' · indicatif</p>'+
   button("atlas-implant-select","Étudier : "+f.title,`data-k="${k}"`,"primary")+'</article>':
   '<details class=tile data-menu-key="prospect-'+k+'"><summary><strong>'+e(f.title)+'</strong></summary><p>Budget indicatif : '+money(f.low)+' à '+money(f.high)+' · Étude : '+f.weeks+' semaines de jeu.</p><p>'+e(f.risk)+'</p></details>';
 }).join("");
}
const atlasStudyBuyers={
 solar:"Fournisseur d’électricité sous contrat de long terme, site industriel en autoconsommation.",
 wind:"Fournisseur régional ou industriel via un contrat de long terme.",
 hydro:"Fournisseur régional ou industriel cherchant une production plus régulière.",
 battery:"Agrégateur de flexibilité, gestionnaire de réseau, clients ayant des pointes de consommation.",
 heat:"Industriel voisin ou réseau de chaleur. Sans acheteur proche, le projet perd son principal débouché.",
 mining:"Pool de minage ou client de calcul. Compare séparément revenus crypto et contrats de calcul.",
 offshore:"Fournisseur ou groupement industriel. L’accès au réseau côtier conditionne le projet.",
 floating:"Industrie ou fournisseur à proximité d’un bassin abrité.",
 marine:"Développeurs offshore et exploitants portuaires à la recherche d’une liaison."
};
function atlasStudyPoint(h,point){
 return point??(h?.geo?{pt:h.geo,country:euroCountryCodes[h.country]??"XX"}:null);
}
const atlasStudyStorage="volt-atlas-prospects-v1";
function atlasSavedProspects(){
 try{const a=JSON.parse(localStorage.getItem(atlasStudyStorage)??"[]");return Array.isArray(a)?a.filter(x=>x?.point?.pt?.length===2&&x.point.pt.every(Number.isFinite)&&atlasSectorKeys(x.point.country).includes(x.k)).slice(0,20):[];}catch{return [];}
}
function atlasStudyKey(point,k){return point.pt.map(x=>x.toFixed(3)).join(":")+":"+k;}
function atlasSaveProspect(ctx,k){
 const point=atlasStudyPoint(ctx.h,ctx.point);if(!point||!atlasSectorEstimate(point,k))return false;
 const entry={point:{pt:point.pt,country:point.country},hub:ctx.h?.id??null,k};
 try{const all=atlasSavedProspects().filter(x=>atlasStudyKey(x.point,x.k)!==atlasStudyKey(point,k));localStorage.setItem(atlasStudyStorage,JSON.stringify([entry,...all].slice(0,20)));return true;}catch{return false;}
}
function atlasProspectNotebook(hubs,prospects=[]){
 return '<p class=label>ATLAS / CARNET DE PROSPECTION</p><h2>Mes études</h2><p>Les fiches de comparaison restent sur cet appareil. Les négociations et études commandées sont enregistrées dans la campagne.</p>'+
  (prospects.length?'<h3>Négociations de la campagne</h3>'+prospects.map(q=>'<p>'+e(q.name)+' · '+e(euCoordLabel([q.lon,q.lat]))+' '+button("atlas-prospect-resume","Reprendre la négociation",`data-k="${e(q.key)}"`,"primary")+'</p>').join(""):"")+
  (atlasSavedProspects().map((x,i)=>'<p>'+e(hubs.find(h=>h.id===x.hub)?.name??atlasCountryName(x.point.country))+' · '+e(euCoordLabel(x.point.pt))+'<br>'+
    button("atlas-implant-resume","Reprendre : "+atlasSectorsBook[x.k][0],`data-id="${i}"`,"primary")+'</p>').join("")||'<p>Aucune étude enregistrée.</p>')+button("close","Fermer","","ghost");
}
const atlasFinanceStorage="volt-atlas-finance-study-v1";
let atlasFinanceMemory=null,atlasFinanceReturn=null,atlasFinanceJump=false;
function atlasFinanceStudy(ctx,k,hq=null){
 const point=atlasStudyPoint(ctx?.h,ctx?.point);
 if(!point||!Array.isArray(point.pt)||point.pt.length!==2||!point.pt.every(Number.isFinite)||
    point.pt[0]<-180||point.pt[0]>180||point.pt[1]<-90||point.pt[1]>90||
    (point.country!=null&&!/^[A-Z]{2}$/.test(point.country))||!atlasSectorEstimate(point,k))return null;
 const hub=/^[a-z0-9-]{1,32}$/.test(ctx?.h?.id??"")?ctx.h.id:null;
 const country=point.country??null,pt=point.pt.slice();
 const id=[country??"MER",hub??"point",k,...pt.map(x=>x.toFixed(7))].join(":");
 return {id,hq,hub,k,point:{pt,country},label:String(ctx?.h?.name??atlasCountryName(country)).slice(0,100)};
}
function atlasFinanceRemember(study){
 atlasFinanceMemory=study;
 try{if(study)sessionStorage.setItem(atlasFinanceStorage,JSON.stringify(study));else sessionStorage.removeItem(atlasFinanceStorage);}catch{}
}
function atlasFinanceRead(hq){
 let raw=atlasFinanceMemory;
 try{raw=JSON.parse(sessionStorage.getItem(atlasFinanceStorage)??"null")??raw;}catch{}
 if(!raw||raw.hq!==hq)return null;
 const val=atlasFinanceStudy({h:raw.hub?{id:raw.hub,name:raw.label}:null,point:raw.point},raw.k,hq);
 return val?.id===raw.id?val:null;
}
function atlasFinanceSync(x){
 if(x?.view!==tab)return;
 if(tab!=="market"||vdBankTab!=="credit"){
  if(atlasFinanceRead(x.game.hq))atlasFinanceRemember(null);
  atlasFinanceJump=false;
 }
 if(tab==="market"&&vdBankTab==="credit"&&atlasFinanceJump){
  const n=$("atlas-finance-study");if(n){atlasFinanceJump=false;n.scrollIntoView({block:"start"});n.focus({preventScroll:true});}
 }
 if(tab==="map"&&atlasFinanceReturn){
  const q=atlasFinanceReturn;atlasFinanceReturn=null;
  const h=x.ui.hubs?.find(h=>h.id===q.hub)??null;
  atlasImplantContext={h,point:q.point,home:h?.id===x.game.hq};
  modal(atlasMarketStudyDialog(atlasImplantContext,q.k,x.ui.atlasInvest,x.game.cash));
 }
}
function atlasMarketStudyDialog(ctx,k,market,cash,saved=null){
 const point=atlasStudyPoint(ctx.h,ctx.point), f=point&&atlasSectorEstimate(point,k);
 if(!f)return "";
 const region=ctx.h?.country??atlasCountryName(point.country), all=market?.rivals??[];
 const matches=r=>k===r.gen||(k==="offshore"&&r.gen==="wind"&&/maritime/i.test(r.mix??""))||
  (k==="floating"&&r.gen==="solar")||(k==="battery"&&/stockage|flexibilité/i.test(r.mix??""));
 const inside=all.filter(r=>point.country&&r.country===region), direct=inside.filter(matches);
 const comps=all.filter(r=>matches(r)&&!inside.includes(r)).slice(0,3);
 const rowRival=(r,label)=>'<li><strong>'+e(r.name)+'</strong> · '+e(r.country)+' · '+e(label)+
  (r.mix?' · '+e(r.mix):"")+(Number.isFinite(r.worth)?'<p>Capitalisation : '+money(r.worth)+'</p>':"")+
  (Number.isFinite(r.report?.revenue)?'<p>CA mensuel du groupe : '+money(r.report.revenue)+' ('+(r.report.baseline?"simulation de départ, pas un résultat publié":"dernier rapport publié") +').</p>':"")+
  button("atlas-stock","Voir le titre de "+r.name,`data-id="${r.i}"`,"ghost")+
  (r.european?button("euro-deal-open",r.european.progress.ready?"Négocier un rachat":"Voir les prérequis de rachat",`data-id="${r.i}"`,"ghost"):"")+'</li>';
 const available=Number.isFinite(cash)?Math.max(0,cash):0, gap=Math.max(0,Math.ceil(f.low-available));
 const paid=atlasSavedProspects().some(x=>atlasStudyKey(x.point,x.k)===atlasStudyKey(point,k));
 return '<p class=label>ATLAS / ÉTUDE DE MARCHÉ</p><h2>Étude de marché · '+e(f.title)+'</h2><p>'+e(ctx.h?.name??region)+' · '+e(euCoordLabel(point.pt))+'</p>'+
  '<h3>Débouchés possibles</h3><p>'+e(atlasStudyBuyers[k])+' Aucun client confirmé à ce point.</p>'+
  '<h3>Concurrence recensée '+(point.country?'en '+e(region):'en mer')+'</h3>'+
  (direct.length?'<ul>'+direct.map(r=>rowRival(r,"Direct dans le pays")).join("")+'</ul>':'<p>Aucun acteur identifié pour cette filière dans le registre du jeu. Ce n’est pas une preuve d’absence de concurrence.</p>')+
  (inside.length>direct.length?'<h4>Autres filières dans le pays</h4><ul>'+inside.filter(r=>!direct.includes(r)).slice(0,2).map(r=>rowRival(r,"Autre filière")).join("")+'</ul>':"")+
  (comps.length?'<h3>Comparables étrangers</h3><ul>'+comps.map(r=>rowRival(r,"Comparable, hors zone")).join("")+'</ul>':"")+
  atlasInfraOutline(k)+
  '<h3>Budget et financement</h3><p>Budget estimatif : '+money(f.low)+' à '+money(f.high)+' · '+f.weeks+' semaines de jeu pour l’étude. '+e(f.risk)+'</p>'+
  '<p>Caisse disponible : '+money(available)+'. '+(gap?'Il manque au moins '+money(gap)+' sur fonds propres.':'La caisse couvre le bas de la fourchette avant réserves.')+'</p>'+
  (market?.financing?.reason?'<p>'+e(market.financing.reason)+'</p>':"")+
  '<p class=meta>Pré-étude gratuite. Ni contrat, ni terrain, ni permis ne sont réservés.</p>'+
  (saved===false?'<p role=status>Impossible d’enregistrer sur cet appareil.</p>':paid?'<p role=status>Dossier enregistré sur cet appareil.</p>':button("atlas-implant-save","Enregistrer le dossier",`data-k="${k}"`,"primary"))+
  (prospectIdentity({k,country:point.country,lon:point.pt[0],lat:point.pt[1]})?button("atlas-prospect-heat","Négocier avec le réseau de chaleur","","primary"):"")+
  button("atlas-implant-next","Ouvrir les financements",`data-k="finance" data-sector="${e(k)}" data-study="${e(atlasFinanceStudy(ctx,k)?.id??"")}"`,"ghost")+
  (ctx.home?button("atlas-implant-next","Choisir un secteur local",'data-k="local"',"ghost"):
   ctx.h&&k==="mining"?button("atlas-implant-next","Ouvrir le dossier minage",`data-k="mining" data-region="${e(ctx.h.id)}"`,"ghost"):"")+
  button("atlas-implant-back","Changer de filière","","ghost")+button("close","Fermer","","ghost");
}
const atlasInfraBook={
 solar:["Surface et supports","Onduleurs et transformateur","Poste, câble et injection électrique"],
 wind:["Accès et fondations","Turbines et collecte moyenne tension","Poste, protections et essais réseau"],
 hydro:["Prise d’eau et génie civil","Turbine, alternateur et évacuation de crue","Raccordement électrique et essais débit"],
 battery:["Terrain et protection incendie","Modules, conversion et supervision","Poste électrique, essais charge et décharge"],
 heat:["Captage, échangeur et pompe à chaleur","Conduites aller et retour","Sous-station, compteur et réception avec le réseau"],
 mining:["Bâtiment et refroidissement","Tableaux électriques et distribution interne","Liaison électrique et essai en charge"],
 offshore:["Fondations et installation en mer","Câbles collecteurs et poste en mer","Câble d’export, atterrage et poste terrestre"],
 floating:["Ancrages et accès au plan d’eau","Flotteurs, panneaux et onduleurs","Câbles, arrivée à terre et poste"],
 marine:["Tracé et autorisations d’atterrage","Câble, protection et poste côtier","Raccordement terrestre et réception"]
};
function atlasInfraOutline(k){
 const parts=atlasInfraBook[k];
 return parts?'<h3>Infrastructures à prévoir</h3><ol>'+parts.map(t=>'<li>'+e(t)+'</li>').join("")+'</ol>':"";
}
function atlasHeatWorkCard(q,cash,review=false){
 const w=q.infrastructure;if(!w)return "";
 if(review&&w.next){
  const n=w.next;
  return '<h3>Confirmer : '+e(n.title)+'</h3><p>'+e(n.detail)+'</p><p>'+(n.cost?money(n.cost)+' débités à la confirmation.':'Aucun débit à cette étape.')+
   (n.days?' Délai : '+n.days+' jours de jeu.':'')+'</p><p>Ne valide que ce lot. Aucun emprunt ni commande des lots suivants.</p>'+
   (n.cost>cash?'<p class=warn>Caisse insuffisante.</p>':button("atlas-heat-confirm",n.cost?"Confirmer et payer · "+money(n.cost):"Confirmer : "+n.title,`data-step="${n.id}" data-cost="${n.cost}" data-turn="${q.turn}"`,"primary"))+
   button("atlas-heat-work-open","Retour au chantier","","ghost");
 }
 const p=w.journal.at(-1), a=w.account,l=a?.last;
 return '<h3>Chantier et interconnexion au réseau de chaleur</h3>'+voltModelAction('heat','Voir le réseau thermique en 3D',q.operator?.name??'')+'<p>Liaison aller-retour · '+unit(q.distance,"km",1)+' · pertes de transport estimées '+unit(w.loss*100,"%",1)+' · rendement pompe à chaleur estimé '+unit(w.cop,"COP",1)+'. Aucun ajout de MW au siège.</p>'+
  '<p>Budget de travaux : '+money(w.total)+' · engagé '+money(w.paid)+' · reste '+money(w.remaining)+' (honoraires d’étude déjà payés, hors total).</p>'+
  '<ol>'+w.steps.map(s=>{
   const o=w.journal.find(n=>n.id===s.id),state=o?(w.due===o.due&&p?.id===o.id?"En cours jusqu’au "+caseMoment(o.due):"Terminé"):w.next?.id===s.id?"Prochaine étape":"À venir";
   return '<li><strong>'+e(s.title)+'</strong> · '+e(state)+(s.cost?' · '+money(s.cost):'')+'<p>'+e(s.detail)+'</p></li>';
  }).join("")+'</ol>'+
  (w.next?button("atlas-heat-work-review","Examiner : "+w.next.title,"","primary"):
   w.phase==="online"?'<p><strong>En exploitation.</strong> '+(l?'Dernier relevé : '+unit(l.mwh,"MWh thermiques livrés",1)+' · '+unit(l.electric,"MWh électriques consommés",1)+' · '+money(l.gross)+' encaissés et '+money(l.cost)+' de coûts.':'Le premier règlement arrive après 30 jours d’exploitation dans le jeu.')+'</p>':
   '<p>Le lot en cours doit être réceptionné avant la suite. Rien ne sera commandé automatiquement.</p>');
}
function atlasHeatDialog(q,cash,finance,review=false){
 const offer=x=>unit(x.price,"€/MWh thermique",0)+" · "+unit(x.volume,"MWh/an indicatifs",0)+" · "+unit(x.share,"% des travaux de liaison à ta charge",0);
 const nav=button("atlas-prospect-back","Retour à l’étude","","ghost")+button("close","Fermer","","ghost");
 const head='<p class=label>ATLAS / NÉGOCIATION CHALEUR · SUÈDE</p><h2>'+e(q.name)+'</h2><p>Exploitant fictif · '+e(euCoordLabel([q.lon,q.lat]))+
  ' · Discussion commerciale, pas un permis ni une autorisation de raccordement.</p>';
 const basis='<p class=meta>Repère réel : le § 37 de la loi suédoise encadre la négociation d’accès ; le § 37a prévoit une voie réglementée sous conditions, non jouée ici. Les montants, températures et durées ci-dessus sont ceux du jeu. <a href="https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/fjarrvarmelag-2008263_sfs-2008-263/" target="_blank" rel="noopener">Loi suédoise</a> · <a href="https://www.stockholmexergi.se/en/heat-recovery/frequently-asked-questions-about-open-district-heating/" target="_blank" rel="noopener">Pratique d’un exploitant</a></p>';
 const basics='<h3>Ce que le réseau examine</h3><p>Profil de chaleur selon la saison, puissance livrable, température au point de livraison, distance et partage des travaux. Sans mesure du gisement, aucun volume n’est garanti.</p>'+
  '<p>Hypothèses du réseau : '+unit(q.temperature,"°C au point de livraison",0)+' · liaison estimée '+unit(q.distance,"km",1)+' · '+money(q.pipe)+' de liaison avant répartition.</p>';
 const decision=q.why?'<h3>'+({refused:"Offre refusée",counter:"Contre-offre",accepted:"Accord de principe",intent:"Lettre d’intention non contraignante",studying:"Étude en cours",report:"Rapport de faisabilité",expired:"Offre expirée"}[q.stage]??"Réponse")+'</h3><p>'+e(q.why)+'</p>':'';
 const terms=Number.isFinite(q.price)?'<p><strong>'+offer(q)+'</strong></p>':'';
 if(review==="work"&&q.infrastructure?.next)return head+atlasHeatWorkCard(q,cash,true);
 if(review===true&&q.stage==="intent")return head+'<h3>Confirmer l’étude de faisabilité</h3><p>'+money(q.fee)+' sur fonds propres · '+q.days+' jours de jeu. Seuls les honoraires d’étude sont débités.</p>'+
  (cash>=q.fee?button("atlas-prospect-act","Payer l’étude · "+money(q.fee),'data-k="study"',"danger"):'<p class=warn>Fonds propres insuffisants.</p>')+button("atlas-prospect-heat","Annuler","","ghost");
 if(q.stage==="intent")return head+decision+terms+'<p>Valable jusqu’au '+e(caseMoment(q.expires))+'. À vérifier avant une décision d’investissement : mesures de la source, acceptation technique du réseau et financement.</p>'+
  '<p>Étude sur devis : '+money(q.fee)+' · '+q.days+' jours de jeu. Caisse : '+money(cash)+'.</p>'+
  (finance?.reason?'<p>'+e(finance.reason)+'</p>':"")+button("atlas-prospect-review","Examiner le devis d’étude","","primary")+basis+nav;
 if(q.stage==="studying")return head+decision+terms+'<p>Honoraires payés : '+money(q.costPaid)+'. Rapport disponible '+e(caseMoment(q.due))+'. Réouvre ce dossier depuis Mes études. Aucun chantier n’est déclenché.</p>'+basis+nav;
 if(q.stage==="report"){
  const equipment=Math.round(250+q.power*78+Math.max(0,q.temperature-48)*3), link=Math.round(q.pipe*q.share/100),
  invest=(q.infrastructure?.total??equipment+link)+q.costPaid, opex=Math.round(22+q.volume*.012), gross=Math.round(q.volume*q.price/1000), stress=Math.round(q.volume*.65*q.price/1000), margin=gross-opex, slow=stress-opex;
  return head+'<h3>Rapport de faisabilité du projet</h3>'+terms+
   '<p>Investissement estimé, étude comprise : '+money(invest)+'.</p>'+
   '<p>À volume indicatif : recettes '+money(gross)+'/an, exploitation '+money(opex)+'/an, marge '+money(margin)+'/an avant dette et impôts'+(margin>0?' ; retour simple '+unit(invest/margin,"ans",1):'')+'.<br>Avec 35 % de volume en moins : marge '+money(slow)+'/an, à coûts constants.</p>'+
   '<p>Le scénario financier est indicatif. L’exploitant doit instruire le raccordement et réceptionner l’installation avant toute vente.</p>'+atlasHeatWorkCard(q,cash)+
   (finance?.reason?'<p>'+e(finance.reason)+'</p>':"")+button("atlas-implant-next","Ouvrir les financements",'data-k="finance"',"ghost")+basis+nav;
 }
 const options=q.options.filter(x=>q.stage==="expired"||!q.history.some(y=>y.offer===x.id));
 return head+basics+decision+terms+(["counter","accepted"].includes(q.stage)?'<p>Conditions proposées jusqu’au '+e(caseMoment(q.expires))+'. Lettre d’intention gratuite, sans obligation d’achat.</p>'+
  button("atlas-prospect-act","Retenir les conditions et enregistrer la lettre",'data-k="intent"',"primary"):"")+
  (options.length?'<h3>Que proposes-tu ?</h3><div class=tiles>'+options.map(x=>'<article class=tile><strong>'+e(x.label)+'</strong><p>'+offer(x)+'</p>'+
  button("atlas-prospect-act","Proposer : "+x.label,`data-k="talk" data-choice="${x.id}"`,"ghost")+'</article>').join("")+'</div>':
  '<p>Toutes tes options ont reçu une réponse pour cette période.</p>')+basis+nav;
}
function atlasRivalDealTile(r,g){
 return '<p><strong>'+e(r.name)+'</strong>'+(r.country?' · '+e(r.country):'')+' · bloc de 5 % : '+money(r.block)+'</p>'+
  (r.european?button("euro-deal-open",r.european.progress.ready?"Négocier une prise de contrôle":"Voir les prérequis du rachat",`data-id="${r.i}"`,"primary"):r.reason?'<p>'+e(r.reason)+'</p>':r.floor+350>g.cash?'<p>OPA : au moins '+money(r.floor+350)+' avec frais, au-dessus de la caisse.</p>':
   button("atlas-opa-review","Préparer une OPA",`data-id="${r.i}"`,"ghost"))+
  button("atlas-stock","Voir le titre",`data-id="${r.i}" aria-label="Voir le titre de ${e(r.name)}"`,"ghost");
}
function atlasProspectPanel(g,u,point,head){
 const a=u.atlasInvest,country=atlasCountryName(point.country);
 const closest=(u.hubs??[]).filter(h=>h.id!==g.hq).sort((x,y)=>euKm(point.pt,x.geo)-euKm(point.pt,y.geo))[0];
 const rivals=a.rivals.filter(r=>point.country&&(r.country??r.european?.country)===country);
 const financed=a.financing.reason?e(a.financing.reason)+(String(a.financing.reason).endsWith(".")?"":".")+' L’apport propre reste une option distincte.':
  a.financing.available>0?"Capacité annoncée du groupe : "+money(a.financing.available)+". Aucun accord sur ce point.":"Aucun crédit préapprouvé à cet endroit.";
 return head+'<h2 id=atlas-region-title>Prospection · '+e(country)+'</h2><p>'+e(euCoordLabel(point.pt))+
  ' · Pistes générées par le jeu. Aucun terrain, permis ou raccordement n’est garanti ici.</p>'+
  '<div class=tiles><article class=tile><h3>Implantation</h3>'+atlasSectorStudyCards(point)+
  button("atlas-implant-open","Étudier les filières ici",'data-k="point"',"primary")+
  (closest?'<p class=meta>Dossiers déjà modélisés : '+e(closest.name)+' ('+unit(euKm(point.pt,closest.geo),"km",0)+', autre emplacement).</p>'+button("eu-pick","Comparer avec "+closest.name,`data-k="${e(closest.id)}"`,"ghost"):"")+
  '</article><article class=tile><h3>Financement</h3><p>'+financed+'</p>'+button("workspace-target","Ouvrir la Banque",'data-v="market" data-k="credit"',"ghost")+
  '</article><article class=tile><h3>Concurrents et rachats</h3>'+(rivals.map(r=>atlasRivalDealTile(r,g)).join("")||
   '<p>Aucune cible locale cotée. Consulte les autres acteurs dans la veille.</p>'+button("workspace-target","Ouvrir la veille concurrentielle",'data-v="arena" data-k="intelligence"',"ghost"))+'</article></div></section>';
}
function atlasImplantDialog(h,point,home){
 const geo=point?.pt??h?.geo;if(!geo)return "";
 const country=point?point.country:euroCountryCodes[h.country]??"XX";
 return '<p class=label>ATLAS / IMPLANTATION MULTIFILIÈRE</p><h2>'+e(h?.name??atlasCountryName(country))+'</h2><p>'+e(euCoordLabel(geo))+
  ' · Compare les filières avant d’engager des fonds. Les estimations ne sont ni un permis ni un devis.</p>'+
  '<div class=tiles>'+atlasSectorStudyCards({pt:geo,country},true)+'</div>'+
  (home?button("atlas-implant-next","Choisir un secteur et construire",'data-k="local"',"primary"):
   h?'<p>Le dossier territorial actuellement jouable à ce pôle concerne le minage. Les autres filières sont en étude ici.</p>'+
     button("atlas-implant-next","Ouvrir le dossier minage",`data-k="mining" data-region="${e(h.id)}"`,"ghost"):
     '<p>À ce point de la carte, l’étude est disponible, mais aucun dossier de chantier n’est ouvert.</p>')+
  button("close","Fermer","","ghost");
}
function atlasRegionActions(g,u,chosen){
 const a=u.atlasInvest;if(!a)return "";
 const point=euroGeoPicked;
 const head='<section id=atlas-region-actions class=card aria-labelledby=atlas-region-title><div class=label>ATLAS · DÉCISIONS</div>';
 if(point&&!point.hub)return atlasProspectPanel(g,u,point,head);
 const sites=a.territories.filter(x=>x.hub===chosen.id).sort((x,y)=>Number(x.stage==="empty")-Number(y.stage==="empty")||(x.price??Infinity)-(y.price??Infinity)).slice(0,3);
 const rivals=a.rivals.filter(x=>x.hub===chosen.id);
 const financed=a.financing.reason?e(a.financing.reason)+" Une discussion non engageante ou une acquisition sur fonds propres reste distincte du crédit.":a.financing.available>0?"Tranche annoncée : "+money(a.financing.available)+" ; un accord de la banque reste nécessaire.":"Aucun tirage confirmé. Étudie les options du groupe dans la Banque.";
 const implant=chosen.id===g.hq?button("eu-local","Ouvrir mes secteurs","","primary"):sites.length?sites.map(v=>'<p><strong>'+e(v.place)+'</strong>'+(v.price!=null?' · prochaine étape : '+money(v.price)+(v.hours?' · '+unit(v.hours,"h de jeu",0):""):" · dossier en cours")+(v.reason?'<br>'+e(v.reason):"")+'</p>'+
  button("territory-from-atlas","Dossier minage de ce site",`data-region="${e(v.hub)}" data-z="${v.z}"`,"ghost")).join(""):"<p>Pas de dossier ouvert pour ce pôle.</p>";
 const companies=rivals.map(r=>atlasRivalDealTile(r,g)).join("")||"<p>Aucun concurrent coté rattaché à ce pôle dans le jeu.</p>";
 return head+'<h2 id=atlas-region-title>Options d’investissement · '+e(chosen.name)+'</h2>'+
 (point?'<p>'+e(euCoordLabel(point.pt))+' · pôle disponible à '+unit(point.distance,"km",0)+' du clic, pas un devis à cette parcelle.</p>':"")+
 '<div class=tiles><article class=tile><h3>Implantation</h3>'+button("atlas-implant-open","M’implanter",`data-k="hub" data-region="${e(chosen.id)}"`,"primary")+implant+'</article><article class=tile><h3>Financement</h3><p>'+financed+'</p>'+
 button("workspace-target","Ouvrir la Banque",'data-v="market" data-k="credit"',"ghost")+'</article><article class=tile><h3>Concurrents et rachats</h3>'+companies+'</article></div></section>';
}
function atlasDashboard(g,u){
 const local=mapscope==="local", hubs=u.hubs, visibleHubs=hubs.filter(h=>mapscope!=="france"||h.country==="France"),chosen=visibleHubs.find(h=>h.id===euroInspect)??visibleHubs.find(h=>h.id===g.hq)??visibleHubs[0],q=u.zones[zone]??u.zones[0];
 const detail=local?euroZoneDetail(q):euroHubDetail(chosen), current=local||chosen.id===g.hq, pickKey=detail.key;
 const sites=local?u.zones:visibleHubs;
 const rivals=(u.competitors??[]).filter(()=>mapscope!=="france"||u.home?.country==="France");
 const chart=local&&u.history.length?`<div class=chart role=img aria-label="Couverture horaire">${u.history.map(h=>`<i class="${h.c<99?"low":""}" style="height:${maxBar(h.c)}%" title="${unit(h.c,"%")}"></i>`).join("")}</div>`:"";
 const selection=sites.map(s=>button("eu-pick",e(s.name),local?`data-z="${s.z}" data-center="1"`:`data-k="${s.id}"`,(local?s.z===q.z:s.id===chosen.id)?"primary":"ghost")).join("");
 let state="";
 if(!local){
  if(current)state=`<p class=meta>Siège de ton groupe. Les décisions de construction se prennent dans les secteurs.</p>${button("eu-local","Voir mes secteurs","","primary")}`;
  else{
   const sites=(u.territorialPresence??[]).filter(s=>s.hub===chosen.id);
   state=`<p class=meta>Étudie une implantation indépendante, sans déplacer ton siège.</p>
    ${button("atlas-implant-open","M’implanter",`data-k="hub" data-region="${e(chosen.id)}"`,"primary")}
    ${sites.map(s=>button("territory-from-atlas",s.place+" · "+(typeof territoryStageLabel==="object"?territoryStageLabel[s.stage]:s.stage),`data-region="${e(s.hub)}" data-z="${s.z}"`,"ghost")).join("")}
    ${chosen.id==="madrid"&&u.madrid?"<p class=meta>Ton dossier Madrid historique reste disponible ci-dessous.</p>":""}`;
  }
 }
 else if(q.link)state=row("Raccordement en cours",remain(q.link,g.t))+(q.owned?button("eu-mine","Étudier une ferme",`data-z="${q.z}"`):"");
 else if(q.linked)state=`<div class=group>${button("eu-build","Construire ici",`data-z="${q.z}"`,"primary")}${button("eu-mine","Étudier une ferme",`data-z="${q.z}"`)}${q.z===0&&!u.supplyHome?button("supplyHome","Signer la fourniture locale"):""}</div>`;
 else if(q.owned)state=button("view","Planifier le raccordement",'data-v="connections"',"primary")+button("eu-build","Voir les projets possibles",`data-z="${q.z}"`)+button("eu-mine","Étudier une ferme",`data-z="${q.z}"`);
 else if(q.auction)state=row(e(q.auction.name),remain(q.auction.at,g.t))+"<p>La concession est occupée temporairement : une nouvelle offre sera possible à sa réouverture.</p>";
 else if(q.bid)state=row("Enchère en cours",remain(q.bid,g.t));
 else state=`<label for=bidamount>Offre de concession (k€)</label><div class=volt-field-max><input id=bidamount type=number min="${q.fee}" max=99999 value="${q.fee}" step=1>${voltMaxButton("bidamount","bid")}</div>${button("bid","Déposer une offre",`data-z="${q.z}"`,"primary")}`;
 const base=local?euroZoneDetail(u.zones[0]):euroHubDetail(u.home??hubs[0]);
 const all=local?u.zones.map(euroZoneDetail):visibleHubs.map(euroHubDetail);
 const comparison=euroComparePanel(all,base,detail,mapscope);
 const activeLines=(u.storageLines??[]).map(l=>row(e(u.zones[l.z]?.name),lineNetLabel(l)));
 const inspect=card(e(detail.name),`<div class=atlas-inspect-head><span class="chip">${e(local?atlasSectorAuthority(q).label:current?"Siège du groupe":"Pôle consultable")}</span><small>${e(euCoordLabel(local?q.geo:chosen.geo))}</small></div><div class=eum-inspector-rows>${detail.rows.map(([l,v])=>`<div class="atlas-kpi"><span>${e(l)}</span><strong>${e(v)}</strong></div>`).join("")}</div><div class=atlas-inspect-actions>${local?"":state}</div><div class=group>${button("eu-focus","Centrer et zoomer","","ghost")}${button("eu-compare",euroCompare.includes(pickKey)?"Retirer du comparatif":"Épingler au comparatif",`data-k="${pickKey}"`,"ghost")}</div>`,"Inspecteur d’implantation");
 const ownScope=mapscope!=="france"||u.home?.country==="France";
 const sideRivals=euroLayer==="rivals"?atlasRivalPanel(g,rivals)+(ownScope?atlasOwnedPanel(u):""):"";
 const lots=local?(u.mineSites??[]).filter(l=>l.z===q.z):[];
 const uiAtlasMapFirst=typeof uiVisibleShell==="function"&&uiVisibleShell();
 const atlasDesk=$("main")?.dataset?.deskPilot==="atlas";
 const map=euroAtlas({vector:typeof atlasVectorWanted!=="undefined"&&atlasVectorWanted&&uiVisibleShell(),key:"game-"+mapscope+"-"+g.hq,scope:mapscope,items:sites,selected:local?q.z:chosen.id,ignKey:local?g.hq:mapscope==="france"?"france":null,rivals,locks:u.storageLines,assets:u.mapAssets,routes:u.routes,assetSites:ownScope?u.zones:[],mineSites:ownScope?u.mineSites:[]});
 return `<div class=eum-layout><div class=stack>
 <section class="card mapcard eum-card"><div class=maphead><div><div class=label>VOLT / ATLAS OPÉRATIONNEL</div><h2>${local?e(u.home?.name)+" · Réseau local":mapscope==="france"?"France":"Europe"}</h2></div><div class=group role=group aria-label="Périmètre de l’Atlas">${[["europe","Europe"],["france","France"],["local","Mes secteurs"]].map(([k,n])=>button("atlas-scope",n,`data-k="${k}" aria-pressed="${k===mapscope}"`,k===mapscope?"primary":"ghost")).join("")}</div></div>
 ${uiAtlasMapFirst?map:""}${u.offshore?.sites?.length?'<div class="group" aria-label="Concessions maritimes simulées">'+u.offshore.sites.map(s=>button("lot4-site",'Mer · '+e(s.name),'data-site="'+e(s.id)+'"',"ghost")).join("")+'</div>':""}${u.privateLinks?.links?.length?'<p><a href="#vd-atlas-private-links" data-a="private-atlas-jump">Voir les liaisons privées</a></p>':""}${u.competition?.enabled?'<p><a href="#concurrence" data-a="competition-jump">Voir le journal concurrentiel</a></p>':""}${atlasScopeGuide(mapscope,g,eoMode)}${eoToolbar()}${uiAtlasMapFirst?"":map}<div class="group eum-sitebar" role=group aria-label="Sites dans ce périmètre">${selection}${local?"":button("atlas-implant-notebook","Mes études","","ghost")}</div></section>
 ${local?atlasSectorActions(g,q,(u.mapAssets??[]).filter(a=>a.k!=="chia"),u.mineSites??[],rivals,state,euroCompare.includes(pickKey)):atlasRegionActions(g,u,chosen)}${comparison}${gridTraces(u)}${chart?card("Couverture horaire",chart,"Historique d’exploitation"):""}
 </div><section class=stack aria-label="Fiche du site et données du territoire">${atlasDesk?inspect:""}${atlasCompetitionDesk(g,u)}${eoPointPanel(local,local?q:chosen)}${sideRivals}${atlasDesk?"":inspect}${!local&&chosen.id==="madrid"?madridPanel(g,u.madrid,true):""}${concessionAtlas(g,u,q,chosen,local)}${local?atlasAssets(g,u,q)+atlasChiaSector(u,q)+atlasStudy(q,u.zones[0]):""}${activeLines.length?card("Flux nets des liaisons",activeLines.join(""),"RÉSEAU · DERNIER RELEVÉ DE CAMPAGNE"):""}${lots.length?card("Fermes dans le secteur",lots.map(l=>row("Lot "+l.id+" · "+e(l.asset),e(l.state))).join("")):""}</section></div>`;
}
const maxBar=n=>Math.max(3,Math.min(100,n));
let shiftChoice=null;
const shiftChoices=[6,12,24,48];
function shiftDeck(g){
 const waiting=g.inbox??{}, report=g.releve;
 const options=[["projects","Dossiers",waiting.projects],["plant","Installations",waiting.wire],["mining","Mairie & licences",waiting.city],["market","Banque",waiting.bank]].filter(([, ,n])=>n>0);
 const nav=options.map(([key,name,n])=>button("view",name+" · "+n,`data-v="${key}"`,"ghost")).join("");
 const picked=shiftChoices.includes(shiftChoice)?shiftChoice:shiftChoices.includes(g.shiftPreference)?g.shiftPreference:12;
 const until=g.shift?new Intl.DateTimeFormat("fr-FR",{dateStyle:"short",timeStyle:"short",timeZone:"Europe/Paris"}).format(new Date(g.shift.until)):"";
 const durations=g.shift?"":`<div class=group aria-label="Durée réelle de la veille">${shiftChoices.map(n=>button("shift-choose",n+" h",`data-k="${n}" aria-pressed="${n===picked}"`,n===picked?"primary":"ghost")).join("")}</div>`;
 const cmd=g.shift?button("shift","Arrêter la veille",'data-k="off"',"primary"):
 button("shift","Activer la veille · "+picked+" h",`data-k="on" data-hours="${picked}"`,"primary");
 return `<section class=shiftdeck><div class=shift-core><div class=shift-dot aria-hidden=true></div><div><div class="label">${g.shift?"VEILLE ACTIVE":"QUART DE CONDUITE"}</div><h2>${g.shift?"Veille jusqu’au "+e(until)+" (Paris)":options.length?"Tes décisions en attente":"Ton exploitation"}</h2><p>${g.shift?"Tes consignes continuent. Les nouveaux dossiers attendent ta décision.":"La veille avance d’1 h simulée toutes les 20 min réelles. Choisis sa durée réelle ; une alerte critique peut l’interrompre."}</p></div></div><div class=group>${nav}</div>${durations}<div class=group>${cmd}</div>
 ${report?`<div class=shift-report><b>Dernière relève · ${unit(report.ticks/12,"h simulées",1)}</b><span>Bilan de trésorerie : ${report.cash>=0?"+":""}${money(report.cash)}</span>${report.events?.length?`<ul>${report.events.map(x=>`<li>${e(x.msg)}</li>`).join("")}</ul>`:""}${button("shift-clear","Masquer le rapport")}</div>`:""}</section>`;
}
function brief(g){
 const safe=g.safety;
 if(safe)return `<section class="brief safety-alert"><div><div class="label">Pause de sécurité · une décision t’attend</div><h2>${e(safe.heading)}</h2><p>${e(safe.detail)}</p></div><div class=group>${button("view","Voir l’alerte",`data-v="${e(safe.tab)}"`,"primary")}${button("speed","Reprendre · ×1",'data-k="1"')}${button("shift","Reprendre en veille",'data-k="on"')}</div></section>`;
 const t=g.tutorial;
 if(t)return `<section class=brief><div><div class="label dash-kicker">${t.replay?"Relecture du guide":"Guide du nouvel opérateur"} · ${t.step}/${t.total}</div><h2>${e(t.title)}</h2><p>${e(t.text)}</p></div><div class=group>${button("view",e(t.action),`data-v="${e(t.nav)}"`,"primary")}${button("wiki-guide","Lire dans le wiki",`data-k="${e(t.key)}"`)}${button("guide-next",t.replay&&!t.all?"Terminer la relecture":"Étape suivante","","ghost")}${button("tutorial","Masquer",'data-k="off"',"ghost")}</div></section>`;
 if(g.shortage>.05)return `<section class=brief><div><div class=label>Point de conduite</div><h2>La demande dépasse le courant disponible</h2><p>Consulte les priorités, l’interconnexion et l’effacement industriel.</p></div>${button("view","Ouvrir incidents",'data-v="ops"',"primary")}</section>`;
 if(g.price<0)return `<section class=brief><div><div class=label>Point de conduite</div><h2>Électricité à prix négatif</h2><p>Stocker, produire de l’hydrogène ou miner peut être plus intéressant qu’exporter.</p></div>${button("view","Comparer les marchés",'data-v="fuels"',"primary")}</section>`;
 return "";
}
function fundingCard(g,u){
 const c=u.credit??{available:0,room:0,last:null},valid=!u.funding&&g.t>=u.fundingAgain,watch=c.status??{},frozen=Boolean(watch.reason),arrears=!!c.termBank?.arrears;
 const limits=c.limits,limiter=limits?(limits.operation<=limits.bank&&limits.operation<=limits.group?"Plafond par tirage":limits.bank<=limits.group?"Marge restante à la banque du compte":"Marge d’endettement du groupe"):null;
 const drawLimitsNote=limits?row("Plafond par tirage",money(limits.operation))+row("Marge restante à la banque du compte",money(limits.bank))+row("Marge d’endettement du groupe",money(limits.group))+
  (!frozen&&!arrears&&limiter?row("Ce qui limite le prochain tirage",limiter):"")+
  "<p>Le montant disponible est le plus petit de ces trois plafonds, recalculé après chaque emprunt. Des offres à terme d’autres banques peuvent dépasser le montant d’un tirage.</p>":"";
 const request=(mode,text,available)=>`<button class="btn primary" type=button data-credit-mode="${mode}" ${available?"":"disabled"}>${text}</button>`;
 const status=c.last?row("Dernière décision",c.last.approved?c.last.kind==="term"?"Offre de prêt émise · "+money(c.last.amount):"Acceptée · +"+money(c.last.amount):"Refusée")+ `<p class=muted>${e(c.last.reason)}</p>`:"";
 const risk=frozen?`<section class=credit-risk data-credit-state=suspended><div class=label>SERVICE DES RISQUES / AVIS DE SUSPENSION</div><h3>Nouveaux financements suspendus</h3><p>${e(watch.label)} Le compte courant, la dette existante et les remboursements ne changent pas. Les aides publiques restent accessibles.</p>${row("Premier réexamen",g.t>=watch.reviewAt?"Délai écoulé":remain(watch.reviewAt,g.t))}${row("Trésorerie à reconstituer",money(watch.minCash)+(watch.cashOk?" · seuil atteint":" · seuil non atteint"))}${watch.minReputation?row("Réputation à restaurer",watch.minReputation+"/100"+(watch.reputationOk?" · seuil atteint":" · seuil non atteint")):""}${row("Contrôle bancaire",watch.auditOk?"Aucun contrôle en attente":"Contrôle à clôturer")}<p class=muted>La banque réactive la ligne dès que le délai et les conditions sont remplis.</p></section>`:
 (watch.negativeSince!=null||watch.incidents>0?`<section class=credit-risk data-credit-state=watch><div class=label>SERVICE DES RISQUES / DOSSIER SURVEILLÉ</div><p>${watch.negativeSince!=null?"La trésorerie est passée en négatif. Suspension si elle le reste pendant 24 h simulées. ":""}${watch.incidents>0?"Un jugement confirmé figure dans le dossier. Un second en 14 jours suspendra les nouveaux financements.":""}</p></section>`:"");
 const fnd=u.difficulty==="realistic"?(u.funding?
 row(u.funding.kind==="grant"?"Demande de subvention":"Dossier de crédit",remain(u.funding.at,g.t))+
 (u.funding.quote?row("Montant à l’étude",money(u.funding.quote.amount)):""):
 `<p>La banque décide dans les 48 h simulées. Les frais restent dus en cas de refus. Les subventions sont réservées à un nouveau projet bas carbone.</p><div class=group>${request("file",frozen?"Dépôt de crédit suspendu":"Monter un dossier de crédit",valid&&!frozen&&!arrears&&c.room>=500&&g.cash>=40)}${button("grant","Demander une subvention",valid&&!u.grantUsed&&g.cash>=40?"":"disabled")}</div>${!valid?`<p class=muted>Prochain dépôt possible dans ${remain(u.fundingAgain,g.t)}.</p>`:""}`):"";
 return card("Financement et aides",risk+(arrears?'<p class=warn>Un prêt a une échéance impayée. Les tirages et nouveaux financements attendent la régularisation.</p>':"")+row("Dette totale, tous prêteurs",money(u.debt))+(u.multiCredit?row("Encours à la banque du compte",money(u.multiCredit.atBank)):"")+row("Tirages sans échéancier à la banque du compte",money(c.termBank?.legacy??u.debt))+row("Plafond de crédit de cette banque",money(u.limit))+drawLimitsNote+row("Tranche mobilisable maintenant",money(c.available))+row("Taux des tirages de cette banque",unit(u.loanRate*100,"%"))+fnd+status+`<div class=group>${request("draw",frozen||arrears?"Tirage suspendu":c.available>=100?"Mobiliser jusqu’à "+money(c.available):"Aucun tirage disponible",c.available>=100)}${button("term-repay-review","Rembourser la dette hors échéancier",(c.termBank?.legacy??u.debt)>0?"":"disabled")}</div>`,"Bilan");
}
function companyMarketCore(g,u){
 const profile=`<p><span class=chip>${e(g.listing.ticker)} · ${e(g.listing.place)}</span></p><div class=stat-big>${money(g.worth)}</div><p class=meta>Valeur estimée du groupe · trésorerie, parc, participations et dette.</p>`;
 let content=g.rule==="solo"?'<p>L’entraînement guidé ne contient pas de concurrents.</p>':`<p>Un rachat intègre deux installations au site principal. Une offre peut être rejetée, notamment si la prime ne convainc pas les actionnaires.</p><div class=tiles>${u.rivals.map(r=>`<article class=tile><div class=label>${e(r.ticker)} · ${e(r.place)}</div><h3>${e(r.name)}</h3><p class=meta>${e(r.acquired?"Intégré au groupe":r.mix)} · ${e(r.last)}</p>${row("Cours",unit(r.stock,"€/action",2))}${row("Capitalisation",money(r.worth))}${row("Ta participation",r.acquired?"Contrôle acquis":unit(r.owned,"%",0))}
 ${r.acquired?"":`<div class=group>${button("block","Acheter 5 % · "+money(r.block),`data-id="${r.i}" ${u.deal||r.owned>=45?"disabled":""}`)}${button("open-opa","Lancer une OPA",`data-id="${r.i}" ${u.deal?"disabled":""}`,"primary")}${button("fusion","Proposer une fusion",`data-id="${r.i}" ${u.deal||!u.canMerge?"disabled":""}`,"ghost")}</div>`}</article>`).join("")}</div>`;
 const d=u.deal,rowDeal=d?row(d.kind==="opa"?"OPA à l’étude":"Fusion à l’étude",remain(d.at,g.t)):"<p>Aucun dossier en cours.</p>";
 return `<div class=layout><div class=stack>${card("Bourse des sociétés",content,"Cotations nationales")}</div><aside class=stack role="region" aria-label="Groupe coté et acquisitions">${card("Ton groupe coté",profile)}${card("Acquisitions",rowDeal+row("Filiales intégrées",u.subs.length+" / "+u.rivals.length)+u.subs.map(x=>row(e(x.name),x.kind==="opa"?"OPA":"Fusion")).join("")+`<p class=meta>La fusion engage 2,2 M€ de frais et une reprise partielle de dette si elle est approuvée. Elle exige deux secteurs et 72 % de réputation.</p>`)}${card("Mode solo",`<p>${g.rule==="solo"?"Bac à sable sans concurrence.":"Empire : concurrents IA actifs."}</p>`+button("rule",g.rule==="solo"?"Activer Empire solo":"Passer en bac à sable",`data-k="${g.rule==="solo"?"rivals":"solo"}"`))}</aside></div>`;
}
function companyMarket(g,u){return venue("Bourse des sociétés","Compare capitalisations et droits de vote avant de déposer une offre de rachat.","equity","MARCHÉ DES CAPITAUX")+companyMarketCore(g,u);}
function openOpa(r){
 modal(`<section><div class=label>Opération de rachat</div><h2>OPA · ${e(r.name)}</h2><p>Tu détiens ${unit(r.owned,"%",0)}. Fais une offre sur le solde : prévoir une prime au-dessus de la valeur. Les frais de 350 k€ restent dus en cas de refus.</p><label for=opa-amount>Offre en k€</label><div class=volt-field-max><input id=opa-amount type=number value="${Math.ceil(r.floor*1.14)}" min=1000 max=500000 step=1>${voltMaxButton("opa-amount","opa")}</div><div class=group>${button("opa","Déposer l’offre",`data-id="${r.i}"`,"primary")}${button("close","Annuler","","ghost")}</div></section>`);
}
function hydrogenOperations(g,u,serverOnly=false){
 const h2Reasons={producing:"Production en cours.", "not-ready":"Aucun électrolyseur démarré avec une sortie opérationnelle vers le dépôt.", stopped:"La consigne générale est à l’arrêt, même si les modules sont démarrés.", "storage-full":"Aucune place disponible dans le dépôt, livraisons réservées comprises.", "network-first":"Pas de production : le réseau doit d’abord servir ses clients.", "no-surplus":"Aucun surplus disponible pour l’électrolyse : les clients, le minage et les ventes prioritaires passent avant.", "import-unprofitable":"Pas de surplus disponible, et acheter du courant coûterait plus que la valeur de l’hydrogène produit.", "no-import-capacity":"Pas de surplus disponible ni de capacité d’import restante pour l’électrolyse."};
 const readings=u.h2Telemetry??[], lastReading=readings.at(-1), h2Meter=lastReading?
  row("Dernier pas simulé · électricité consommée",unit(lastReading.energyKWh,"kWh",2))+
  row("Dernier pas simulé · hydrogène produit",unit(lastReading.output,"kg",2))+(serverOnly?"":
  row("Dernier pas simulé · consommation spécifique",lastReading.output>0?unit(lastReading.energyKWh/lastReading.output,"kWh/kg",1):"—")):"";
 const h2BuildButtons=(u.h2Sites??[{z:0,label:"Siège",linked:true}]).map(x=>button("h2Build","Construire à "+e(x.label)+" · "+money(u.limits.h2Plant),'data-z="'+x.z+'"',"primary")).join("");
 const h2Live=(u.h2Units??[]).map(x=>`<div class=tile><b>Électrolyseur ${x.id}</b>${x.place?" · "+e(x.place):""}${x.legacy?" · Site existant":x.at>g.t?" · Chantier : "+remain(x.at,g.t):x.wireAt===null?button("h2Wire","Raccorder · 60 k€",`data-id="${x.id}"`):x.wireAt>g.t?" · Essais : "+remain(x.wireAt,g.t):button("h2Toggle",x.on?"Arrêter":"Démarrer",`data-id="${x.id}"`)}${typeof gasH2PlantControls==="function"?gasH2PlantControls(g,u,x):""}</div>`).join("");
 return card("Électrolyse",`<p>Les clients et le minage passent avant l’électrolyse. L’eau et les pertes sont intégrées au coût simulé ; 54 kWh électriques donnent environ 1 kg fictif.</p>`+row("Modules prêts à produire",u.h2Ready)+h2Meter+(h2Reasons[u.h2Issue]?'<p class=meta><strong>À cet instant :</strong> '+e(h2Reasons[u.h2Issue])+'</p>':"")+row("Puissance absorbée",unit(u.h2MW,"MW"))+row("Import pour l’électrolyse",unit(u.h2Import,"MW"))+row("Marge théorique sur achat",unit(u.h2Margin,"€/MWh",2))+`<div class=group>${[["off","Arrêt"],["surplus","Surplus seul"],["market","Surplus + marché"]].map(([k,name])=>button("h2Mode",name,`data-k="${k}"`,k===u.inventory.h2Mode?"primary":"")).join("")}</div><div id="gas-electrolysers" tabindex="-1">${(typeof gasH2DepotLink==="function"?'<div class="group">'+gasH2DepotLink()+'</div>':"")+h2Live+'<div class="group">'+h2BuildButtons+'</div>'}</div>`+u.inventory.h2Plants.filter(x=>x>g.t).slice(0,4).map(at=>row("Chantier",remain(at,g.t))).join(""),"Hydrogène marchand");
}
function exchangeView(g,u){
 const t=[["gas","Gaz naturel","€/MWh PCI","MWh PCI",u.limits.sizeGas],["oil","Pétrole","€/baril","barils",u.limits.sizeOil],["h2","Hydrogène","€/kg","kg",u.limits.sizeH2]];
 return venue("Bourse de l’énergie","Marché régional, combustibles et inventaires. Les prix d’achat incluent leurs frais.","energy","PLACE DE L’ÉNERGIE")+ `<div class=layout><div class=stack>${card("Bourse de l’énergie",row("Électricité · chambre "+e(u.market),unit(u.spot,"€/MWh",2))+row("Archive historique",unit(u.referenceSpot,"€/MWh",2))+row("Effet des concurrents",unit(g.aiPriceDelta,"€/MWh",2))+row("Prix d’achat avec frais",unit(u.spotBuy,"€/MWh",2))+`<p>Gaz et pétrole influent sur les coûts de production. Le prix de zone intègre la météo, l’indisponibilité du réseau et l’activité des concurrents.</p>`+button("view","Gérer l’électricité et la couverture",'data-v="powerdesk"',"primary")+`<div class=tiles style="margin-top:10px">${t.map(([k,n,priceUnit,stockUnit,vol])=>`<article class=tile><h3>${n}</h3>${row("Repère",unit(u.prices[k],priceUnit,2))}${row("Achat (+5 %)",k==="h2"?"Non proposé":unit(u.prices[k]*1.05,priceUnit,2))}${row("Vente (−5 %)",unit(u.prices[k]*.95,priceUnit,2))}${u.gasInfra?row("Garde de marché",unit(u.gasInfra.custody?.[k],stockUnit,2)):row("Stock",unit(u.inventory[k],stockUnit,2))}${u.gasInfra?'<p class=meta>Pour acheter, transférer ou vendre, utilise le comptoir des dépôts ci-dessus.</p>':`<div class=group>${k==="h2"?"":button("fuelBuy","Acheter "+f(vol,0),`data-k="${k}"`)}${button("fuelSell","Vendre "+(k==="h2"?"jusqu’à ":"")+f(vol,0),`data-k="${k}"`,"ghost")}</div>`}</article>`).join("")}</div>`,"Électricité, gaz, baril et hydrogène")}${carbonPanel(g,u)}</div><section class=stack>${hydrogenOperations(g,u)}</section></div>`;
}
function tenderRouteFacts(x){
 return (Number.isFinite(x.maxMW)&&x.maxMW>0?row("Capacité réservée",unit(x.maxMW,"MW",2)):"")
 + (Number.isFinite(x.volume)&&x.volume>0&&x.unit?row(x.maxMW>0?"Énergie réservée":"Volume à acheminer",unit(x.volume,e(x.unit),2)):"")
 + row("Frais d’acheminement",unit(x.cost,"k€",3));
}
function tenderReserveWarning(x){
 return (x.partial?`<p class=warn>Avant clôture, cette réserve apporte au plus ${unit(x.beforeDeadline,"MWh",1)}. Ta batterie devra couvrir le reste.</p>`:"")
  +(x.key==="mandate"?`<p class=warn>Risque de sanction : ${unit(x.risk,"%",0)}. En cas d’échec : ${money(x.fine)} d’amende, perte de la caution et −4 points de réputation. Les frais restent dus. Si le marché est livré : +${money(x.supplement)} à l’entreprise et ${money(x.aux)} au compte auxiliaire.</p>`:"");
}
function tenderRouteReview(g,active,key){
 const x=active?.routes?.find(y=>y.key===key);
 if(!x?.eligible||typeof x.token!=="string"||!x.token)return `<section class=tender-route-dialog><div class=label>COMMANDE PUBLIQUE / ACHEMINEMENT</div><h2>Devis indisponible</h2><p>${e(x?.reason||"Ce devis n’est plus disponible. Reviens au contrat pour consulter les options.")}</p>${button("close","Revenir au contrat",'type="button"',"primary")}</section>`;
 return `<section class=tender-route-dialog aria-labelledby=tender-route-review-title><div class=label>CONTRAT EN COURS / DEVIS D’ACHEMINEMENT</div>
  <h2 id=tender-route-review-title>${e(x.label)}</h2><p>${e(active.name)} · ${e(x.provider)}</p><div class=tender-route-facts>
  ${tenderRouteFacts(x)}${row("Délai de mise à disposition",unit(x.hours,"h",2))}${row("Échéance du marché",remain(active.at,g.t))}</div>
  ${tenderReserveWarning(x)}
  <p>Les frais sont débités dès validation. Ce service ne modifie ni l’échéance ni les objectifs du marché. Vérifie la réception et l’avancement de ton contrat.</p>
  <div class=group>${button("tender-route-confirm","Valider et payer · "+unit(x.cost,"k€",3),`type="button" data-k="${e(x.key)}" data-q="${e(x.token)}"`,"primary")}${button("close","Retour au contrat",'type="button"',"ghost")}</div></section>`;
}
function tenderRouting(g,a){
 const options=a.routes??[], x=a.route;
 const current=x?(()=>{
  const fuel=!(x.maxMW>0), starts=x.startAt>g.t, ended=Number.isFinite(x.endAt)&&x.endAt<=g.t, state=starts?(x.key==="mandate"?"Mandat en examen":"Réservation confirmée"):ended?"Acheminement terminé":"En service";
  const next=starts?row(fuel?"Arrivée prévue":"Mise en service prévue",remain(x.startAt,g.t)):!fuel&&!ended&&Number.isFinite(x.endAt)?row("Capacité disponible encore",remain(x.endAt,g.t)):"";
  return `<article class=tender-route-option><div class=tender-state>${state}</div><h5>${e(x.label)}</h5><p class=meta>${e(x.provider)}</p>
   ${tenderRouteFacts(x)}${next}${a.k==="storage"?row("Décharge externe comptabilisée",unit(x.used??0,"MWh",1)):""}${starts&&x.key==="mandate"?tenderReserveWarning(x):""}<p class=meta>Les frais ont été débités. Le marché reste soumis à ses objectifs et à sa propre échéance.</p></article>`;
 })():"";
 const quotes=!x&&options.length?`<div class=tender-route-options>${options.map(o=>`<article class=tender-route-option><h5>${e(o.label)}</h5><p class=meta>${e(o.provider)}</p>
  ${tenderRouteFacts(o)}${row("Délai annoncé",unit(o.hours,"h",2))}
  ${tenderReserveWarning(o)}
  ${o.reason?`<p class=meta>${e(o.reason)}</p>`:""}
  ${button("tender-route-review","Consulter le devis",`type="button" data-k="${e(o.key)}" ${o.eligible?"":"disabled"}`,"ghost")}</article>`).join("")}</div>`:"";
 return `<section class=tender-routing aria-label="${a.k==="storage"?"Réserve externe":"Acheminement"}"><div class=label>EXPLOITATION / LOGISTIQUE</div><h4>${a.k==="storage"?"Comparer les réserves externes":"Acheminement"}</h4>
  <p class=meta>${a.k==="storage"?"Ta batterie peut couvrir tout ou partie du contrat. Une réserve externe ne sert qu’à ce marché et ne recharge pas tes propres batteries.":options.length||x?"Un opérateur tiers met à disposition un transport ou une capacité. Ton réseau et les autres moyens de livraison restent utilisables.":"Ce marché ne propose pas d’acheminement tiers. Suis les moyens de livraison et les objectifs de service indiqués dans le contrat."}</p>${current}${quotes}</section>`;
}
function tenderBatteryInvestment(a){
 const x=a.investment;if(!x)return "";
 return `<article class=tender-route-option><div class=label>CAPACITÉ PERMANENTE</div><h5>Construire en propre</h5><p class=meta>${e(x.place)} · Batterie réseau de référence</p>
  ${row("Budget indicatif, raccordement inclus",money(x.cost))}${row("Délai indicatif avant démarrage",unit(x.hours,"h",1))}
  <p class=meta>${!x.canBuild?"Une concession est requise dans ce secteur.":x.fits?"Ce délai ne comprend pas la première recharge. La livraison reste à vérifier.":"Cet ouvrage ne serait pas prêt à temps : envisage-le pour les prochains marchés."}</p>
  ${button("dossier-plant","Ouvrir les installations",`data-z="${x.z}"`,"ghost")}</article>`;
}
function nuclearCampaignPanel(g,d){
 if(!d)return "";
 const stages={offer:"Dossier de continuité",studies:"Étude réseau et consultation en cours",permit:"Dossier recevable · licence à demander",licensing:"Licence de construction en instruction",build:"Licence obtenue · chantier à décider",construction:"Chantier en cours",funding:"Chantier suspendu · financement requis",cancelled:"Dossier abandonné · clôture enregistrée",incident:"Retard fournisseur · décision requise",delivered:"Chantier livré · contrôle à commander",inspection:"Essais et contrôle en cours",licensed:"Autorisation d’exploiter délivrée",online:"Pilote mis en service"};
 const stagesDetail={
  offer:"L’État finance une partie du programme de continuité. Ouvre un dossier sur ta concession du Pays d’Aix.",
  studies:d.studyPrioritized?"Dossier prioritaire : étude et consultation en cours. La licence restera à demander séparément.":"En procédure ordinaire, l’avis réseau est attendu sous sept jours et la consultation sous quatorze.",
  construction:"Le pilote est inscrit dans tes installations mais ne produit pas encore.",
  incident:"Le chantier attend ton arbitrage. Les jalons non réglés ne donnent lieu à aucun nouveau paiement pendant l’arrêt.",
  funding:"La prochaine facture nette dépasse la trésorerie disponible. Aucune avance n’est versée tant que le chantier reste suspendu.",
  cancelled:"Le pilote est sorti du parc. Aucun jalon ni versement restant ne sera activé.",
  licensed:"Le raccordement sera activé à la mise en service. Ce n’est pas encore une autorisation de production automatique.",
  online:"La puissance ci-dessous vient du réseau de la campagne, pas de l’essai séparé.",
 };
 const choices=d.steps.map(step=>`<div class="tile"><p><b>${e(step.label)}</b></p><p>${e(step.detail)}</p>${step.reason?'<p class="warn">'+e(step.reason)+'</p>':button("nuclear-campaign-review",step.k==="priority"?"Passer en priorité · sans frais":step.k==="cancel"?"Voir le décompte d’abandon":"Examiner et confirmer",'data-k="'+e(step.k)+'"',step.k==="cancel"?"danger":"primary")}</div>`).join("");
 const timeline=d.plan?.length?`<section aria-label="Planning et aides du chantier"><h4>Planning du chantier et des aides</h4><ul>${d.plan.map(line=>`<li><strong>${e(line.label)}</strong> · ${line.paidAt!=null?"Réglé "+caseMoment(line.paidAt):d.stage==="cancelled"?"Annulé":"Prévu "+caseMoment(line.at)} · aide ${money(line.aid)} · facture ${money(line.cost)}</li>`).join("")}</ul></section>`:d.legacy?'<p>Contrat antérieur : aide et travaux déjà comptabilisés à la signature. Aucun versement de chantier n’est ajouté rétroactivement.</p>':"";
 const closing=d.cancellation?row("Décompte d’abandon débité",money(d.cancellation.total))+row("Aides futures annulées",money(d.cancellation.aidCancelled)):"";
 return `<section class="tile" id="vd-nuclear-campaign" aria-labelledby="vd-nuclear-heading">
  <p class="label">VD-N24 · APPEL D’OFFRES D’ÉTAT · CAMPAGNE</p><h3 id="vd-nuclear-heading">Mission nucléaire · Continuité Pays d’Aix</h3>
  <h4>${e(stages[d.stage]??"Dossier indisponible")}</h4>
  ${row("Aide encaissée / enveloppe",money(d.paid)+" / "+money(8400))}
  ${row("Puissance installée prévue","24 MW")}${row("Production réelle du pilote",unit(d.power,"MW",2))}
  ${d.asset?row("Installation","#"+d.asset):""}
  ${d.at!=null&&d.canRushClock?row("Temps restant sur l’horloge de campagne",remain(d.at,g.t)):""}
  ${d.at!=null&&d.canRushClock&&!g.speed&&!g.shift?'<p class="warn">Ton horloge est en pause. Le délai n’avance que quand la simulation tourne.</p>':""}
  ${stagesDetail[d.stage]?'<p>'+e(stagesDetail[d.stage])+'</p>':""}${timeline}${closing}<div class="stack">${choices}</div>
  ${d.at!=null&&d.canRushClock&&!g.safety&&!g.shift&&g.speed!==16?button("speed","Passer l’horloge du jeu à ×16",'data-k="16"',"ghost"):""}
  </section>`;
}

function tenderOfficeLabel(a){return a?[a.scope,a.buyer,a.territory].filter(Boolean).join(" · "):"";}
function tenderRelationshipPanel(g,u){
 const own=(u.relationships??[]).filter(r=>r.owner==="player"), rivals=(u.relationships??[]).filter(r=>r.owner==="rival");
 const line=r=>{
  const status=r.status==="suspended"?"Priorité suspendue pour "+remain(r.suspendedUntil,g.t):
   r.takenBy?"Lot de suite signé par "+r.takenBy+" · mandat valable encore "+remain(r.until,g.t):
   r.available&&r.offerPriorityUntil>g.t?"Premier accès réservé : encore "+remain(r.offerPriorityUntil,g.t):
   r.available?"Fin de la priorité : lot ouvert à la concurrence":"Lot de suite expiré · mandat valable encore "+remain(r.until,g.t);
  return `<li><strong>${e(r.name)} · ${e(r.family)}</strong><small>${e(tenderOfficeLabel(r))}</small><small>${e(status)}</small></li>`;
 };
 const entries=rows=>rows.length?"<ul class=tender-journal>"+rows.map(line).join("")+"</ul>":"<p class=meta>Aucun mandat pour l’instant.</p>";
 const work=(u.rivalTenders??[]).map(q=>`<li><strong>${e(q.name)} · ${e(q.market)}</strong><small>${e(q.buyer??"Marché public")} · ${q.priority?"signé en priorité":"en exécution"} · ${remain(q.at,g.t)}</small></li>`).join("");
 return card("Relations avec les donneurs d’ordre",`<p>Une livraison réussie donne un mandat de 14 jours pour ce donneur d’ordre et ce type de marché. Un seul lot de suite est réservé pendant 72 h avec 25 % de caution en moins, puis ouvert à tous pendant 48 h. Rien n’est signé automatiquement pour toi.</p><p>Un échec ou un abandon dans le même périmètre retire le mandat pour 7 jours. Les concurrents gagnent et perdent la priorité selon les mêmes règles.</p><h3>Ton groupe</h3>${entries(own)}<h3>Concurrents</h3>${entries(rivals)}${work?"<h3>Marchés pris par les concurrents</h3><ul class=tender-journal>"+work+"</ul>":""}`);
}
function tenderBoard(g,u){
 const a=u.active, material=x=>["h2","gas","oil"].includes(x?.k), isRatio=x=>x?.unit==="%"||["service","renew"].includes(x?.k);
 const goal=x=>unit(isRatio(x)?x.target*100:x.target,x.unit??"%",0);
 const progress=a?(isRatio(a)?unit(a.need?100*a.value/a.need:0,"%",1):unit(a.value,a.unit,1)):"";
 const supplier=a?.supplier, canStock=material(a)&&(a.directStock??a.stock)>0&&a.value<a.target&&!a.deliveryAt;
 const duty=a?`<div class=tender-state>En exécution</div><h3>${e(a.name)}</h3><p>${e(tenderOfficeLabel(a.authority)||a.buyer||u.country)}${a.place?" · "+e(a.place):""}</p>
 ${row("Avancement",progress+" / "+goal(a))}${row("Échéance de réception",remain(a.at,g.t))}${row("Règlement à réception",money(a.award))}${row("Caution immobilisée",money(a.bond))}
 ${material(a)?row("Au point de réception",unit(a.directStock??a.stock,a.unit,0))+row("Dans tes dépôts, transport possible",unit(a.stock,a.unit,0)):""}
 ${a.deliveryAt&&a.route?.startAt!==a.deliveryAt?row("Fournisseur en route",remain(a.deliveryAt,g.t)):""}
 <div class="group tender-actions">${canStock?button("deliverTender","Remettre le stock sur place","","primary"):""}${supplier?button("sourceTender","Commander au fournisseur · "+money(supplier.cost),supplier.fits?"":"disabled","primary"):""}</div>
 ${supplier?`<p class=meta>${supplier.fits?"Livraison directe en "+supplier.hours+" h. Le fournisseur est payé maintenant, le marché à l’échéance.":"Le fournisseur ne peut plus livrer à temps."}</p>`:""}
 ${button("workspace-inspect","Inspecter le marché en cours",'type="button" data-k="contract" data-id="active"',"ghost")}
 ${tenderRouting(g,a)}
 ${tenderBatteryInvestment(a)}
 ${button("cancelTender","Abandonner et perdre la caution","","ghost")}`:"<p>Aucun engagement actif. Choisis un avis de marché, puis vérifie les volumes et les délais avant de signer.</p>";
 const list=[...u.offers].sort((a,b)=>Number(!!b.priority)-Number(!!a.priority)).map(o=>{
  const cost=o.supplierCost==null?"":row("Fourniture directe estimée",money(o.supplierCost));
  return `<article class="tile tender-offer"><div class=tender-ticket><span>${material(o)?"APPROVISIONNEMENT":"CONDUITE DU RÉSEAU"}</span><span>VD-${o.id}</span></div><h3>${e(o.name)}</h3><p class=meta>${e(tenderOfficeLabel(o.authority)||o.buyer||u.country)}${o.place?" · "+e(o.place):""}</p>${o.followOn?'<p class=tender-state>'+(o.priority?"Lot de suite réservé · "+remain(o.priorityUntil,g.t)+" · caution −25 %":"Lot de suite ouvert à la concurrence")+"</p>":""}<p>${e(o.desc)}</p><div class=tender-mandate>${row("Objectif",goal(o))}${row("Délai après signature",o.hours+" h")}${row("Règlement / caution",money(o.award)+" / "+money(o.bond))}${cost}</div><div class=tender-state>${e(o.readiness)}</div>${button("workspace-inspect","Inspecter le marché",`type="button" data-k="contract" data-id="${e(o.id)}" aria-label="Inspecter le marché : ${e(o.name)}"`,"ghost")}${button("tender",a?"Marché déjà actif":"Signer et immobiliser la caution",`data-id="${o.id}" ${a?"disabled":""}`,"primary")}</article>`;
 }).join("");
 const history=(u.journal??[]).map(x=>{
  const tone=x.status==="Livré"?"tender-positive":"tender-negative", measure=["service","renew"].includes(x.k)?unit(x.volume*100,"%",1):unit(x.volume,{gas:"MWh PCI",oil:"barils",h2:"kg",flex:"MWh",storage:"MWh"}[x.k]??"",1);
  return `<li><div><strong>${e(x.name)}</strong><small>${e(x.status)} · J${Math.floor(x.at/288)+1} · ${measure}</small>${x.aux?'<small>Compte auxiliaire : +'+money(x.aux)+'</small>':""}</div><span class="${tone}">${money(x.net)}</span></li>`;
 }).join("");
 return `<div class=tender-portal>
 <header class=tender-banner><div><div class=label>REGISTRE TERRITORIAL / COMMANDES PUBLIQUES</div><h2>Portail des appels d’offres</h2><p>Marchés ouverts en ${e(u.country)}. Les dossiers affichés se renouvellent sans intervention.</p></div><div class=tender-board-stat><small>NOUVEAUX AVIS DANS</small><strong>${remain(u.next,g.t)}</strong></div></header>
 <div class=layout><div class=stack>${card("Avis de marché ouverts",`<p>Le règlement intervient si le volume ou le niveau de service contractuel est atteint. Un échec ou un abandon fait perdre la caution ; un achat fournisseur reste à ta charge.</p><div class="tiles tender-grid">${list}</div>`)}</div>
 <section class=stack role="region" aria-label="Contrat en cours et règlements"><section id="tender-current">${card("Contrat en cours",duty)}</section>${tenderRelationshipPanel(g,u)}${card("Registre des règlements",row("Livrés",u.done)+row("Manqués ou abandonnés",u.failed)+(u.auxBalance?row("Compte auxiliaire · fonds des marchés",money(u.auxBalance)):"")+`<ul class=tender-journal>${history||"<li>Aucun contrat clos.</li>"}</ul><p class=meta>Montants nets pour l’entreprise, après caution perdue, frais et amendes le cas échéant. Hors coût du stock et de ton réseau.</p>`)}</section></div></div>`;
}
function carbonPanel(g,u){
 const c=u.carbon;
 return card("Registre carbone",`<p>Un quota couvre une tonne de CO₂ direct. Les volumes non couverts à la clôture restent dus.</p>`+row("Cours du quota",unit(u.prices.co2,"€/t",2))+row("Solde de quotas",unit(c.bank,"t"))+row("Émissions directes aujourd’hui au rythme actuel",unit(u.directHourly,"t/h"))+row("Achats automatiques au rythme actuel",money(u.allowanceHourly)+"/h")+row("Émissions directes cumulées",unit(c.direct,"t",0))+row("Dernière pénalité",money(c.lastPenalty))+`<div class=group>${button("carbonBuy","Acheter 500 quotas","","primary")}${button("carbonSell","Vendre 500 quotas",c.bank>=500?"":"disabled")}${button("carbonAuto",c.auto?"Achats auto : actifs":"Achats auto : arrêtés","","ghost")}</div>`,"Registre de restitution");
}
