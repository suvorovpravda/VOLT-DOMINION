// One north-up Mercator transform for maps, relief, IGN extracts, routes and hit targets.
const EU_SCALE=18, euProject=([lon,lat])=>[lon*EU_SCALE,-EU_SCALE*180/Math.PI*Math.asinh(Math.tan(lat*Math.PI/180))];
const euUnproject=([x,y])=>[x/EU_SCALE,180/Math.PI*Math.atan(Math.sinh((-y/EU_SCALE)*Math.PI/180))];
const euKm=([lon,lat],[rlon,rlat])=>{const r=Math.PI/180, a=Math.sin((rlat-lat)*r/2)**2+Math.cos(lat*r)*Math.cos(rlat*r)*Math.sin((rlon-lon)*r/2)**2;return 12742*Math.asin(Math.sqrt(Math.min(1,a)));};
let euWide=false;
const euDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const EU_EXTENT=(()=>{const [w,s,e,n]=EURO_DATA.bounds;return [...euProject([w,n]),...euProject([e,s])];})();
const euClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const euroCams=new Map(), euroPointers=new Map(), euroLayers={base:"Territoires",wind:"Vent",sun:"Solaire",rain:"Pluie",assets:"Installations",power:"Demande réseau",price:"Prix de zone",rivals:"Qui possède quoi"};
const euFrames={europe:[-16,35,34,65.5],france:[-6.7,41.1,9.5,51.7]};
const euOcean=[["ATLANTIQUE",[-18,49]],["MER DU NORD",[3,56]],["BALTIQUE",[19,58]],["MÉDITERRANÉE",[9,37.5]],["MER NOIRE",[33,43]],["MER DE NORVÈGE",[1,65]]];
const euCountries=[["FRANCE",[2.1,46.45]],["ESPAGNE",[-3.4,39.8]],["PORTUGAL",[-8.1,40.2]],["ROYAUME-UNI",[-2.6,55.3]],["IRLANDE",[-8,53.25]],["ALLEMAGNE",[10.3,50.95]],["ITALIE",[13.05,43.65]],["SUISSE",[8.1,46.6]],["AUTRICHE",[14,47.55]],["POLOGNE",[19.25,52.5]],["TCHÉQUIE",[15.35,49.8]],["NORVÈGE",[10.6,62.1]],["SUÈDE",[16.3,63.7]],["FINLANDE",[26.8,64.8]],["DANEMARK",[10,56.2]],["UKRAINE",[30.8,49.0]],["ROUMANIE",[25.02,46.2]],["GRÈCE",[23,39.1]],["HONGRIE",[19.4,47.1]],["TURQUIE",[32,39.4]],["ISLANDE",[-18.5,64.8]]];
const euroBackgroundPreference="volt.atlas.basemap";
function euroSavedBackground(){
 try{const choice=localStorage.getItem(euroBackgroundPreference);if(choice==="ign"||choice==="relief")return choice;}catch{}
 return "auto";
}
let euroLayer="base", euroBackground=euroSavedBackground(), euroInspect=null, euroCompare=[], euroActive=null, euroGesture=null, euroRivalKey=null;
function euroSetBackground(choice){
 if(choice!=="ign"&&choice!=="relief")return false;
 euroBackground=choice;
 try{localStorage.setItem(euroBackgroundPreference,choice);}catch{}
 return true;
}
const euroCameraKey=(key,ign)=>key+(ign?":ign":":relief");
const euroShape=([w,s,e,n])=>[...euProject([w,n]),...euProject([e,s])];
function euroBox(points,pad=19){
 const x=points.map(q=>q[0]),y=points.map(q=>q[1]);
 return [Math.min(...x)-pad,Math.min(...y)-pad,Math.max(...x)+pad,Math.max(...y)+pad];
}
function euroFit(box,aspect){
 const [x,y,r,b]=box;return {x:(x+r)/2,y:(y+b)/2,w:Math.max((r-x)*1.08,(b-y)*aspect*1.04)};
}
function euroView(c,a){
 const h=c.w/a;return [c.x-c.w/2,c.y-h/2,c.w,h];
}
function euroLimit(c,a){
 const [l,t,r,b]=EU_EXTENT;
 c.w=euClamp(c.w,12,(r-l)*1.2);const h=c.w/a;
 c.x=c.w>r-l?(l+r)/2:euClamp(c.x,l+c.w*.45,r-c.w*.45);
 c.y=h>b-t?(t+b)/2:euClamp(c.y,t+h*.45,b-h*.45);return c;
}
function euroIgnFit(extent,aspect,items=[]){
 const [l,t,r,b]=extent,w=Math.min(r-l,(b-t)*aspect)*.996,h=w/aspect;
 const pts=items.map(i=>euProject(i.geo));
 const box=pts.length?euroBox(pts,0):extent;
 return {x:euClamp((box[0]+box[2])/2,l+w/2,r-w/2),y:euClamp((box[1]+box[3])/2,t+h/2,b-h/2),w};
}
function euroIgnCoverage(camera,aspect,extent){
 const [l,t,w,h]=euroView(camera,aspect),[a,b,c,d]=extent;
 return Math.max(0,Math.min(l+w,c)-Math.max(l,a))*Math.max(0,Math.min(t+h,d)-Math.max(t,b))/(w*h);
}
function euroIgnState(wants,camera,aspect,extent){
 const coverage=wants&&extent?euroIgnCoverage(camera,aspect,extent):0;
 return {visible:coverage>0,complete:coverage>=.985};
}
function euroLimitIgn(c,aspect,extent){
 const [l,t,r,b]=extent, max=Math.min(r-l,(b-t)*aspect)*.996;
 c.w=Math.min(Math.max(1,c.w),max);
 const x=c.w/2,y=x/aspect;
 c.x=euClamp(c.x,l+x,r-x);c.y=euClamp(c.y,t+y,b-y);
 return c;
}
function euroIgnExtent(){
 return euroBasePreferred(euroActive?.ignKey,euroActive?.local)?euroShape(IGN_BOUNDS[euroActive.ignKey]):null;
}
function euroMaxWidth(c){
 const ext=euroIgnExtent();
 return ext?Math.min(ext[2]-ext[0],(ext[3]-ext[1])*c.aspect)*.996:1500;
}
function euroBasePreferred(ignKey,local){
 return Boolean(ignKey&&typeof IGN_BOUNDS!=="undefined"&&IGN_BOUNDS[ignKey]&&(euroBackground==="ign"||euroBackground==="auto"&&local));
}
function euroCameraFit(c,aspect,setup=euroActive){
 const wants=setup&&euroBasePreferred(setup.ignKey,setup.local);
 if(wants){Object.assign(c,euroIgnFit(euroShape(IGN_BOUNDS[setup.ignKey]),aspect,setup.items));return;}
 Object.assign(c,euroFit(c.box,aspect));
}
function euroInit(key,scope,items){
 const box=scope==="local"?euroBox(items.map(i=>euProject(i.geo)),5):euroShape(euFrames[scope]??euFrames.europe);
 let c=euroCams.get(key);
 if(!c){c={...euroFit(box,1.68),box,aspect:1.68,fit:true};euroCams.set(key,c);}return c;
}
function euroMetric(r,local,layer){
 const climate=r.climate??{};
 const req=typeof eoSite==="function"&&eoMode?eoSite():null, source=req&&eoSame(req,eoLast)?eoLast:null;
 if(req&&layer==="wind"){const data=source?.weather?.[local?String(r.z):r.id];return {label:unit(data?.wind,"m/s",1),n:data?.wind,lo:1,hi:12};}
 if(req&&layer==="sun"){const data=source?.weather?.[local?String(r.z):r.id];return {label:unit(data?.solar,"W/m²",0),n:data?.solar,lo:0,hi:850};}
 if(req&&layer==="rain"){const d=source?.weather?.[local?String(r.z):r.id];return {label:unit(d?.rain,"mm",1),n:d?.rain,lo:0,hi:4};}
 if(req&&(layer==="price"||layer==="power")){
  if(!source||!local&&(r.id!==req.hub))return {label:"—",n:null};
  if(layer==="price")return {label:unit(source.price?.value,"€/MWh",1),n:source.price?.value,lo:0,hi:160};
  return {label:local?"Charge nationale en fiche":unit(source.load?.value,"MW",0),n:source.load?.value,lo:0,hi:70000};
 }

 if(layer==="wind")return {label:unit(local?r.weather?.wind:climate.wind,"m/s",1),n:local?r.weather?.wind:climate.wind,lo:2,hi:9};
 if(layer==="sun")return {label:unit(local?r.weather?.ghi:climate.sun,local?"W/m²":"kWh/m²/j",local?0:1),n:local?r.weather?.ghi:climate.sun,lo:local?0:2.6,hi:local?950:5};
 if(layer==="rain")return {label:unit(local?r.weather?.rain:null,"mm/h",1),n:local?r.weather?.rain:null,lo:0,hi:5};
 if(layer==="assets")return {label:local?(r.plantCount??0)+" ouvrage(s)":"Voir les secteurs",n:null};
 if(layer==="power")return {label:r.localDemand==null?"—":unit(r.localDemand,"MW",0),n:r.localDemand,lo:20,hi:92};
 if(layer==="price")return {label:r.referencePrice==null?"—":unit(r.referencePrice,"€/MWh",1),n:r.referencePrice,lo:0,hi:160};
 if(layer==="rivals")return {label:r.enemyCount?String(r.enemyCount)+" IA":local?"Aucun rival signalé":"—",n:r.enemyCount??0,lo:0,hi:3};
 return {label:local?(r.linked?unit(r.output,"MW",1):r.status):"", n:null};
}
const euHints={
 base:["Vue d’ensemble","Siège et secteurs à exploiter."],
 wind:["Vent à 100 m","En secteur : météo du moment. En Europe : moyenne du rejeu 2025."],
 sun:["Potentiel solaire","En secteur : irradiance instantanée. En Europe : moyenne quotidienne 2025."],
 rain:["Pluie en campagne","Hauteur horaire du rejeu dans les secteurs. Pour un point précis, affiche les relevés réels."],
 assets:["Ouvrages et raccordements","Les repères indiquent les ouvrages présents dans la sauvegarde. Un fil vert signifie qu’un ouvrage raccordé est en service, pas qu’il alimente directement un autre actif."],
 power:["Demande estimée","Consommation projetée à l’heure affichée, en MW."],
 price:["Référence du marché","Prix régional de l’archive, hors frais d’achat et ajustements."],
 rivals:["Ton parc et les rivaux","Les repères indiquent des secteurs, pas les coordonnées exactes d’un ouvrage. Les annonces d’un rival ne sont pas des actifs en service."]
};
function euText(labels,cls){
 return labels.map(([label,geo])=>{const [x,y]=euProject(geo);return `<text class="${cls}" data-eu-place x="${x}" y="${y}" dominant-baseline="middle">${e(label)}</text>`;}).join("");
}
function euBasemap(){
 const [x,y,r,b]=EU_EXTENT;
 const folds=EURO_DATA.countries.map(([k,d])=>`<path class="eu-country ${k==="FR"?"eu-fr":""}" d="${d}"/>`).join("");
 const river=EURO_DATA.rivers.map(d=>`<path d="${d}"/>`).join(""),lakes=EURO_DATA.lakes.map(d=>`<path d="${d}"/>`).join("");
 return `<defs><linearGradient id=eu-sea x2=0 y2=1><stop stop-color="#0c2539"/><stop offset="1" stop-color="#061725"/></linearGradient></defs><rect x="${x-2000}" y="${y-2000}" width="${r-x+4000}" height="${b-y+4000}" fill="url(#eu-sea)"/>
 <g class=eu-graticule>${[-20,-10,0,10,20,30,40].map(lon=>{const v=euProject([lon,0])[0];return `<path d="M${v} ${y}V${b}"/>`;}).join("")}${[35,40,45,50,55,60,65,70].map(lat=>{const v=euProject([0,lat])[1];return `<path d="M${x} ${v}H${r}"/>`;}).join("")}</g>
 <g class=eu-land>${folds}</g><image href="/assets/europe.webp" x="${x}" y="${y}" width="${r-x}" height="${b-y}" preserveAspectRatio="none"/><g class=eu-borders>${folds}</g>
 <g class=eu-rivers>${river}</g><g class=eu-lakes>${lakes}</g>`;
}
let euroBase=null;
function euDetails(){
 return EURO_DATA.towns.map(([n,lon,lat,pop])=>({n,lon,lat,pop,pt:euProject([lon,lat])}));
}
const euTowns=euDetails();
function euroIgn(key){
 const geo=key&&IGN_BOUNDS[key];if(!geo)return "";
 const [l,t,r,b]=euroShape(geo);
 return `<image href="/assets/ign/${key}.webp" x="${l}" y="${t}" width="${r-l}" height="${b-t}" preserveAspectRatio="none"/>`;
}
function euroPin(item,local,selected,index){
 const [x,y]=euProject(item.geo), m=euroMetric(item,local,euroLayer), active=(local?String(item.z):item.id)===String(selected);
 const tone=m.n==null?161:Math.round(193-146*euClamp((m.n-m.lo)/(m.hi-m.lo),0,1));
 const action=local?`data-z="${item.z}"`:`data-k="${e(item.id)}"`;
 const miniature=!local&&!active?" eu-smallpin":"";
 return `<button type=button data-a="eu-pick" ${action} data-eu-point data-x="${x}" data-y="${y}" data-index="${index}" class="eu-pin${active?" eu-active":""}${miniature}" style="--ring:hsl(${tone} 74% 68%);" aria-pressed="${active}" aria-label="${e(item.name)}${m.label?" · "+e(m.label):""}"><i aria-hidden=true></i><span><b>${e(item.name)}</b>${m.label?`<small>${e(m.label)}</small>`:""}</span></button>`;
}
const atlasRivalType={base:{name:"Base rivale",glyph:"◆"},concession:{name:"Concession rivale",glyph:"⚑"},project:{name:"Projet annoncé",glyph:"△"}};
const atlasRivalKind=r=>Object.hasOwn(atlasRivalType,r.ownership)?r.ownership:"base";
const atlasRivalKey=r=>[r.i,atlasRivalKind(r),r.z].join(":");
const atlasRivalData=r=>`data-id="${r.i}" data-k="${atlasRivalKind(r)}" data-z="${r.z}"`;
const atlasOwnershipLegend=()=>`<ul class="eu-owner-legend" aria-label="Légende des propriétaires">
 <li><i class=eu-owner-own aria-hidden=true>▣</i>Ton groupe</li><li><i class=eu-owner-own aria-hidden=true>⬡</i>Minage sur site</li>
 ${Object.entries(atlasRivalType).map(([key,x])=>`<li><i class="eu-owner-${key}" aria-hidden=true>${x.glyph}</i>${x.name}</li>`).join("")}
 </ul>`;
let euroGeoPicked=null;
const euroCountryCodes={France:"FR",Belgique:"BE",Allemagne:"DE",Espagne:"ES"};
function euHubForCountry(point,country,hubs){
 if(!country)return null;
 return hubs.filter(h=>euroCountryCodes[h.country]===country).sort((a,b)=>euKm(point,a.geo)-euKm(point,b.geo))[0]??null;
}
function euroCountryAt(stage,pt){
 const p=euProject(pt), paths=[...stage.querySelectorAll(".eu-land .eu-country")];
 let country=null;
 for(const [i,path] of paths.entries()){
  try{if(path.isPointInFill(new DOMPoint(...p))){country=EURO_DATA.countries[i]?.[0]??null;break;}}catch{}
 }
 return country;
}
function euroPickBusinessPoint(stage,x,y){
 const pt=euScreenCoord(stage,x,y);if(!pt)return;
 const country=euroCountryAt(stage,pt);
 const hub=euHubForCountry(pt,country,(snapshot?.ui?.hubs??[]).filter(h=>mapscope!=="france"||h.country==="France"));
 euroGeoPicked={pt,country,hub:hub?.id??null,distance:hub?euKm(pt,hub.geo):null};
 if(hub)euroInspect=hub.id;
 show(snapshot,true);
 document.getElementById("atlas-region-actions")?.scrollIntoView({block:"nearest"});
}
function euroSelectionPanel(g,q,rivals,assets,mineSites){
 if(!q)return "";
 const r=rivals.find(x=>atlasRivalKey(x)===euroRivalKey);
 let out="";
 if(r){
  const k=atlasRivalKind(r), remaining=r.at>g?.t?" · jusqu’au "+e(caseMoment(r.at)):"";
  out='<h3>'+e(r.name)+'</h3><p>'+e(atlasRivalType[k].name)+' · '+e(r.place)+remaining+'</p>'+
   (k==="base"&&Number.isFinite(r.capacity)?'<p>'+unit(r.capacity,"MW",0)+' nominaux pour son groupe.</p>':"")+
   button("view","Ouvrir le dossier de "+e(r.name),`data-v="arena" data-atlas-rival="${r.i}" data-scope="local"`,"primary");
 }else if(euAssetId===-1){
  const group=assets.filter(x=>x.z===q.z);
  out='<h3>'+group.length+(group.length===1?' ouvrage · ':' ouvrages · ')+e(q.name)+'</h3><div class="group">'+group.map(x=>button("eu-asset",e(x.title),`data-id="${x.id}" data-z="${q.z}"`,"ghost")).join("")+'</div>';
 }else if(euAssetId===0){
  const lots=mineSites.filter(x=>x.z===q.z);
  out='<h3>Minage local · '+e(q.name)+'</h3><div class="group">'+lots.map(x=>button("mine-project-nav","Lot "+x.id+" · "+e(x.asset),`data-id="${x.id}"`,"ghost")).join("")+'</div>';
 }else{
  const a=assets.find(x=>x.id===euAssetId&&x.z===q.z);
  if(a){
   const image=voltModelImage(a.k), battery=a.k==="battery";
   const power=!battery&&a.ready==="on"?(Number.isFinite(a.out)?unit(a.out,"MW",1):"Non renseignée"):"";
   const stamp=Number.isSafeInteger(g?.t)?'<div><dt>Horloge simulée</dt><dd>'+e(caseMoment(g.t))+'</dd></div>':"";
   out='<p class="vd-atlas-kicker">INSTALLATION · Nº '+e(a.id)+'</p><h3>'+e(a.title)+'</h3>'+
    '<dl class="vd-map-asset-facts"><div><dt>Secteur</dt><dd>'+e(q.name)+'</dd></div><div><dt>État</dt><dd>'+e(assetMapState[a.ready]??"Non renseigné")+'</dd></div>'+
    (power?'<div><dt>Production calculée</dt><dd>'+e(power)+'</dd></div>':battery?'<div><dt>Stockage</dt><dd>Charge et décharge dans le poste Parc.</dd></div>':"")+stamp+'</dl>'+
    (image?'<div class="vd-atlas-model">'+image+'<small>Modèle de référence</small></div>':"")+
    '<div class="vd-map-asset-actions">'+button("workspace-inspector-route","Ouvrir cette installation",`data-v="plant" data-kind="asset" data-id="${a.id}"`,"primary")+voltModelAction(a.k,"Voir en 3D",a.title)+'</div>';
  }
 }
 return out?'<section id=euro-selection aria-label="Repère sélectionné">'+button("euro-close-selection","Fermer la fiche",'aria-label="Fermer la fiche du repère"',"ghost")+'<div>'+out+'</div></section>':"";
}
const atlasIsChia = a=>a.k==="chia"||a.kind==="chia";
function atlasFeederLabel(line){
 if(!line)return "";
 if(Number.isFinite(line.netMW)){
  const direction=line.netMW>1e-8?" vers le siège":line.netMW< -1e-8?" vers le secteur":"";
  return " · Flux net : "+unit(Math.abs(line.netMW),"MW",2)+direction+
   (Number.isFinite(line.capacity)?" / capacité "+unit(line.capacity,"MW",2):"");
 }
 return Number.isFinite(line.mw)?" · "+unit(line.mw,"MW",2)+" réservés au stockage":"";
}
const atlasFeederLimited=line=>!!line&&(!Number.isFinite(line.netMW)||
 Number.isFinite(line.capacity)&&Math.abs(line.netMW)>=line.capacity-1e-8);
const euMapLabels=()=>'<g class=eu-seanames>'+euText(euOcean,"eu-sea-label")+'</g><g class=eu-countrynames>'+euText(euCountries,"eu-country-label")+'</g>';
const [euBaseX,euBaseY,euBaseR,euBaseB]=EU_EXTENT;
const euBaseW=euBaseR-euBaseX,euBaseH=euBaseB-euBaseY;
function euroAtlas({key,scope,items,selected,ignKey,rivals=[],locks=[],assets=[],routes=[],assetSites=[],mineSites=[],chiaSites=[],vector=false}){
 if(vector){
  const local=scope==="local",plants=assets.filter(a=>!atlasIsChia(a)),q=local?items.find(x=>x.z===Number(selected)):null;
  euroActive={key,scope,local,items,selected,rivals,assets:plants};
  const title=local?"Mes secteurs":scope==="france"?"Carte de France":"Atlas européen";
  return `<section class=eum data-eu-map="${e(key)}" data-eu-render=vector>
   <div class="eum-toolbar eum-vector-intro"><div><p class=vd-atlas-kicker>CARTOGRAPHIE · VOLT DOMINION</p><h2>${title}</h2><p class=meta>Pour les calques météo, les rivaux ou le fond IGN, ouvre la carte historique.</p></div>
    <a class=eum-sector-preview href="/banc/secteur-aix?vue=campagne" target="_blank" rel="noopener">Mon parc 3D · Aix</a>
   </div><div class=eum-vector-details>${euroSelectionPanel(snapshot?.game,q,rivals,plants,mineSites)}</div></section>`;
 }
 const local=scope==="local", useIgn=euroBasePreferred(ignKey,local), cameraKey=euroCameraKey(key,useIgn);
 const c=euroInit(cameraKey,scope,items), [bx,by,bw,bh]=euroView(c,c.aspect);
 const plants=assets.filter(a=>!atlasIsChia(a)),farms=[...new Map([...assets.filter(atlasIsChia),...chiaSites].map(a=>[`${a.z}:${a.id}`,a])).values()];
 euroActive={key,cameraKey,scope,local,items,selected,ignKey,rivals,locks,assets:plants};
 const lines=local?[1,2,3].map(i=>{
  const a=items.find(z=>z.z===i), base=items.find(z=>z.z===0);if(!a||!base)return "";
  const [x,y]=euProject(base.geo),[r,b]=euProject(a.geo), lock=locks.find(l=>l.z===i), route=(routes??[]).find(l=>l.z===i);
  const limited=atlasFeederLimited(lock),flow=e(atlasFeederLabel(lock));
  if(route?.legs?.length){
   const points=[route.legs[0].from,...route.legs.map(l=>l.to)].map(p=>euProject([p.lon,p.lat])), path=points.map(([x,y])=>x+","+y).join(" ");
   return '<polyline class="eu-built-route '+(limited?"eu-line-locked":route.linked?"eu-line-live":"eu-line-plan")+'" points="'+path+'"><title>'+e(a.name)+' · '+unit(route.distanceKm,"km",1)+flow+'</title></polyline>'+
    points.slice(1,-1).map(([x,y],j)=>'<circle class=eu-line-post cx="'+x+'" cy="'+y+'" r=".9"><title>Poste électrique '+(j+1)+' · '+e(a.name)+'</title></circle>').join("");
  }
  return `<path class="${limited?"eu-line-locked":a.linked?"eu-line-live":"eu-line-plan"}" d="M${x} ${y}Q${(x+r)/2+2},${(y+b)/2-3} ${r},${b}"><title>${e(a.name)}${flow}</title></path>`;
 }).join(""):"";
 const ownership=euroLayer==="rivals", showRivals=ownership||local&&["base","assets"].includes(euroLayer);
 const showAssets=local&&(euroLayer==="base"||euroLayer==="assets"||ownership)||!local&&(euroLayer==="assets"||ownership)&&assetSites.length;
 const plotted=showAssets?(local?items:assetSites).flatMap(z=>{
  const list=plants.filter(a=>a.z===z.z),chia=farms.filter(a=>a.z===z.z),[x,y]=euProject(z.geo);
  const mining=ownership?mineSites.filter(l=>l.z===z.z):[];
  if(!list.length&&!mining.length&&!chia.length)return [];
  const own=ownership?"Ton groupe : ":"";
  const visible=!local?(list.length?`<button type=button class="eu-asset-pin eu-owner-count" data-a="eu-asset" data-id="${ownership?list[0].id:-1}" data-z="${z.z}" title="${e(z.name)} · ${list.length} ouvrage(s)" aria-label="Ton groupe : ${list.length} ouvrage${list.length>1?"s":""} dans le secteur ${e(z.name)}">▣ ${list.length}</button>`:""):
   list.slice(0,8).map(a=>`<button type=button class="eu-asset-pin state-${a.ready}" data-a="eu-asset" data-id="${a.id}" data-z="${a.z}" title="${own}${e(a.title)} · ${assetMapState[a.ready]}" aria-label="${own}${e(a.title)} · ${assetMapState[a.ready]}">${assetMapSymbol[a.k]??"■"}</button>`).join("")+(list.length>8?`<button type=button class="eu-asset-pin eu-owner-count" data-a="eu-asset" data-id="-1" data-z="${z.z}" aria-label="Voir les ${list.length} ouvrages de ${e(z.name)}">+${list.length-8}</button>`:"");
  const miningPin=mining.length?`<button type=button class="eu-asset-pin eu-owner-count" data-a="eu-asset" data-id="0" data-z="${z.z}" title="${e(z.name)} · Minage local" aria-label="${mining.length} lot${mining.length>1?"s":""} de minage sur site · ${e(z.name)}">⬡ ${mining.length}</button>`:"";
  const highlighted=local?chia.slice(0,4):[];
  const chiaButton=(label,extra,id)=>`<button type="button" class="eu-asset-pin eu-chia-pin" ${Number.isSafeInteger(id)&&id>0?'data-desk-local="chia" data-id="'+id+'"':'data-a="workspace-target" data-v="mining" data-k="chia"'} title="${e(label+" · Ouvrir le poste Chia")}" aria-label="${e(label+" · Ouvrir le poste Chia")}">${extra}</button>`;
  const chiaPin=highlighted.map(a=>chiaButton((a.title||"Ferme Chia nº "+a.id)+" · "+z.name,"XCH",a.id)).join("")+
   (chia.length>highlighted.length?chiaButton(chia.length+" ferme"+(chia.length>1?"s":"")+" Chia · "+z.name,highlighted.length?"+"+(chia.length-highlighted.length):"XCH "+chia.length):"");
  return [`<div class="eu-asset-group${ownership?" eu-ownership-own":""}" data-eu-point data-x="${x}" data-y="${y}">${visible}${miningPin}${chiaPin}</div>`];
 }).join(""):"";
 const pinEntries=items.map((item,i)=>euroPin(item,local,selected,i)).join("");
 const seen=new Map();
 const ai=showRivals?rivals.map(r=>{
  const [x,y]=euProject(r.geo), kind=atlasRivalKind(r), type=atlasRivalType[kind], key=atlasRivalKey(r), pinned=key===euroRivalKey;
  const point=[x,y].join(":"), offset=seen.get(point)??0;seen.set(point,offset+1);
  const label=type.name+" : "+r.name+" · "+r.place;
  const named=local&&(kind==="base"||pinned);
  return `<button type=button class="eu-rival-dot eu-owner-${kind}${named?" eu-rival-labelled":""}" style="--rival-dx:${(offset%5)*(local?29:24)-25}px;--rival-dy:${-41-Math.floor(offset/5)*(local?29:23)}px" data-a="eu-rival" ${atlasRivalData(r)} data-eu-point data-x="${x}" data-y="${y}" title="${e(label)}" aria-label="${e(label)}" aria-pressed="${pinned}"><span aria-hidden=true>${type.glyph}</span>${named?`<span class="eu-rival-name" aria-hidden=true>${e(r.name)}</span>`:""}</button>`;
 }).join(""):"";
 const canIgn=!!(ignKey&&IGN_BOUNDS[ignKey]);
 const hint=!local&&euroLayer==="assets"?["Installations par secteur","Sélectionne un compteur pour ouvrir la liste des ouvrages du secteur. Les repères ne donnent pas leur position exacte."]:eoMode&&euroLayer==="rain"?["Précipitations","Hauteur de précipitation sur le pas du modèle. Ouvre une mesure pour voir l’heure."]:eoMode&&euroLayer==="wind"?["Vent à 80 m","Conditions actuelles modélisées par Open-Meteo."]:eoMode&&euroLayer==="sun"?["Irradiance actuelle","Flux solaire selon le modèle météo, en W/m²."]:eoMode&&euroLayer==="price"?["Prix publié","Donnée de la zone sélectionnée, sans effet sur les ordres de la campagne."]:eoMode&&euroLayer==="power"?["Charge publiée","Indication nationale ; aucun relevé local d’exploitant n’est estimé."]:euHints[euroLayer];
 const point=eoPendingPoint??eoPoint?.point??eoCampaignPoint?.point, os=point?.length===2?euProject(point):null;
 const mapPoint=!local&&euroGeoPicked?.pt?euProject(euroGeoPicked.pt):null;
 const dot=(os?`<span class=eo-probe-dot data-eu-point data-x="${os[0]}" data-y="${os[1]}" aria-hidden=true></span>`:"")+
 (mapPoint?`<span class=eo-probe-dot data-eu-point data-x="${mapPoint[0]}" data-y="${mapPoint[1]}" aria-hidden=true></span>`:"");
 const desk=!euWide&&$("main")?.dataset?.deskPilot==="atlas";
 const controls=`  <div class="eum-toolbar">
   <div class="vd-atlas-head"><div><p class="vd-atlas-kicker">CARTOGRAPHIE · VOLT DOMINION</p><h2>${local?"Mes secteurs":scope==="france"?"Carte de France":"Atlas européen"}</h2></div>
    <p class="vd-atlas-source">${useIgn?"Plan IGN · zone détaillée":"Relief · Natural Earth"}</p></div>
   <div class="vd-atlas-controllers">
    <div class="vd-map-control vd-map-layers" role="group" aria-label="Calques de la carte"><span aria-hidden=true>Calques</span><div class=group>${Object.entries(euroLayers).map(([id,txt])=>button("eu-layer",txt,`data-k="${id}" aria-pressed="${id===euroLayer}"`,id===euroLayer?"primary":"ghost")).join("")}</div></div>
    ${canIgn?`<div class=vd-map-control role=group aria-label="Fond de carte"><span aria-hidden=true>Fond de carte</span><div class=group>
     ${button("eu-basemap","Plan IGN",`data-k="ign" aria-pressed="${useIgn}"`,useIgn?"primary":"ghost")}
     ${button("eu-basemap","Relief",`data-k="relief" aria-pressed="${!useIgn}"`,useIgn?"ghost":"primary")}</div></div>`:""}
    <div class=vd-map-control role=group aria-label="Actions sur la carte"><span aria-hidden=true>Actions</span><div class=group>
     ${snapshot?.game?.hq?button("eo-probe",eoPointArmed?"Clique pour mesurer…":"Mesurer la météo",`aria-pressed="${eoPointArmed}"`,eoPointArmed?"primary":"ghost"):""}
     <a class="eum-sector-preview" href="/banc/secteur-aix" target="_blank" rel="noopener" aria-label="Visite 3D Aix : secteur témoin, sans ta partie">Aix 3D · secteur témoin</a>
     ${snapshot?.game?.hq?'<a class="eum-sector-preview" href="/banc/secteur-aix?vue=campagne" target="_blank" rel="noopener" aria-label="Mon parc 3D Aix : lecture de la sauvegarde, champ d’Aix seulement">Mon parc 3D · Aix</a>':""}</div></div>
   </div>
  </div>`;
 return `<section class="eum${euWide?" eu-wide":""}" data-eu-map="${e(key)}">
  ${desk?"":controls}
  <div id=euro-stage class="eum-stage ${useIgn?"eum-ign":""} ${eoPointArmed?"eum-probing":""}" tabindex=0 role="group" aria-label="Atlas interactif. Flèches pour déplacer. Plus, moins ou molette pour zoomer. Début pour recentrer.">
   <svg id=euro-base-svg aria-hidden=true width="${euBaseW}" height="${euBaseH}" viewBox="${euBaseX} ${euBaseY} ${euBaseW} ${euBaseH}"><g id=euro-base></g></svg>
   <svg id=euro-svg viewBox="${bx} ${by} ${bw} ${bh}" preserveAspectRatio="none" aria-hidden=true>
    <g id=euro-base-ign>${canIgn?euroIgn(ignKey):""}</g>${euMapLabels()}<g id=euro-towns></g><g id=euro-lines>${lines}</g>
   </svg>
   <div id=euro-pins class=eum-pins>${pinEntries}${ai}${dot}${plotted}</div>
   <div class=eum-map-buttons>${button("eu-zoom","+",'data-k="in" aria-label="Zoom avant"')}${button("eu-zoom","−",'data-k="out" aria-label="Zoom arrière"')}${button("eu-wide",euWide?"⤡":"⤢",`aria-label="${euWide?"Réduire la carte":"Agrandir la carte"}"`)}${button("eu-reset","⌂",'aria-label="Réinitialiser la vue" title="Réinitialiser la vue"')}</div>
   <div class=eum-compass aria-hidden=true>N<br>▲</div><div class=eum-map-footer><span id=euro-scale></span><span id=euro-coordinates></span><span>${useIgn?"© IGN · Plan IGN v2":"Natural Earth · relief et tracés"} </span></div>
  ${euroSelectionPanel(snapshot?.game,local?items.find(x=>x.z===Number(selected)):null,rivals,plants,mineSites)}
  ${(euWide||eoPointArmed||eoPendingPoint||eoPoint?.point||eoCampaignPoint?.point)&&snapshot?.game?.hq&&tab==="map"?`<div id=euro-wide-readout>${eoMiniReading()}</div>`:""}
  </div>${desk?controls:""}<div class=eum-caption><div><b>${e(hint[0])}</b> <span>${e(hint[1])}</span></div><small>${useIgn?"Le plan IGN est limité à sa zone détaillée. Pour dézoomer plus loin, choisis Relief.":"Molette ou pincement : zoom · Glisser : déplacer"}</small></div>${ownership&&snapshot?.game?.hq?atlasOwnershipLegend():""}${showAssets&&farms.some(a=>(local?items:assetSites).some(z=>z.z===a.z))?'<p class="meta eu-chia-legend">XCH : ferme Chia du groupe (emplacement indicatif). Le repère ouvre le poste Chia.</p>':""}</section>`;
}
function euCamera(){return euroActive&&euroCams.get(euroActive.cameraKey);}
// Pan input can arrive much faster than the display. Draw at most once per frame
// and defer label collision layout until the pointer has settled.
let euFrame=null,euFullFrame=false,euResizeObserver=null,euMeasuredStage=null,euStageSize=null;
function euSuspend(){
 if(euFrame!==null&&typeof cancelAnimationFrame==="function")cancelAnimationFrame(euFrame);
 euFrame=null;euFullFrame=false;euResizeObserver?.disconnect();euMeasuredStage=null;euStageSize=null;
 euroPointers.clear();euroGesture=null;
}
function euMeasureStage(stage){
 if(euMeasuredStage!==stage){
  euResizeObserver?.disconnect();euMeasuredStage=stage;euStageSize=null;
  if(typeof ResizeObserver==="function"){
   euResizeObserver??=new ResizeObserver(entries=>{
    const entry=entries.find(x=>x.target===euMeasuredStage);
    const r=entry?.contentRect;
    if(r?.width&&r.height&&(r.width!==euStageSize?.width||r.height!==euStageSize?.height)){
     euStageSize={width:r.width,height:r.height};euQueueDraw();
    }
   });
   euResizeObserver.observe(stage);
  }
 }
 return euStageSize??=stage.getBoundingClientRect();
}
function euQueueDraw(moving=false){
 if(typeof requestAnimationFrame!=="function"){euDraw({moving});return;}
 euFullFrame ||= !moving;
 if(euFrame!==null)return;
 euFrame=requestAnimationFrame(()=>{
  const moving=!euFullFrame;euFrame=null;euFullFrame=false;euDraw({moving});
 });
}
function euFlushDraw(){
 if(euFrame!==null){cancelAnimationFrame(euFrame);euFrame=null;euFullFrame=false;}
 euDraw();
}
function euDraw({moving=false}={}){
 const stage=document.getElementById("euro-stage"),svg=document.getElementById("euro-svg"),c=euCamera();
 if(!stage||!svg||!c)return;
 if(stage.hasAttribute("data-vd-vector-active"))return;
 const rect=euMeasureStage(stage);if(!rect.width||!rect.height){euStageSize=null;return;}
 const a=rect.width/rect.height;
 if(c.fit)euroCameraFit(c,a);
 c.aspect=a;
 const extent=euroIgnExtent();
 euroLimit(c,a);if(extent)euroLimitIgn(c,a,extent);
 const [left,top,w,h]=euroView(c,a),box=[left,top,w,h].join(" ");if(svg.getAttribute("viewBox")!==box)svg.setAttribute("viewBox",box);
 const backdrop=stage.querySelector("#euro-base-svg");
 if(backdrop){
  const sx=rect.width/w,sy=rect.height/h;
  const transform="matrix("+[sx,0,0,sy,(euBaseX-left)*sx,(euBaseY-top)*sy].join(",")+")";
  if(backdrop.voltTransform!==transform){backdrop.style.transform=transform;backdrop.voltTransform=transform;}
 }
 stage.classList.toggle("eum-ign",!!extent);
 const ign=svg.querySelector("#euro-base-ign"),visibility=extent?"visible":"hidden";
 if(ign&&ign.getAttribute("visibility")!==visibility)ign.setAttribute("visibility",visibility);
 const credit=stage.querySelector(".eum-map-footer span:last-child");
 const attribution=extent?"© IGN · Plan IGN v2":"Natural Earth · relief et tracés";
 if(credit&&credit.textContent!==attribution)credit.textContent=attribution;
 for(const node of stage.querySelectorAll("[data-eu-point]")){
  const x=(Number(node.dataset.x)-left)/w*100,y=(Number(node.dataset.y)-top)/h*100;
  node.style.left=x+"%";node.style.top=y+"%";node.hidden=x<1||x>98||y<2||y>97;
  if(node.classList.contains("eu-pin"))node.classList.toggle("eu-dot-mode",w>650&&!node.classList.contains("eu-active"));
  if(euroActive?.local&&node.classList.contains("eu-rival-dot")){
   // Expose a north-edge marker inside the frame rather than clipping it
   // under the toolbar. These are screen offsets only, not new coordinates.
   const north=Number.parseFloat(node.style.getPropertyValue("--rival-dy"));
   node.classList.toggle("eu-rival-north",y*rect.height/100+north<4);
   node.style.setProperty("--rival-north-inset",(4-y*rect.height/100)+"px");
  }
 }
 if(!moving&&euroActive?.local)euArrangeLabels(stage,[left,top,w,h,rect.width,rect.height].join("|"));
 const labels=stage.querySelector("#euro-towns"), showTowns=w<1045&&!stage.classList.contains("eum-ign");const f=w/rect.width, primaryMin=w<75?25000:w<180?110000:w<410?300000:1150000;
 if(!moving&&labels){
  const anchors=(euroActive.items??[]).filter(p=>Array.isArray(p.geo)).map(p=>euProject(p.geo));
  const towns=showTowns?euTowns.filter(t=>t.pop>=primaryMin&&t.pt[0]>left&&t.pt[0]<left+w&&t.pt[1]>top&&t.pt[1]<top+h&&!anchors.some(([px,py])=>Math.abs(px-t.pt[0])<f*64&&Math.abs(py-t.pt[1])<f*11)).slice(0,52):[];
  const markup=towns.map(t=>`<g class=eu-town><circle cx="${t.pt[0]}" cy="${t.pt[1]}" r="${2.3*f}"/><text x="${t.pt[0]+5*f}" y="${t.pt[1]+3*f}" style="font-size:${9.5*f}px">${e(t.n)}</text></g>`).join("");
  if(labels.voltTowns!==markup){labels.innerHTML=markup;labels.voltTowns=markup;}
 }
 const detail=w<500?"detail":"global";
 if(stage.dataset.detail!==detail)stage.dataset.detail=detail;
 if(stage.voltLabelScale!==f){
  for(const node of stage.querySelectorAll("[data-eu-place]"))node.style.fontSize=(node.classList.contains("eu-sea-label")?10:11)*f+"px";
  stage.voltLabelScale=f;
 }
 const kmPerUnit=Math.cos(Math.atan(Math.sinh((-c.y/EU_SCALE)*Math.PI/180)))*111.32/EU_SCALE, pxKm=rect.width/(w*kmPerUnit);
 const label=[1,2,5,10,20,50,100,200,500,1000].find(v=>pxKm*v>=45)??1000;
 const bar=document.getElementById("euro-scale");if(bar){bar.textContent=label+" km";bar.style.setProperty("--scale-px",Math.min(112,label*pxKm).toFixed(1)+"px");}
}
function euArrangeLabels(stage,geometry){
 const pins=[...stage.querySelectorAll(".eu-pin:not([hidden])")].sort((a,b)=>Number(b.classList.contains("eu-active"))-Number(a.classList.contains("eu-active")));
 const currentPins=stage.querySelector("#euro-pins"),fontKey=[document.documentElement.dataset.reading,document.documentElement.dataset.theme,document.documentElement.dataset.uiShell].join("/");
 const cached=stage.voltLocalLabels;
 const source=currentPins?.voltAtlasMarkup;
 if(source&&cached?.geometry===geometry&&cached.source===source&&cached.fontKey===fontKey&&cached.sides.length===pins.length){
  pins.forEach((pin,i)=>{const side=cached.sides[i];if(side){if(pin.dataset.labelSide!==side)pin.dataset.labelSide=side;}else delete pin.dataset.labelSide;});
  return;
 }
 // Group reads before writes: reading a label after each side mutation forced
 // the browser to lay out the entire map repeatedly.
 for(const pin of pins)delete pin.dataset.labelSide;
 const frame=stage.getBoundingClientRect();
 const occupied=[...stage.querySelectorAll(".eu-asset-group:not([hidden]),.eu-rival-dot:not([hidden])")].map(n=>n.getBoundingClientRect());
 const measure=pins.flatMap(pin=>{
  const label=pin.querySelector("span");if(!label)return [];
  const base=pin.getBoundingClientRect(), natural=label.getBoundingClientRect();
  if(!natural.width)return [];
  const w=Math.min(155,natural.width),h=natural.height;
  const box=(left,top,width=w,height=h)=>({left,top,right:left+width,bottom:top+height});
  return [{pin,choices:[["east",natural],["west",box(base.left-w-1,base.top+(base.height-h)/2)],
   ["north",box(base.left-w*.4,base.top-h-2)],["south",box(base.left-w*.4,base.bottom+2)]]}];
 });
 const overlap=(r,s)=>r.right>s.left-4&&r.left<s.right+4&&r.bottom>s.top-4&&r.top<s.bottom+4;
 for(const {pin,choices} of measure){
  const choice=choices.find(([,r])=>r.left>=frame.left+2&&r.right<=frame.right-2&&r.top>=frame.top+6&&r.bottom<=frame.bottom-6&&!occupied.some(o=>overlap(r,o)));
  if(choice)occupied.push(choice[1]);
  if(choice?.[0]!=="east")pin.dataset.labelSide=choice?.[0]??"compact";
 }
 if(source)stage.voltLocalLabels={geometry,source,fontKey,sides:pins.map(p=>p.dataset.labelSide)};
}
function euroSync(){
 const b=document.getElementById("euro-base");if(!b)return;
 if(!b.childElementCount){euroBase??=euBasemap();b.innerHTML=euroBase;}
 euDraw();
}
function euroPatchSidebar(sidebar,fresh,skip=0){
 const old=[...sidebar.children].slice(skip), next=[...fresh.children].slice(skip);
 for(let i=0;i<next.length;i++){
  if(!old[i])sidebar.append(next[i]);
  else if(!old[i].isEqualNode(next[i]))old[i].replaceWith(next[i]);
 }
 old.slice(next.length).forEach(n=>n.remove());
}
function euroReplace(panel,html,prepared=null){
 const selected=document.activeElement?.closest?.(".eum button,.eu-rival-list,.eum-stage,.eum-layout :is(aside,section) button,[data-a=atlas-scope]"), remembered=selected?.matches?.("button")?{...selected.dataset}:null;
 const node=panel.querySelector(".eum");
 if(!node){panel.innerHTML=html;euroSync();return;}
 const t=prepared?prepared.cloneNode(true):document.createElement("template");
 if(!prepared)t.innerHTML=html;
 const next=t.content.querySelector(".eum");
 const oldLayout=node.closest(".eum-layout"), freshLayout=next?.closest(".eum-layout");
 const oldStack=oldLayout?.firstElementChild, freshStack=freshLayout?.firstElementChild;
 const oldAside=oldLayout?.querySelector(":scope > :is(aside,section).stack"), freshAside=freshLayout?.querySelector(":scope > :is(aside,section).stack");
 const oldCard=node.parentElement, freshCard=next?.parentElement;
 const dashboard=oldAside&&freshAside&&oldStack?.firstElementChild===oldCard&&freshStack?.firstElementChild===freshCard;
 if(next&&(dashboard||next.dataset.euMap===node.dataset.euMap)){
  node.dataset.euMap=next.dataset.euMap;
  const vector=next.dataset.euRender==="vector",wasVector=node.dataset.euRender==="vector";
  if(vector!==wasVector){
   const deck=node.querySelector(":scope > .vd-atlas-vector-deck");
   for(const child of [...node.children])if(child!==deck)child.remove();
   if(deck){
    let after=false;
    for(const child of [...next.children]){
     if(child.matches(vector?".eum-vector-details":"#euro-stage"))after=true;
     if(after)node.append(child);else node.insertBefore(child,deck);
    }
   }else node.replaceChildren(...next.children);
   if(vector){node.dataset.euRender="vector";euSuspend();}
   else delete node.dataset.euRender;
  }else if(vector){
   for(const selector of [".eum-vector-intro",".eum-vector-details"]){
    const old=node.querySelector(selector),fresh=next.querySelector(selector);
    if(old&&fresh&&!old.isEqualNode(fresh))old.replaceWith(fresh);
   }
  }
  if(!vector&&vector===wasVector){
  const ids=["euro-base-ign","euro-lines","euro-pins","euro-wide-readout"];
  for(const selector of [".eum-toolbar",".eum-map-buttons",".eum-caption",".eum-map-footer span:last-child",...ids.map(id=>"#"+id)]){
   const old=node.querySelector(selector),fresh=next.querySelector(selector);
   if(!old||!fresh)continue;
   const markup=fresh.innerHTML;
   if(old.voltAtlasMarkup!==markup){old.replaceChildren(...fresh.childNodes);old.voltAtlasMarkup=markup;}
  }
  const oldSelection=node.querySelector("#euro-selection"), newSelection=next.querySelector("#euro-selection");
  if(oldSelection&&newSelection&&!oldSelection.isEqualNode(newSelection))oldSelection.replaceWith(newSelection);
  else if(oldSelection&&!newSelection)oldSelection.remove();
  else if(!oldSelection&&newSelection)node.querySelector("#euro-stage").append(newSelection);
  const a=node.querySelector("#euro-wide-readout"),b=next.querySelector("#euro-wide-readout");
  if(!a&&b)node.querySelector("#euro-stage").append(b);
  if(a&&!b)a.remove();
  for(const selector of [".eu-owner-legend",".eu-chia-legend"]){
   const old=node.querySelector(selector),fresh=next.querySelector(selector);
   if(old&&fresh&&!old.isEqualNode(fresh))old.replaceWith(fresh);
   else if(!old&&fresh)node.append(fresh);
   else if(old&&!fresh)old.remove();
  }
  const stage=node.querySelector("#euro-stage"),stageClass=next.querySelector("#euro-stage").className;
  if(stage.className!==stageClass)stage.className=stageClass;
  }
  if(node.className!==next.className){node.className=next.className;euStageSize=null;}
  if(dashboard){
   // The SVG, controls and vector canvas never detach when the scope changes.
   const a=[...oldCard.children],b=[...freshCard.children];
   if(a.length===b.length&&a.indexOf(node)===b.indexOf(next)){
    for(let i=0;i<b.length;i++)if(a[i]!==node&&!a[i].isEqualNode(b[i]))a[i].replaceWith(b[i]);
   }else{
    for(const el of a)if(el!==node)el.remove();
    let target=node;
    for(const el of b){if(el===next){target=null;continue;}if(target)oldCard.insertBefore(el,target);else oldCard.append(el);}
   }
   euroPatchSidebar(oldStack,freshStack,1);
   euroPatchSidebar(oldAside,freshAside);
  }else{next.replaceWith(node);panel.replaceChildren(t.content);}
 }else panel.replaceChildren(t.content);
 if(next?.dataset.euRender!=="vector")euroSync();
 if(remembered&&!selected.isConnected){[...panel.querySelectorAll(".eum button,.eu-rival-list,.eum-layout :is(aside,section) button,[data-a=atlas-scope]")].find(b=>b.dataset.a===remembered.a&&b.dataset.k===remembered.k&&b.dataset.z===remembered.z&&b.dataset.id===remembered.id&&b.dataset.atlasRival===remembered.atlasRival)?.focus({preventScroll:true});}
}
const assetMapSymbol={wind:"✣",solar:"☀",gas:"▲",oil:"◆",hydro:"≈",nuclear:"✺",battery:"▤"};
const assetMapState={inspection:"Sous contrôle administratif",repair:"En maintenance",build:"En chantier",wiring:"Raccordement en cours",unwired:"À raccorder",on:"En exploitation",off:"Raccordée · à l’arrêt"};
let euAssetId=null, euStudyKind="wind";
function euScreenCoord(stage,x,y){
 const c=euCamera();if(!c)return null;
 const box=stage.getBoundingClientRect(),[l,t,w,h]=euroView(c,c.aspect);
 return box.width&&box.height?euUnproject([l+(x-box.left)/box.width*w,t+(y-box.top)/box.height*h]):null;
}
function euCoordLabel([lon,lat]){return Math.abs(lat).toFixed(3)+"° "+(lat<0?"S":"N")+" · "+Math.abs(lon).toFixed(3)+"° "+(lon<0?"O":"E");}
document.addEventListener("pointermove",ev=>{
 const st=ev.target.closest?.("#euro-stage");if(!st||euroGesture)return;
 const pt=euScreenCoord(st,ev.clientX,ev.clientY), output=document.getElementById("euro-coordinates");
 if(pt&&output)output.textContent=euCoordLabel(pt);
});
document.addEventListener("dblclick",ev=>{
 const st=ev.target.closest?.("#euro-stage");if(!st||ev.target.closest("button,a")||eoPointArmed)return;
 const rect=st.getBoundingClientRect();euroZoom(.71,(ev.clientX-rect.left)/rect.width,(ev.clientY-rect.top)/rect.height);
});
function euroZoom(factor,rx=.5,ry=.5,queue=false){
 const c=euCamera();if(!c)return;
 const prev=c.w;c.fit=false;c.w=euClamp(prev*factor,Math.min(12,euroMaxWidth(c)),euroMaxWidth(c));
 c.x+=(prev-c.w)*(rx-.5);c.y+=(prev-c.w)*(ry-.5)/c.aspect;
 if(queue){
  const extent=euroIgnExtent();euroLimit(c,c.aspect);if(extent)euroLimitIgn(c,c.aspect,extent);
  euQueueDraw();
 }else euFlushDraw();
}
function euroFocus(geo,amount){
 if(typeof atlasVectorLive!=="undefined"&&atlasVectorLive?.ready&&Array.isArray(geo)){
  atlasVectorLive.map.jumpTo({center:geo,zoom:amount<=70?10:7});return;
 }
 const c=euCamera();if(!c||!geo)return;
 [c.x,c.y]=euProject(geo);if(amount)c.w=Math.min(c.w,amount);c.fit=false;euDraw();
}
function euroReset(){
 const c=euCamera();if(!c)return;c.fit=true;euroCameraFit(c,c.aspect);euDraw();
}
window.addEventListener("resize",()=>euQueueDraw());
document.addEventListener("wheel",ev=>{
 const p=ev.target.closest?.("#euro-stage");if(!p||ev.target.closest("#euro-selection"))return;
 ev.preventDefault();const r=p.getBoundingClientRect();euroZoom(Math.exp(euClamp(ev.deltaY,-120,120)*.0027),(ev.clientX-r.left)/r.width,(ev.clientY-r.top)/r.height,true);
},{passive:false});
document.addEventListener("pointerdown",ev=>{
 const el=ev.target.closest?.("#euro-stage");if(!el||ev.target.closest("button,a,#euro-selection")||ev.pointerType==="mouse"&&ev.button!==0)return;
 const c=euCamera();if(!c)return;
 euroPointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});el.setPointerCapture(ev.pointerId);
 if(!euroGesture){const r=el.getBoundingClientRect();euroGesture={bounds:r,x:c.x,y:c.y,w:c.w,points:[...euroPointers.values()]};}
 else euroGesture={...euroGesture,moved:true,x:c.x,y:c.y,w:c.w,points:[...euroPointers.values()]};
 el.classList.add("eum-grab");
});
document.addEventListener("pointermove",ev=>{
 if(!euroPointers.has(ev.pointerId)||!euroGesture)return;
 euroPointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});if(euDistance(euroGesture.points[0],{x:ev.clientX,y:ev.clientY})>6)euroGesture.moved=true;const points=[...euroPointers.values()],b=euroGesture,c=euCamera();if(!c||!b.bounds.width)return;
 if(points.length>=2&&b.points.length>=2){const mid=(p,k)=>(p[0][k]+p[1][k])/2,d0=euDistance(b.points[0],b.points[1]);if(d0<8)return;
  const width=euroMaxWidth(c),next=euClamp(b.w*d0/Math.max(8,euDistance(points[0],points[1])),Math.min(12,width),width);
  c.x=b.x+b.w*((mid(b.points,"x")-b.bounds.left)/b.bounds.width-.5)-next*((mid(points,"x")-b.bounds.left)/b.bounds.width-.5);
  c.y=b.y+b.w*((mid(b.points,"y")-b.bounds.top)/b.bounds.height-.5)/c.aspect-next*((mid(points,"y")-b.bounds.top)/b.bounds.height-.5)/c.aspect;c.w=next;
 }else{
  c.x=b.x-(points[0].x-b.points[0].x)*b.w/b.bounds.width;c.y=b.y-(points[0].y-b.points[0].y)*b.w/b.bounds.width;
 }
 c.fit=false;euQueueDraw(true);
});
for(const n of ["pointerup","pointercancel","lostpointercapture"])document.addEventListener(n,ev=>{
 const gesture=euroGesture;
 if(!euroPointers.delete(ev.pointerId))return;
 const stage=document.getElementById("euro-stage");
 if(n==="pointerup"&&gesture&&!gesture.moved&&stage&&!euroPointers.size&&tab==="map"&&mapscope!=="local"&&snapshot?.game?.hq&&!eoPointArmed&&
   euDistance(gesture.points[0],{x:ev.clientX,y:ev.clientY})<=6){
  euroGesture=null;stage.classList.remove("eum-grab");euroPickBusinessPoint(stage,ev.clientX,ev.clientY);return;
 }
 const c=euCamera();if(euroPointers.size&&c&&euroGesture)euroGesture={...euroGesture,x:c.x,y:c.y,w:c.w,points:[...euroPointers.values()]};
 else{euroGesture=null;stage?.classList.remove("eum-grab");if(gesture?.moved||euFrame!==null)euFlushDraw();}
});
let euroReturnTo=null;
function rememberEuroOrigin(button){
 const {a,z,id,k}=button.dataset;
 euroReturnTo={button,a,z,id,k,group:button.classList.contains("eu-owner-count")};
}
function focusEuroSelection(){
 document.getElementById("euro-selection")?.querySelector('[data-a="euro-close-selection"]')?.focus({preventScroll:true});
}
function closeEuroSelection(){
 const origin=euroReturnTo;
 euroReturnTo=null;euAssetId=null;euroRivalKey=null;
 if(snapshot)show(snapshot,true);
 const stage=document.getElementById("euro-stage");
 if(!stage)return;
 const visible=el=>{
  if(!el?.isConnected||el.disabled||!stage.contains(el)||el.closest("[hidden],[inert]")||!el.getClientRects().length||getComputedStyle(el).visibility!=="visible")return false;
  const r=el.getBoundingClientRect(), map=stage.getBoundingClientRect();
  return r.right>map.left&&r.left<map.right&&r.bottom>map.top&&r.top<map.bottom;
 };
 let pin=origin?.button;
 if(!visible(pin)&&origin){
  const pool=[...stage.querySelectorAll("#euro-pins button")];
  const same=el=>el.dataset.a===origin.a&&el.dataset.z===origin.z&&el.dataset.id===origin.id&&el.dataset.k===origin.k&&visible(el);
  pin=pool.find(el=>el.classList.contains("eu-owner-count")===origin.group&&same(el))??pool.find(same);
 }
 (visible(pin)?pin:stage).focus({preventScroll:true});
}
document.addEventListener("keydown",ev=>{
 if(ev.defaultPrevented||ev.isComposing)return;
 const stage=ev.target?.closest?.("#euro-stage")??
  (tab==="map"&&(ev.target===document.body||ev.target===document.documentElement)?document.getElementById("euro-stage"):null);
 if(ev.key==="Escape"&&document.querySelector("#euro-selection")&&!document.querySelector("dialog[open]")){
  ev.preventDefault();if(!ev.repeat)closeEuroSelection();return;
 }
 if(ev.target?.id!=="euro-stage")return;
 if(["+","=","-"].includes(ev.key)){ev.preventDefault();euroZoom(ev.key==="-"?1.25:.80);return;}
 if(ev.key==="Home"){ev.preventDefault();euroReset();return;}
 const c=euCamera();if(!c)return;
 const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key];if(!step)return;ev.preventDefault();
 c.x+=step[0]*c.w*.1;c.y+=step[1]*c.w*.1/c.aspect;c.fit=false;euDraw();
});
